// Public, crawlable first render. The client app replaces these nodes after loading.
const origin = 'https://sushipanda.rs';

const text = {
  nMenu: 'Meni', nCater: 'Ketering', nCities: 'Lokacije', nStory: 'Naša priča',
  order: 'Naruči', seeMenu: 'Pogledaj meni', fullMenu: 'Ceo meni',
  heroP: 'Porodični sushi restoran i sushi barovi. Sveže rolnice i velike porcije u Kragujevcu, Kraljevu i Jagodini.',
  sigH: 'Najtraženije', sigP: 'Rolnice i jela koja gosti najčešće naručuju.',
  catH: 'Šta jedemo danas?', storyE: 'Naša priča',
  storyH: 'Porodica. Tri grada. Jedan ukus.',
  storyP: 'Sushi Panda je porodični restoran. Počeli smo u Kragujevcu 2025. sa jednom idejom: pošten sushi, velike porcije i isti kvalitet u svakom gradu. Danas kuvamo u Kragujevcu, Kraljevu i Jagodini.',
  cityH: 'Gde smo', cityP: 'Restoran u Kragujevcu i sushi barovi u Kraljevu i Jagodini. Dođi ili naruči preko Wolt i Glovo.',
  ctaH: 'Sushi za proslavu, slavu ili firmu.',
  ctaP: 'Postavka, dostava i live sushi chef. Od 10 do 50+ gostiju.',
  ctaB: 'Pogledaj ketering',
  kP: 'Sushi ketering i live sushi chef za proslave, slave i firme — od 10 do 50+ gostiju.',
  kAsk: 'Zatraži ponudu', kPk: 'Paketi i cene',
  fmtH: 'Vrste događaja', pkH: 'Cena po osobi',
  pkP: 'Sve ponude uključuju dostavu, postavljanje, soja sos, wasabi, đumbir i meni po dogovoru.',
  chE: 'Ekskluzivno', chH: 'Sushi chef na vašem eventu',
  chP: 'Naši sushi chefovi dolaze na lokaciju i pripremaju sushi pred gostima.',
  chB: 'Zatraži sushi chefa', galH: 'Sa naših događaja',
  fH: 'Planiraš događaj?', kcCall: 'Pozovi',
  contact: 'Kontakt',
  fAbout: 'Porodični sushi restoran, sushi barovi i ketering u Srbiji.',
};

const escape = value => String(value ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const safeLink = value => /^https:\/\//.test(value || '') ? value : '';
const url = path => `${origin}${path}`;

function fillText(html) {
  return html.replace(/<([a-z][\w-]*)([^>]*\bdata-i="([^"]+)"[^>]*)><\/\1>/gi,
    (match, tag, attrs, key) => key in text ? `<${tag}${attrs}>${escape(text[key])}</${tag}>` : match);
}

function fillNode(html, id, content) {
  const re = new RegExp(`(<([a-z]+)\\b[^>]*\\bid="${id}"[^>]*>)([\\s\\S]*?)(<\\/\\2>)`);
  if (!re.test(html)) throw new Error(`Missing SEO target #${id}`);
  return html.replace(re, (_match, open, _tag, _old, close) => open + content + close);
}

function cityRows(site) {
  return (site.cities || []).map(city => {
    const links = [['Wolt', city.wolt], ['Glovo', city.glovo], ['Mapa', city.map]]
      .filter(([, href]) => safeLink(href))
      .map(([label, href]) => `<a class="btn b-map b-sm" href="${escape(href)}" target="_blank" rel="noopener">${label} ↗</a>`).join('');
    return `<div class="row"><div><span class="lbl" style="color:var(--ember)">${escape(city.type || '')}</span><h3>${escape(city.name)}</h3></div><div class="info"><span class="addr">${escape(city.address)}</span><span class="k">${escape(city.hours)} · ${escape(city.phone)}</span><div class="go">${links}</div></div></div>`;
  }).join('');
}

function homeContent(html, snapshot) {
  const site = snapshot.site || {};
  const active = Object.values(snapshot.items || {}).filter(item => item.available !== false);
  const featured = active.filter(item => item.cut || item.img).slice(0, 4);
  html = fillNode(html, 'sig', featured.map((item, i) =>
    `<a href="/meni"><span class="n">0${i + 1}</span><img class="thumb" src="${escape(item.cut || item.img)}" alt="" loading="lazy"><h3>${escape(item.name_sr)}</h3><span class="p">${Number(item.price)>0?`${escape(item.price)} RSD`:''}</span></a>`).join(''));
  html = fillNode(html, 'tiles', Object.entries(snapshot.cats || {})
    .filter(([, cat]) => cat.visible !== false)
    .sort((a, b) => (a[1].sort || 0) - (b[1].sort || 0))
    .slice(0, 8).map(([, cat]) =>
      `<a class="tile" href="/meni"><h3>${escape(cat.name_sr)}</h3></a>`).join(''));
  html = fillNode(html, 'cityRows', cityRows(site));
  html = fillNode(html, 'pkChips', (site.packages || []).map(pack =>
    `<span>${escape(pack.name)} · ${escape(pack.price)} RSD</span>`).join(''));
  return html.replace(/(<b id="factN">)[^<]*/, `$1${active.length}`);
}

function menuContent(html, snapshot) {
  const categories = Object.entries(snapshot.cats || {})
    .filter(([, cat]) => cat.visible !== false)
    .sort((a, b) => (a[1].sort || 0) - (b[1].sort || 0));
  const items = Object.values(snapshot.items || {}).filter(item => item.available !== false);
  const sections = categories.map(([id, cat]) => {
    const list = items.filter(item => item.cat === id)
      .sort((a, b) => (a.sort || 0) - (b.sort || 0));
    if (!list.length) return '';
    return `<section class="cat-sec" id="c-${escape(id)}"><h2>${escape(cat.name_sr)}<span>${list.length}</span></h2><div class="list">${list.map(item =>
      `<article class="li"><div><b>${escape(item.name_sr)}</b>${item.desc_sr ? `<p class="muted">${escape(item.desc_sr)}</p>` : ''}</div>${Number(item.price)>0?`<span class="price">${escape(item.price)}<small>RSD</small></span>`:''}</article>`).join('')}</div></section>`;
  }).join('');
  return fillNode(html, 'menuBody', sections);
}

function cateringContent(html, snapshot) {
  const types = [
    ['Proslave', 'Rođendani i privatne proslave'],
    ['Slave', 'Posno i mrsno, tradicionalna okupljanja'],
    ['Devojačko i momačko', 'Privatni događaji'],
    ['Korporativni', 'Firme i poslovni događaji'],
  ];
  html = fillNode(html, 'formats', types.map(([name, desc]) =>
    `<a class="fmt" href="#ketering-upit"><h3>${escape(name)}</h3><p>${escape(desc)}</p></a>`).join(''));
  html = fillNode(html, 'pkgs', (snapshot.site?.packages || []).map(pack =>
    `<div class="pkg"><h3>${escape(pack.name)}</h3><p class="muted">${escape(pack.guests)}</p><div class="pp">${escape(pack.price)} <small>RSD / osoba</small></div><a class="btn b-ember" href="#ketering-upit">Zatraži ponudu</a></div>`).join(''));
  const phone = snapshot.site?.phone || '+381 66 404 049';
  const number = phone.replace(/[^+\d]/g, '');
  const whatsapp = (snapshot.site?.whatsapp || number).replace(/\D/g, '');
  return html.replace(/(<a class="kc-num" id="kcNum" )href="#"(><\/a>)/,
      (_match, before) => `${before}href="tel:${escape(number)}">${escape(phone)}</a>`)
    .replace(/(<a class="kc-b kc-call" id="kcCall" )href="#"/, `$1href="tel:${escape(number)}"`)
    .replace(/(<a class="kc-b kc-wa" id="kcWa" )href="#"/, `$1href="https://wa.me/${whatsapp}"`);
}

function graph(path, snapshot) {
  const site = snapshot.site || {};
  const organization = {
    '@type': 'Organization', '@id': url('/#organization'), name: 'Sushi Panda',
    url: url('/'), logo: url('/img/logo-symbol.webp'),
    sameAs: ['https://www.instagram.com/sushipandaofficial/'],
  };
  const website = {
    '@type': 'WebSite', '@id': url('/#website'), url: url('/'),
    name: 'Sushi Panda', inLanguage: 'sr-Latn',
    publisher: { '@id': organization['@id'] },
  };
  const nodes = [website, organization, {
    '@type': 'WebPage', '@id': url(path === '/' ? '/#webpage' : `${path}#webpage`),
    url: url(path), name: path === '/meni' ? 'Meni i cene | Sushi Panda'
      : path === '/ketering' ? 'Sushi ketering | Sushi Panda'
      : 'Sushi Panda — restoran i dostava',
    inLanguage: 'sr-Latn', isPartOf: { '@id': website['@id'] },
  }];
  if (path === '/') {
    nodes.push(...(site.cities || []).filter(city => city.hall && city.address && city.phone)
      .map(city => ({
        '@type': 'Restaurant', '@id': url(`/#${city.id || city.name.toLowerCase()}`),
        name: `Sushi Panda ${city.name}`, url: url('/'),
        image: url('/og-home-2026.jpg'), telephone: city.phone,
        servesCuisine: 'Sushi', hasMenu: url('/meni'),
        address: { '@type': 'PostalAddress', streetAddress: city.address,
          addressLocality: city.name, addressCountry: 'RS' },
        parentOrganization: { '@id': organization['@id'] },
      })));
  }
  if (path === '/ketering') nodes.push({
    '@type': 'Service', '@id': url('/ketering#service'),
    name: 'Sushi ketering', serviceType: 'Sushi catering',
    provider: { '@id': organization['@id'] },
    areaServed: (site.cities || []).map(city => ({ '@type': 'City', name: city.name })),
  });
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': nodes }).replaceAll('<', '\\u003c');
}

export function renderSeoHtml(source, path, snapshot) {
  let html = fillText(source);
  const bootstrap = JSON.stringify(snapshot).replaceAll('<', '\\u003c');
  const configTag = '<script src="/config.js"></script>';
  if (!html.includes(configTag)) throw new Error('Missing menu bootstrap insertion point');
  html = html.replace(configTag, `<script type="application/json" id="menu-bootstrap">${bootstrap}</script>\n${configTag}`);
  html = fillNode(html, 'footPhone', escape(snapshot.site?.phone || ''));
  const view = path === '/' ? 'home' : path.slice(1);
  html = html.replace(`<main class="view" id="v-${view}">`, `<main class="view on" id="v-${view}">`);
  if (path === '/') html = homeContent(html, snapshot);
  if (path === '/meni') html = menuContent(html, snapshot)
    .replace('data-view-src="cut/menu-hero.webp?v=3" alt=', 'data-view-src="cut/menu-hero.webp?v=3" src="cut/menu-hero.webp?v=3" alt=');
  if (path === '/ketering') html = cateringContent(html, snapshot)
    .replace('data-view-src="cut/k-board.webp" alt=', 'data-view-src="cut/k-board.webp" src="cut/k-board.webp" alt=');
  if (path !== '/admin') html = html.replace('</head>',
    `<script type="application/ld+json">${graph(path, snapshot)}</script>\n</head>`);
  return html;
}
