import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { renderSeoHtml } from './seo-static.mjs';

const root = resolve(import.meta.dirname, '..');
const out = resolve(root, 'dist-unified');
let url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '';
let anonKey = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || '';

if (process.env.VERCEL && process.env.VERCEL_ENV !== 'preview' && (!url || !anonKey)) {
  throw new Error('Set SUPABASE_URL and SUPABASE_ANON_KEY in Vercel before production deployment');
}
if (process.env.VERCEL_ENV === 'preview' && (!url || !anonKey)) {
  console.warn('Preview uses the public menu snapshot; Supabase admin is unavailable until its environment is configured');
  url = '';
  anonKey = '';
}
if (url && !/^https:\/\/[^/]+\/?$/.test(url)) {
  throw new Error('SUPABASE_URL must be an HTTPS origin');
}
if (anonKey.startsWith('sb_secret_')) {
  throw new Error('A Supabase secret key must never be shipped to the browser');
}

await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
await cp(resolve(root, 'site'), out, {
  recursive: true,
  filter: path => !/(?:^|\/)(?:ta|shim-test)\.html$/.test(path),
});
await cp(resolve(root, 'backend/claude-shim.js'), resolve(out, 'claude-shim.js'));
for (const name of ['favicon-panda.png', '404.html']) {
  await cp(resolve(root, 'public', name), resolve(out, name));
}
await writeFile(resolve(out, 'config.js'),
  'window.SP_CONFIG = Object.freeze(' + JSON.stringify({
    supabaseUrl: url.replace(/\/$/, ''),
    supabaseAnonKey: anonKey,
    assetsBucket: 'menu',
  }) + ');\n');

const html = await readFile(resolve(out, 'index.html'), 'utf8');
const snapshot = JSON.parse(await readFile(resolve(root, 'site/menu.json'), 'utf8'));
if (/ADM_HASH|sp_adm/.test(html)) {
  throw new Error('Prototype admin hash remains in output');
}
await writeFile(resolve(out, 'index.html'), renderSeoHtml(html, '/', snapshot));
const pages = {
  meni: {
    title: 'Sushi meni i cene | Sushi Panda',
    description: 'Sushi Panda meni i cene: sushi, ramen, poke i pića. Restoran i dostava u Kragujevcu, Kraljevu i Jagodini.',
    image: 'og-meni-2026.jpg',
    imageAlt: 'Sushi Panda meni i cene',
  },
  ketering: {
    title: 'Sushi ketering za proslave i firme | Sushi Panda',
    description: 'Sushi ketering za proslave, slave i firme u Kragujevcu, Kraljevu i Jagodini. Pozovite nas ili pišite na WhatsApp.',
    image: 'og-ketering-2026.jpg',
    imageAlt: 'Sushi Panda ketering za proslave i događaje',
  },
  admin: {
    title: 'Administracija | Sushi Panda',
    description: 'Prijava za administratore Sushi Panda.',
    image: 'og-home-2026.jpg',
    imageAlt: 'Sushi Panda sushi restoran i dostava',
  },
};
for (const [path, meta] of Object.entries(pages)) {
  const pageUrl = `https://sushipanda.rs/${path}`;
  const imageUrl = `https://sushipanda.rs/${meta.image}`;
  const page = html
    .replace(/<title>[^<]*<\/title>/, `<title>${meta.title}</title>`)
    .replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${meta.description}">`)
    .replace(/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${meta.title}">`)
    .replace(/<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${meta.description}">`)
    .replace(/<meta property="og:image" content="[^"]*">/, `<meta property="og:image" content="${imageUrl}">`)
    .replace(/<meta property="og:image:alt" content="[^"]*">/, `<meta property="og:image:alt" content="${meta.imageAlt}">`)
    .replace(/<meta property="og:url" content="[^"]*">/, `<meta property="og:url" content="${pageUrl}">`)
    .replace(/<meta name="twitter:image" content="[^"]*">/, `<meta name="twitter:image" content="${imageUrl}">`)
    .replace(/<link rel="canonical" href="[^"]*">/, `<link rel="canonical" href="${pageUrl}">`)
    .replace(/<meta name="robots" content="[^"]*">/, path === 'admin'
      ? '<meta name="robots" content="noindex,nofollow">'
      : '<meta name="robots" content="index,follow,max-image-preview:large">');
  await writeFile(resolve(out, `${path}.html`),
    renderSeoHtml(page, `/${path}`, snapshot));
}
console.log('Unified static output built at dist-unified');
