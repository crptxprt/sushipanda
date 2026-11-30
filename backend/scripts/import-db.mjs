// Import db-export/ into Supabase `public.docs`.
//   npm i @supabase/supabase-js@2.57.4
//   SUPABASE_URL=https://<ref>.supabase.co SUPABASE_SERVICE_ROLE_KEY=<service key> node backend/scripts/import-db.mjs [--dry]
// The service-role key bypasses RLS: run locally only, never ship it to the browser or commit it.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const DB = join(ROOT, 'db-export');
const dry = process.argv.includes('--dry');

const rows = [];
for (const collection of readdirSync(DB)) {
  const dir = join(DB, collection);
  if (!statSync(dir).isDirectory()) continue;
  for (const f of readdirSync(dir).filter(n => n.endsWith('.json'))) {
    rows.push({ collection, id: f.slice(0, -5), data: JSON.parse(readFileSync(join(dir, f), 'utf8')) });
  }
}
const by = rows.reduce((a, r) => ((a[r.collection] = (a[r.collection] || 0) + 1), a), {});
console.log('documents:', rows.length, by);
if (dry) process.exit(0);

const { createClient } = await import('@supabase/supabase-js');
const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) { console.error('Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY'); process.exit(1); }
const sb = createClient(url, key, { auth: { persistSession: false } });
for (let i = 0; i < rows.length; i += 200) {
  const { error } = await sb.from('docs').upsert(rows.slice(i, i + 200), { onConflict: 'collection,id' });
  if (error) { console.error('batch', i, error); process.exit(1); }
  console.log('upserted', Math.min(i + 200, rows.length), '/', rows.length);
}
console.log('done');
