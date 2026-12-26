/*
 * claude-shim.js — drop-in replacement for the `window.claude` runtime the site was built on
 * (Claude Artifact runtime), implemented on Supabase.
 *
 * STATUS: locally tested with a Supabase-like test adapter. NOT yet run against a live Supabase
 * project. Codex must verify every method against site/index.html usage (see docs/MIGRATION_PLAN.md §4).
 *
 * Load order in site/index.html <head> (three tags, BEFORE the site's own inline script):
 *   1) inline:  window.SP_CONFIG = {supabaseUrl:'https://<ref>.supabase.co', supabaseAnonKey:'<anon key>', assetsBucket:'menu'}
 *   2) src:     /vendor/supabase.js (pinned UMD build)
 *   3) src:     /claude-shim.js
 *
 * Surface the site uses (grep "claude.use", "S.db.", "S.user.", "S.assets."):
 *   claude.use('db')        -> { collection(name), doc('coll/id') }
 *       collection(name).onSnapshot(cb, errCb)  cb({docs:[{id,exists,data()}], empty})
 *       collection(name).doc(id)                -> DocRef
 *       collection(name).add(data)              -> {id}   (generic adapter method)
 *       DocRef.get() / .set(data) / .update(patch) / .delete() / .onSnapshot(cb, errCb)
 *       DocSnapshot {id, exists:boolean, data()}
 *   claude.use('user')      -> { id(), canEdit() }   canEdit() === signed-in admin
 *   claude.use('assets')    -> { upload(blob) -> {url} }   (admin photo upload -> Supabase Storage)
 *   claude.use('downloads') -> null  (site falls back to a normal <a download>)
 *   claude.use('auth')      -> { signIn(email,pw), signOut(), session() }   (NEW: replaces ADM_HASH login)
 *
 * Data lives in ONE table `public.docs (collection text, id text, data jsonb)` — see
 * backend/supabase/migrations/0001_docs.sql. Security is enforced ONLY by RLS there.
 */
(() => {
  const cfg = window.SP_CONFIG || {};
  if (!window.supabase || !cfg.supabaseUrl) { console.warn('[shim] Supabase not configured — site runs on static menu.json only'); return; }
  const sb = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey, { auth: { persistSession: true, autoRefreshToken: true } });
  const BUCKET = cfg.assetsBucket || 'menu';

  const snap = (id, row) => ({ id, exists: !!row, data: () => (row ? row.data : undefined) });
  const split = p => { const i = p.indexOf('/'); return [p.slice(0, i), p.slice(i + 1)]; };
  const fail = (err, cb) => { console.warn('[shim]', err); if (cb) try { cb(err); } catch (_) {} };

  // One realtime channel per collection, shared by all listeners of that collection.
  const chans = {};
  function listen(collection, onChange) {
    let c = chans[collection];
    if (!c) {
      c = chans[collection] = { subs: new Set(), ch: null };
      c.ch = sb.channel('docs:' + collection)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'docs', filter: 'collection=eq.' + collection },
          () => c.subs.forEach(f => f()))
        .subscribe();
    }
    c.subs.add(onChange);
    return () => { c.subs.delete(onChange); };
  }

  async function readColl(collection) {
    const out = []; let from = 0; const PAGE = 1000;
    for (;;) {
      const { data, error } = await sb.from('docs').select('id,data').eq('collection', collection).order('id').range(from, from + PAGE - 1);
      if (error) throw error;
      out.push(...data); if (data.length < PAGE) break; from += PAGE;
    }
    return out;
  }
  async function readDoc(collection, id) {
    const { data, error } = await sb.from('docs').select('id,data').eq('collection', collection).eq('id', id).maybeSingle();
    if (error) throw error; return data;
  }

  function docRef(collection, id) {
    return {
      id,
      async get() { return snap(id, await readDoc(collection, id)); },
      async set(data) {
        const { error } = await sb.from('docs').upsert({ collection, id, data }, { onConflict: 'collection,id' });
        if (error) throw error;
      },
      // Firestore-style shallow merge of top-level fields; atomic in SQL (see doc_update()).
      async update(patch) {
        const { error } = await sb.rpc('doc_update', { p_collection: collection, p_id: id, p_patch: patch });
        if (error) throw error;
      },
      async delete() {
        const { error } = await sb.from('docs').delete().eq('collection', collection).eq('id', id);
        if (error) throw error;
      },
      onSnapshot(cb, errCb) {
        let alive = true;
        const pull = () => readDoc(collection, id).then(r => alive && cb(snap(id, r))).catch(e => fail(e, errCb));
        pull(); const off = listen(collection, pull);
        return () => { alive = false; off(); };
      },
    };
  }

  const db = {
    doc(path) { const [c, i] = split(path); return docRef(c, i); },
    collection(name) {
      return {
        doc: id => docRef(name, id),
        async add(data) {
          const id = (crypto.randomUUID && crypto.randomUUID()) || String(Date.now()) + Math.random().toString(16).slice(2);
          const { error } = await sb.from('docs').insert({ collection: name, id, data });
          if (error) throw error; return { id };
        },
        onSnapshot(cb, errCb) {
          let alive = true, busy = false, again = false, last = '';
          const pull = async () => {
            if (busy) { again = true; return; }
            busy = true;
            do {
              again = false;
              try {
                const rows = await readColl(name);
                if (alive && !again) {
                  const signature = JSON.stringify(rows);
                  if (signature !== last) {
                    last = signature;
                    const docs = rows.map(r => snap(r.id, r)); cb({ docs, empty: !docs.length });
                  }
                }
              } catch (e) { if (alive) fail(e, errCb); }
            } while (alive && again);
            busy = false;
          };
          pull(); const off = listen(name, pull);
          return () => { alive = false; off(); };
        },
      };
    },
  };

  async function isAdmin() {
    const { data: s } = await sb.auth.getSession(); if (!s.session) return false;
    const { data, error } = await sb.rpc('is_admin'); return !error && !!data;
  }
  const anonId = () => { try { let v = localStorage.getItem('sp_anon'); if (!v) { v = crypto.randomUUID(); localStorage.setItem('sp_anon', v); } return v; } catch (_) { return 'anon'; } };

  const user = {
    async id() { const { data } = await sb.auth.getSession(); return (data.session && data.session.user.id) || anonId(); },
    canEdit: isAdmin,
  };

  const assets = {
    async upload(blob) {
      const ext = (blob.type && blob.type.split('/')[1]) || 'webp';
      const path = 'uploads/' + new Date().toISOString().slice(0, 10) + '/' + (crypto.randomUUID ? crypto.randomUUID() : Date.now()) + '.' + ext;
      const { error } = await sb.storage.from(BUCKET).upload(path, blob, { contentType: blob.type || 'image/webp', upsert: false });
      if (error) throw error;
      return { url: sb.storage.from(BUCKET).getPublicUrl(path).data.publicUrl };
    },
  };

  const auth = {
    async signIn(email, password) {
      const { error } = await sb.auth.signInWithPassword({ email: String(email).trim().toLowerCase(), password });
      if (error) return { ok: false, error: error.message };
      const ok = await isAdmin();
      if (!ok) await sb.auth.signOut();
      return { ok };
    },
    async signOut() { await sb.auth.signOut(); },
    async session() { const { data } = await sb.auth.getSession(); return data.session; },
    isAdmin,
  };

  window.claude = {
    async use(name) {
      if (name === 'db') return db;
      if (name === 'user') return user;
      if (name === 'assets') return assets;
      if (name === 'auth') return auth;
      return null; // 'downloads' etc. -> site uses its own fallbacks
    },
    supabase: sb,
  };
})();
