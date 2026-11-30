"""Build site/shim-test.html: site/index.html + backend/claude-shim.js running on an in-memory
fake of supabase-js (window.supabase) seeded from db-export/. Proves the shim's API matches what
the site calls, without a real Supabase project. Never deploy shim-test.html (embeds private data)."""
import json, os, glob
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
rows = []
for f in glob.glob(os.path.join(ROOT, 'db-export', '*', '*.json')):
    rows.append({'collection': os.path.basename(os.path.dirname(f)), 'id': os.path.basename(f)[:-5], 'data': json.load(open(f, encoding='utf-8'))})
fake = r'''<script>window.__ROWS=%s;window.__LOG=[];
(()=>{const T=window.__ROWS;const key=r=>r.collection+'/'+r.id;const subs=[];const fire=c=>subs.filter(s=>s.c===c).forEach(s=>s.f());
function Q(){let f=[],rng=null;const q={select(){return q},eq(k,v){f.push([k,v]);return q},range(a,b){rng=[a,b];return q},
 then(res,rej){let o=T.filter(r=>f.every(([k,v])=>r[k]===v)).map(r=>({id:r.id,data:JSON.parse(JSON.stringify(r.data))}));if(rng)o=o.slice(rng[0],rng[1]+1);return Promise.resolve({data:o,error:null}).then(res,rej)},
 async maybeSingle(){const o=T.find(r=>f.every(([k,v])=>r[k]===v));return {data:o?{id:o.id,data:JSON.parse(JSON.stringify(o.data))}:null,error:null}}};return q}
let session=null;
const from=()=>({select:()=>Q(),
 async upsert(rs){[].concat(rs).forEach(r=>{const i=T.findIndex(x=>key(x)===key(r));if(i>=0)T[i]=r;else T.push(r);window.__LOG.push(['upsert',key(r)]);setTimeout(()=>fire(r.collection))});return {error:null}},
 async insert(r){T.push(r);window.__LOG.push(['insert',key(r)]);setTimeout(()=>fire(r.collection));return {error:null}},
 delete(){const f=[];const q={eq(k,v){f.push([k,v]);return q},then(res){for(let i=T.length-1;i>=0;i--)if(f.every(([k,v])=>T[i][k]===v)){window.__LOG.push(['delete',key(T[i])]);const c=T[i].collection;T.splice(i,1);setTimeout(()=>fire(c))}return Promise.resolve({error:null}).then(res)}};return q}});
window.supabase={createClient:()=>({from,
 async rpc(n,a){if(n==='is_admin')return {data:!!session,error:null};if(n==='doc_update'){const r=T.find(x=>x.collection===a.p_collection&&x.id===a.p_id);if(r)Object.assign(r.data,a.p_patch);else T.push({collection:a.p_collection,id:a.p_id,data:a.p_patch});window.__LOG.push(['update',a.p_collection+'/'+a.p_id,a.p_patch]);setTimeout(()=>fire(a.p_collection));return {error:null}}},
 auth:{async getSession(){return {data:{session}}},async signInWithPassword({email}){if(email!=='sushipanda.rs@gmail.com')return {error:{message:'invalid login'}};session={user:{id:'admin-1'}};return {error:null}},async signOut(){session=null}},
 channel(){const ch={_c:null,on(e,o,f){subs.push({c:o.filter.split('eq.')[1],f});return ch},subscribe(){return ch}};return ch},
 storage:{from:()=>({async upload(){return {error:null}},getPublicUrl:p=>({data:{publicUrl:'https://x.supabase.co/storage/v1/object/public/menu/'+p}})})}})};
window.SP_CONFIG={supabaseUrl:'https://fake.supabase.co',supabaseAnonKey:'x'};})()</script>''' % json.dumps(rows, ensure_ascii=False)
shim = '<script>' + open(os.path.join(ROOT, 'backend', 'claude-shim.js'), encoding='utf-8').read() + '</script>'
s = open(os.path.join(ROOT, 'site', 'index.html'), encoding='utf-8').read()
for tag in ('<script src="/config.js"></script>', '<script src="/vendor/supabase.js"></script>', '<script src="/claude-shim.js"></script>'):
    s = s.replace(tag, '')
i = s.find('<script>')
open(os.path.join(ROOT, 'site', 'shim-test.html'), 'w', encoding='utf-8').write(s[:i] + fake + shim + s[i:])
print('site/shim-test.html written,', len(rows), 'docs')
