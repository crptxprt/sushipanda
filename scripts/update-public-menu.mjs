// Run locally after refreshing db-export/. Only public collections enter site/menu.json.
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
async function collection(name) {
  const dir = resolve(root, 'db-export', name);
  const out = {};
  for (const file of await readdir(dir)) {
    if (file.endsWith('.json')) {
      out[file.slice(0, -5)] = JSON.parse(await readFile(resolve(dir, file), 'utf8'));
    }
  }
  return out;
}

const cats = await collection('cats');
const items = await collection('items');
const site = JSON.parse(await readFile(resolve(root, 'db-export/settings/site.json'), 'utf8'));
await writeFile(resolve(root, 'site/menu.json'), JSON.stringify({ cats, items, site }) + '\n');
console.log('Public menu fallback:', Object.keys(items).length, 'items,', Object.keys(cats).length, 'categories');
