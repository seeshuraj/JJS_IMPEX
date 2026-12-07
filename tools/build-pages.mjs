// Generates the static content pages (products, FAQ, French) from one template.
// Run from the repo root: `node tools/build-pages.mjs`. Edit content below, then re-run.
import { writeFileSync, mkdirSync } from 'fs';

const SITE = 'https://www.indoafric.com';
const TODAY = new Date().toISOString().slice(0, 10);
const ORG_ID = `${SITE}/#org`;
const FB = 'https://www.facebook.com/p/Indoafric-International-61584561124051/';
const WA = 'https://wa.me/224622935756';
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const strip = (h) => h.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();

const LANG_OPTIONS = [
  ['en', 'English'], ['fr', 'Français'], ['hi', 'हिन्दी'], ['ta', 'தமிழ்'], ['ml', 'മലയാളം'], ['si', 'සිංහල'], ['vi', 'Tiếng Việt'], ['zh-CN', '中文'],
  ['ms', 'Bahasa Melayu'], ['ar', 'العربية'], ['id', 'Bahasa Indonesia'], ['pt', 'Português'], ['es', 'Español'], ['de', 'Deutsch'], ['ru', 'Русский'], ['tr', 'Türkçe']
];

const T = {
  en: {
    nav: [['/#about', 'About'], ['/raw-cashew-nuts/', 'Raw cashew nuts'], ['/container-drybags/', 'Container supplies'], ['/faq/', 'FAQ']],
    cta: 'Request a quote', ctaHref: '/#contact', home: 'Home', menu: 'Open menu', lang: 'Language',
    footBlurb: 'Raw Cashew Nut in shell from Guinea, sourced, dried and shipped for processors worldwide.',
    products: 'Products', company: 'Company', follow: 'Follow', rights: 'All rights reserved.',
    ask: 'Ask about our cashews', askSub: 'Grades, quality, packing and shipping', askPh: 'Ask about KOR, grades, shipping…', close: 'Close assistant', send: 'Send question',
    ctaTitle: 'Tell us your grade, tonnage and port', ctaText: 'Send a quote request and the IndoAfric team will reply by email. Prefer to talk? Message us on WhatsApp.',
    ctaWa: 'WhatsApp the team', faqTitle: 'Questions buyers ask'
  },
  fr: {
    nav: [['/fr/#apropos', 'À propos'], ['/fr/#qualites', 'Qualités'], ['/fr/#fournitures', 'Fournitures'], ['/fr/#contact', 'Contact']],
    cta: 'Demander un devis', ctaHref: '/fr/#contact', home: 'Accueil', menu: 'Ouvrir le menu', lang: 'Langue',
    footBlurb: 'Noix de cajou brutes en coque de Guinée, achetées, séchées et expédiées pour les transformateurs du monde entier.',
    products: 'Produits', company: 'Société', follow: 'Suivre', rights: 'Tous droits réservés.',
    ask: 'Questions sur nos noix de cajou', askSub: 'Qualités, contrôle, emballage et expédition', askPh: 'KOR, qualités, expédition…', close: 'Fermer', send: 'Envoyer',
    ctaTitle: 'Indiquez la qualité, le tonnage et le port', ctaText: 'Envoyez votre demande par e-mail ou écrivez-nous sur WhatsApp. L’équipe IndoAfric vous répond directement.',
    ctaWa: 'WhatsApp', faqTitle: 'Questions fréquentes'
  }
};

const faqLd = (faqs, lang) => ({ '@type': 'FAQPage', inLanguage: lang, mainEntity: faqs.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: strip(a) } })) });
const crumbLd = (crumbs) => ({ '@type': 'BreadcrumbList', itemListElement: crumbs.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE + path })) });
const faqHtml = (faqs) => `<div class="faq-list">${faqs.map(([q, a]) => `<details><summary>${q}</summary><div class="faq-a">${a}</div></details>`).join('')}</div>`;

function page({ path, lang = 'en', title, description, h1, lede, crumbs, body, ld = [], alternates, faqs }) {
  const t = T[lang];
  const url = SITE + path;
  const graph = [
    { '@type': 'WebPage', '@id': url + '#page', url, name: title, description, inLanguage: lang, isPartOf: { '@id': `${SITE}/#website` }, about: { '@id': ORG_ID }, dateModified: TODAY },
    { '@type': 'Organization', '@id': ORG_ID, name: 'IndoAfric', alternateName: ['Indo-Afric', 'Indo Afric', 'IndoAfric International', 'Indoafric International'], url: SITE + '/', logo: `${SITE}/images/brand/icon-512.png`, email: 'contact@indoafric.com', sameAs: [FB] },
    { '@type': 'WebSite', '@id': `${SITE}/#website`, url: SITE + '/', name: 'IndoAfric', publisher: { '@id': ORG_ID } },
    crumbLd(crumbs), ...ld
  ];
  if (faqs) graph.push(faqLd(faqs, lang));
  const alt = alternates ? alternates.map(([l, p]) => `<link rel="alternate" hreflang="${l}" href="${SITE + p}">`).join('\n    ') : '';
  const navLinks = t.nav.map(([h, l]) => `<a href="${h}"${h === path ? ' aria-current="page"' : ''}>${l}</a>`).join('\n                ');
  const crumbHtml = crumbs.map(([n, p], i) => i < crumbs.length - 1 ? `<a href="${p}">${n}</a>` : `<span aria-current="page">${n}</span>`).join('<span aria-hidden="true">/</span>');
  const html = `<!DOCTYPE html>
<html lang="${lang}">

<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${esc(title)}</title>
    <meta name="description" content="${esc(description)}">
    <meta name="theme-color" content="#082317">
    <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1">
    <link rel="canonical" href="${url}">
    ${alt}
    <link rel="icon" href="/favicon.ico" sizes="any">
    <link rel="icon" type="image/svg+xml" href="/images/brand/indoafric-logo.svg">
    <link rel="apple-touch-icon" href="/images/brand/icon-180.png">
    <link rel="manifest" href="/site.webmanifest">
    <meta property="og:type" content="website">
    <meta property="og:site_name" content="IndoAfric">
    <meta property="og:locale" content="${lang === 'fr' ? 'fr_FR' : 'en_US'}">
    <meta property="og:url" content="${url}">
    <meta property="og:title" content="${esc(title)}">
    <meta property="og:description" content="${esc(description)}">
    <meta property="og:image" content="${SITE}/images/brand/og-image.jpg">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="${esc(title)}">
    <meta name="twitter:description" content="${esc(description)}">
    <meta name="twitter:image" content="${SITE}/images/brand/og-image.jpg">
    <link rel="preload" href="/fonts/big-shoulders-stencil-display-latin-800-normal.woff2" as="font" type="font/woff2" crossorigin>
    <link rel="stylesheet" href="/css/site.css">
    <script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph })}</script>
</head>

<body class="subpage">
    <a class="skip" href="#main">${lang === 'fr' ? 'Aller au contenu' : 'Skip to content'}</a>
    <header class="site-header solid">
        <div class="wrap bar">
            <a class="brand" href="${lang === 'fr' ? '/fr/' : '/'}" aria-label="IndoAfric ${t.home}">
                <img src="/images/brand/indoafric-logo.svg" alt="" width="44" height="44">
                <span class="brand-name notranslate" translate="no">IndoAfric</span>
            </a>
            <nav class="nav" id="site-nav" aria-label="Main">
                ${navLinks}
                <a class="btn btn-primary" href="${t.ctaHref}">${t.cta}</a>
            </nav>
            <label class="lang" title="${t.lang}">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"/></svg>
                <span class="visually-hidden">${t.lang}</span>
                <select id="lang-select" class="notranslate" translate="no">
                    ${LANG_OPTIONS.map(([v, l]) => `<option value="${v}">${l}</option>`).join('\n                    ')}
                </select>
            </label>
            <div id="google_translate_element" aria-hidden="true"></div>
            <button class="menu-toggle" type="button" aria-controls="site-nav" aria-expanded="false" aria-label="${t.menu}">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>
            </button>
        </div>
        <div class="corridor" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span><span></span></div>
    </header>

    <main id="main">
        <section class="page-hero">
            <div class="wrap">
                <nav class="crumbs" aria-label="Breadcrumb">${crumbHtml}</nav>
                <h1>${h1}</h1>
                <p class="lede">${lede}</p>
                <div class="actions">
                    <a class="btn btn-primary" href="${t.ctaHref}">${t.cta}</a>
                    <a class="btn btn-light" href="${WA}" target="_blank" rel="noopener">${t.ctaWa}</a>
                </div>
            </div>
        </section>
${body}
        ${faqs ? `<section class="section page-faq" id="faq"><div class="wrap narrow"><h2>${t.faqTitle}</h2>${faqHtml(faqs)}</div></section>` : ''}
        <section class="cta-band">
            <div class="wrap">
                <div><h2>${t.ctaTitle}</h2><p>${t.ctaText}</p></div>
                <div class="actions">
                    <a class="btn btn-primary" href="${t.ctaHref}">${t.cta}</a>
                    <a class="btn btn-light" href="${WA}" target="_blank" rel="noopener">${t.ctaWa}</a>
                </div>
            </div>
        </section>
    </main>

    <footer class="site-footer">
        <div class="wrap">
            <div class="top">
                <div>
                    <div class="mark"><span><img src="/images/brand/indoafric-logo.svg" alt="" width="44" height="44"></span><strong>IndoAfric</strong></div>
                    <p class="blurb">${t.footBlurb}</p>
                </div>
                <div>
                    <h3>${t.products}</h3>
                    <ul><li><a href="/raw-cashew-nuts/">Raw cashew nuts (RCN)</a></li><li><a href="/container-drybags/">Container drybags</a></li><li><a href="/kraft-paper-liners/">Kraft paper liners</a></li><li><a href="/faq/">FAQ</a></li><li><a href="/fr/" hreflang="fr" lang="fr">Français</a></li></ul>
                </div>
                <div>
                    <h3>${t.follow}</h3>
                    <ul><li><a href="${FB}" target="_blank" rel="noopener noreferrer">Facebook</a></li><li><a href="mailto:contact@indoafric.com">contact@indoafric.com</a></li><li><a href="tel:+224622935756">+224 622 93 57 56</a></li><li><a href="tel:+919940049123">+91 99400 49123</a></li></ul>
                </div>
            </div>
            <div class="legal"><p>&copy; <span id="year">2026</span> IndoAfric. ${t.rights}</p><p>Conakry, Guinea</p></div>
        </div>
        <div class="corridor" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span><span></span></div>
    </footer>

    <div id="assistant" class="assistant">
        <div class="as-panel" hidden role="dialog" aria-label="${t.ask}">
            <div class="as-head">
                <img src="/images/brand/indoafric-logo.svg" alt="" width="30" height="30">
                <div><strong>Ask IndoAfric</strong><span>${t.askSub}</span></div>
                <button class="as-close" type="button" aria-label="${t.close}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
            </div>
            <div class="as-log" aria-live="polite"></div>
            <div class="as-chips"></div>
            <form class="as-form"><label class="visually-hidden" for="as-input">${t.askPh}</label><input id="as-input" autocomplete="off" placeholder="${t.askPh}"><button type="submit" aria-label="${t.send}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button></form>
        </div>
        <button class="as-toggle" type="button" aria-expanded="false" aria-label="${t.ask}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/><path d="M8.5 10.5h7M8.5 13.5h4.5"/></svg><span>${t.ask}</span></button>
    </div>
    <script type="module" src="/js/page.js"></script>
</body>

</html>
`;
  const dir = '.' + path;
  mkdirSync(dir, { recursive: true });
  writeFileSync(dir + 'index.html', html);
  console.log('wrote', dir + 'index.html');
}

// ---------------- Shared facts ----------------
const GRADES = [
  { id: 'boke', name: 'Boké', region: 'Boké region, Lower Guinea (coastal)', kor: '46–50 lbs', count: '~200 nuts per kg', moisture: 'Below 9%', note: 'Our higher out-turn origin, for processors who price on yield.' },
  { id: 'kankan', name: 'Kankan', region: 'Kankan region, Upper Guinea', kor: '42–45 lbs', count: '~200 nuts per kg', moisture: 'Below 9%', note: 'Steady out-turn for high-volume processing lines.' }
];
const MARKETS = 'India, Vietnam, China, Sri Lanka, Malaysia and Dubai';
const product = (g) => ({
  '@type': 'Product', '@id': `${SITE}/raw-cashew-nuts/#${g.id}`, name: `${g.name} grade Raw Cashew Nut (RCN) in shell`,
  description: `Raw cashew nuts in shell from the ${g.region}. Out-turn (KOR) ${g.kor} per 80 kg bag, nut count ${g.count}, moisture ${g.moisture.toLowerCase()}. Packed in jute bags and shipped from the Port of Conakry.`,
  brand: { '@id': ORG_ID }, manufacturer: { '@id': ORG_ID }, category: 'Raw cashew nuts in shell (RCN)',
  countryOfOrigin: { '@type': 'Country', name: 'Guinea' }, image: `${SITE}/images/web/sourcing.webp`,
  additionalProperty: [
    { '@type': 'PropertyValue', name: 'Kernel out-turn ratio (KOR)', value: g.kor, description: 'lbs of kernels per 80 kg bag' },
    { '@type': 'PropertyValue', name: 'Nut count', value: g.count },
    { '@type': 'PropertyValue', name: 'Moisture', value: g.moisture },
    { '@type': 'PropertyValue', name: 'Origin', value: g.region },
    { '@type': 'PropertyValue', name: 'Port of loading', value: 'Conakry, Guinea' }
  ]
});

// ---------------- Raw cashew nuts ----------------
const rcnFaqs = [
  ['What is the KOR of IndoAfric’s Guinea raw cashew nuts?', '<p>Boké grade runs at an out-turn (KOR) of 46–50 lbs per 80 kg bag and Kankan grade at 42–45 lbs. These are typical figures for the season; each contract is backed by the inspection report for that lot.</p>'],
  ['Which is better, Kankan or Boké RCN?', '<p>Both are raw cashew nuts in shell from Guinea with a nut count around 200 per kg and moisture below 9%. Boké has the higher out-turn, so it suits processors who price on kernel yield; Kankan gives a steady out-turn for high-volume lines. The right choice depends on your processing line and budget.</p>'],
  ['Can I get a sample and a cutting-test report?', '<p>Yes. Ask for a sample and a cutting-test report for the current crop through the <a href="/#contact">quote form</a> before you contract.</p>'],
  ['Where do you ship raw cashew nuts from, and to which countries?', `<p>All lots are loaded by the ton at the Port of Conakry, Guinea. IndoAfric supplies buyers in ${MARKETS}. Send your destination port for freight terms.</p>`],
  ['How are the raw cashew nuts packed?', '<p>In jute bags. Containers are lined with kraft paper and protected with desiccant drybags before loading.</p>'],
  ['What is the price of Guinea RCN?', '<p>RCN prices move with the crop and the market, so IndoAfric quotes per enquiry. Send the grade, tonnage and destination port for a quotation.</p>']
];
page({
  path: '/raw-cashew-nuts/',
  title: 'Raw Cashew Nuts (RCN) in Shell from Guinea: Boké & Kankan Grades | IndoAfric',
  description: 'Guinea raw cashew nuts in shell from IndoAfric: Boké 46–50 lbs KOR and Kankan 42–45 lbs KOR, ~200 nuts/kg, moisture below 9%. Shipped from Conakry to India, Vietnam, China and more.',
  h1: 'Raw cashew nuts in shell from Guinea',
  lede: `IndoAfric supplies Raw Cashew Nut (RCN) in shell from two Guinean origins, Boké and Kankan, to processing units in ${MARKETS}.`,
  crumbs: [['Home', '/'], ['Raw cashew nuts', '/raw-cashew-nuts/']],
  ld: GRADES.map(product),
  faqs: rcnFaqs,
  body: `
        <section class="section">
            <div class="wrap">
                <div class="section-head"><h2>Grades at a glance</h2><p>Typical figures for the season. Each contract is backed by the inspection report for that lot.</p></div>
                <div class="table-scroll">
                <table class="spec-table">
                    <thead><tr><th scope="col">Grade</th><th scope="col">Origin</th><th scope="col">Out-turn (KOR)</th><th scope="col">Nut count</th><th scope="col">Moisture</th><th scope="col">Packing</th></tr></thead>
                    <tbody>${GRADES.map((g) => `<tr><th scope="row"><a href="#${g.id}">${g.name}</a></th><td>${g.region}</td><td>${g.kor}<small> per 80 kg</small></td><td>${g.count}</td><td>${g.moisture}</td><td>Jute bags</td></tr>`).join('')}</tbody>
                </table>
                </div>
            </div>
        </section>
        <section class="section alt">
            <div class="wrap two-col">
                ${GRADES.map((g) => `<article class="grade-card" id="${g.id}"><h2>${g.name} grade RCN</h2><p class="muted">${g.region}</p><dl><div><dt>Out-turn (KOR)</dt><dd>${g.kor}</dd></div><div><dt>Nut count</dt><dd>${g.count}</dd></div><div><dt>Moisture</dt><dd>${g.moisture}</dd></div></dl><p>${g.note}</p><a class="btn btn-primary small" href="/?grade=${encodeURIComponent(g.name)}#contact">Request a ${g.name} quote</a></article>`).join('\n                ')}
            </div>
        </section>
        <section class="section">
            <div class="wrap narrow prose">
                <h2>How to read an RCN specification</h2>
                <h3>Out-turn (KOR)</h3>
                <p>The kernel out-turn ratio is the weight, in lbs, of good kernels recovered from one 80 kg bag of raw nuts. It is measured with a cutting test on a sample from the lot and is the main driver of the RCN price: a higher KOR means more kernel per bag.</p>
                <h3>Nut count</h3>
                <p>The number of raw nuts in one kilogram. A lower count means larger nuts. Both IndoAfric grades run at about 200 nuts per kg.</p>
                <h3>Moisture</h3>
                <p>Raw cashew nuts must be dry to store and ship safely; damp nuts can mould and lose quality at sea. Every IndoAfric lot is sun-dried on open yards to below 9% moisture before bagging, then checked again before shipment.</p>
                <h2>Quality control, from farm to container</h2>
                <ol class="steps-list">
                    <li><strong>Sourcing.</strong> Bought directly from farms in Guinea’s growing regions.</li>
                    <li><strong>Drying.</strong> Sun-dried on open yards to below 9% moisture.</li>
                    <li><strong>Quality check.</strong> First inspection for defects, foreign matter and moisture.</li>
                    <li><strong>Packing.</strong> Filled and stitched in jute bags.</li>
                    <li><strong>Final QC.</strong> Pre-shipment inspection of the stacked lot.</li>
                    <li><strong>Shipping.</strong> Loaded by the ton at the Port of Conakry.</li>
                </ol>
                <h2>Shipping and markets</h2>
                <p>IndoAfric ships raw cashew nuts from the Port of Conakry to buyers in ${MARKETS}. Containers are lined with <a href="/kraft-paper-liners/">kraft paper liners</a> and protected with <a href="/container-drybags/">container desiccant drybags</a> to keep the cargo dry during the voyage.</p>
            </div>
        </section>`
});

// ---------------- Container drybags ----------------
const dryFaqs = [
  ['What is “container rain”?', '<p>When a container moves between warm and cool climates, moisture in the air and in the cargo condenses on the cold steel roof and walls and drips back onto the goods. Desiccant drybags absorb that moisture before it can condense.</p>'],
  ['Where are drybags placed in a container?', '<p>They are hung along the container’s side walls before the cargo is loaded, so air can move around them throughout the voyage.</p>'],
  ['How many drybags does one container need?', '<p>It depends on the cargo, the container size, the route and the time at sea. Tell IndoAfric the cargo, container type (20 ft or 40 ft) and route, and the team will recommend a quantity.</p>'],
  ['Do drybags replace kraft paper liners?', '<p>No, they work together. <a href="/kraft-paper-liners/">Kraft paper liners</a> line the walls and floor to stop drips and contamination reaching the cargo; drybags take moisture out of the air.</p>'],
  ['Can I buy drybags separately from a raw cashew order?', '<p>Ask the team about your quantity and destination through the <a href="/?grade=Container%20supplies#contact">quote form</a>.</p>']
];
page({
  path: '/container-drybags/',
  title: 'Container Desiccant Drybags for Cashew & Agri Cargo | IndoAfric',
  description: 'Container desiccant drybags that absorb moisture and stop condensation (“container rain”) on ocean shipments of raw cashew nuts and other dry cargo. Supplied by IndoAfric, Conakry, Guinea.',
  h1: 'Container desiccant drybags',
  lede: 'Moisture-absorbing bags hung inside shipping containers to keep raw cashew nuts and other dry cargo dry during the voyage.',
  crumbs: [['Home', '/'], ['Container drybags', '/container-drybags/']],
  ld: [{ '@type': 'Product', name: 'Container desiccant drybag', description: 'Moisture-absorbing desiccant bags hung inside shipping containers to prevent condensation damage to raw cashew nuts and other dry cargo in transit.', brand: { '@id': ORG_ID }, category: 'Container desiccant', image: `${SITE}/images/web/drybag.webp` }],
  faqs: dryFaqs,
  body: `
        <section class="section">
            <div class="wrap media-row">
                <figure><img src="/images/web/drybag-640.webp" srcset="/images/web/drybag-640.webp 640w, /images/web/drybag.webp 1100w" sizes="(max-width: 820px) 92vw, 520px" width="1100" height="828" alt="Boxes of container desiccant drybags in the IndoAfric warehouse"></figure>
                <div class="prose">
                    <h2>Why containers need desiccants</h2>
                    <p>A container crossing from West Africa to Asia passes through big swings in temperature. Warm, humid air inside the box, together with moisture given off by the cargo itself, condenses on the cold steel roof and walls and drips back down. Shippers call it container rain.</p>
                    <p>For raw cashew nuts that means wet bags, mould and quality claims at the destination. Drybags absorb the moisture from the air inside the container before it can condense.</p>
                    <h2>How they are used</h2>
                    <p>Drybags are hung along the side walls of the container before loading and stay in place for the whole voyage. They work best together with <a href="/kraft-paper-liners/">kraft paper liners</a> on the walls and floor.</p>
                    <h2>Ordering</h2>
                    <p>The right number of bags depends on the cargo, the container size, the route and the time at sea. Share those details and the IndoAfric team will recommend a quantity.</p>
                </div>
            </div>
        </section>`
});

// ---------------- Kraft paper liners ----------------
const kraftFaqs = [
  ['What does a kraft paper container liner do?', '<p>It lines the container walls and floor with heavy kraft paper so condensation and dirt on the steel do not reach the cargo, and it protects jute bags from rust and rough surfaces.</p>'],
  ['Are kraft liners used with drybags?', '<p>Yes. The liner keeps drips and contamination off the cargo, and <a href="/container-drybags/">desiccant drybags</a> take moisture out of the air. Most RCN shipments use both.</p>'],
  ['How do I order kraft paper liners?', '<p>Send the number and size of containers you are loading through the <a href="/?grade=Container%20supplies#contact">quote form</a>.</p>']
];
page({
  path: '/kraft-paper-liners/',
  title: 'Kraft Paper Container Liners for Cashew Shipments | IndoAfric',
  description: 'Heavy kraft paper liners for container walls and floors that keep condensation and contamination away from raw cashew nuts and other bagged cargo. Supplied by IndoAfric, Conakry, Guinea.',
  h1: 'Kraft paper container liners',
  lede: 'Heavy kraft lining for container walls and floors that keeps condensation and contamination away from bagged cargo.',
  crumbs: [['Home', '/'], ['Kraft paper liners', '/kraft-paper-liners/']],
  ld: [{ '@type': 'Product', name: 'Kraft paper container liner', description: 'Heavy kraft paper lining for shipping container walls and floors that prevents condensation damage and contamination of bagged cargo such as raw cashew nuts.', brand: { '@id': ORG_ID }, category: 'Container liner', image: `${SITE}/images/web/kraft_paper.webp` }],
  faqs: kraftFaqs,
  body: `
        <section class="section">
            <div class="wrap media-row">
                <figure><img src="/images/web/kraft_paper-640.webp" srcset="/images/web/kraft_paper-640.webp 360w, /images/web/kraft_paper.webp 619w" sizes="(max-width: 820px) 70vw, 360px" width="619" height="1100" alt="Shipping container lined with kraft paper before loading jute bags"></figure>
                <div class="prose">
                    <h2>What the liner protects against</h2>
                    <p>The steel walls and floor of a container sweat as temperatures change at sea, and they can carry dust, rust and residues from earlier cargo. A kraft paper liner puts a clean, absorbent layer between the steel and the bags.</p>
                    <h2>How it is fitted</h2>
                    <p>The liner is fixed to the side walls and laid across the floor before the jute bags go in. Pair it with <a href="/container-drybags/">desiccant drybags</a> to remove moisture from the air as well.</p>
                    <h2>Who uses it</h2>
                    <p>Exporters of raw cashew nuts and other bagged dry cargo shipping long ocean routes, such as West Africa to India and Southeast Asia.</p>
                </div>
            </div>
        </section>`
});

// ---------------- FAQ ----------------
const allFaqs = [
  ['Who is IndoAfric?', `<p>IndoAfric (also written Indo-Afric, IndoAfric International) is a cashew trading house working between Guinea and India. Its team in Conakry sources raw cashew nuts from farmers, controls drying and quality on the ground, and ships from the Port of Conakry to buyers in ${MARKETS}.</p>`],
  ['What products does IndoAfric sell?', '<p><a href="/raw-cashew-nuts/">Raw Cashew Nut (RCN) in shell</a> in two grades, Boké and Kankan, plus container protection supplies: <a href="/container-drybags/">desiccant drybags</a> and <a href="/kraft-paper-liners/">kraft paper liners</a>.</p>'],
  ...rcnFaqs,
  ['Does IndoAfric sell processed cashew kernels (W180, W240, W320)?', '<p>No. IndoAfric trades raw cashew nuts in shell for processing units, not processed kernels.</p>'],
  ['What are IndoAfric’s payment and contract terms?', '<p>Payment and contract terms are agreed with each buyer. Contact the sales team by email at contact@indoafric.com or on WhatsApp.</p>'],
  dryFaqs[0], dryFaqs[2], kraftFaqs[0],
  ['How do I contact IndoAfric?', '<p>Email contact@indoafric.com, call Conakry on +224 622 93 57 56 or India on +91 99400 49123, message on WhatsApp, or use the <a href="/#contact">quote form</a>.</p>']
];
page({
  path: '/faq/',
  title: 'FAQ: Guinea Raw Cashew Nuts, KOR, Shipping & Drybags | IndoAfric',
  description: 'Answers on IndoAfric’s Guinea raw cashew nuts: Boké and Kankan KOR, nut count, moisture, samples, packing, shipping from Conakry, prices, and container drybags and kraft liners.',
  h1: 'Frequently asked questions',
  lede: 'Straight answers on our raw cashew nut grades, quality checks, shipping and container supplies.',
  crumbs: [['Home', '/'], ['FAQ', '/faq/']],
  faqs: allFaqs,
  body: ''
});

// ---------------- French ----------------
const frFaqs = [
  ['Quel est le KOR des noix de cajou brutes de Guinée d’IndoAfric ?', '<p>La qualité Boké a un rendement (KOR) de 46 à 50 lbs par sac de 80 kg, la qualité Kankan de 42 à 45 lbs. Ce sont des valeurs typiques de la saison ; chaque contrat s’appuie sur le rapport d’inspection du lot.</p>'],
  ['Puis-je obtenir un échantillon et un rapport de test de coupe ?', '<p>Oui. Demandez un échantillon et un rapport de test de coupe de la récolte en cours par e-mail ou WhatsApp avant de contracter.</p>'],
  ['D’où expédiez-vous et vers quels pays ?', '<p>Tous les lots sont chargés à la tonne au port de Conakry, en Guinée, pour des acheteurs en Inde, au Vietnam, en Chine, au Sri Lanka, en Malaisie et à Dubaï.</p>'],
  ['Quel est le prix de l’anacarde de Guinée ?', '<p>Le prix suit la récolte et le marché ; IndoAfric établit un devis pour chaque demande. Indiquez la qualité, le tonnage et le port de destination.</p>']
];
page({
  path: '/fr/', lang: 'fr',
  title: 'IndoAfric | Exportateur de noix de cajou brutes (anacarde) de Guinée',
  description: 'IndoAfric exporte des noix de cajou brutes en coque (anacarde) de Guinée : qualités Boké (KOR 46–50 lbs) et Kankan (KOR 42–45 lbs), humidité inférieure à 9 %, expédiées du port de Conakry.',
  h1: 'Noix de cajou brutes de Guinée, expédiées jusqu’à votre usine.',
  lede: 'IndoAfric achète l’anacarde (noix de cajou brute en coque) directement auprès des producteurs guinéens, sèche et contrôle chaque lot, et l’expédie du port de Conakry vers l’Inde, le Vietnam, la Chine, le Sri Lanka, la Malaisie et Dubaï.',
  crumbs: [['Accueil', '/fr/']],
  alternates: [['en', '/'], ['fr', '/fr/'], ['x-default', '/']],
  faqs: frFaqs,
  body: `
        <section class="section" id="apropos">
            <div class="wrap narrow prose">
                <h2>Une maison de négoce entre la Guinée et l’Inde</h2>
                <p>Notre équipe à Conakry achète auprès des producteurs, contrôle le séchage et la qualité sur le terrain et prépare chaque lot pour l’export. Les acheteurs ont un seul interlocuteur, de la ferme au port de chargement, avec des contacts en Guinée et en Inde.</p>
            </div>
        </section>
        <section class="section alt" id="qualites">
            <div class="wrap">
                <div class="section-head"><h2>Nos qualités d’anacarde</h2><p>Valeurs typiques de la saison. Chaque contrat s’appuie sur le rapport d’inspection du lot.</p></div>
                <div class="table-scroll">
                <table class="spec-table">
                    <thead><tr><th scope="col">Qualité</th><th scope="col">Origine</th><th scope="col">Rendement (KOR)</th><th scope="col">Grainage</th><th scope="col">Humidité</th><th scope="col">Emballage</th></tr></thead>
                    <tbody>
                        <tr><th scope="row">Boké</th><td>Région de Boké, Basse-Guinée</td><td>46–50 lbs<small> par sac de 80 kg</small></td><td>~200 noix par kg</td><td>Moins de 9 %</td><td>Sacs de jute</td></tr>
                        <tr><th scope="row">Kankan</th><td>Région de Kankan, Haute-Guinée</td><td>42–45 lbs<small> par sac de 80 kg</small></td><td>~200 noix par kg</td><td>Moins de 9 %</td><td>Sacs de jute</td></tr>
                    </tbody>
                </table>
                </div>
            </div>
        </section>
        <section class="section">
            <div class="wrap narrow prose">
                <h2>De la ferme au conteneur</h2>
                <ol class="steps-list">
                    <li><strong>Achat.</strong> Directement auprès des fermes des régions productrices de Guinée.</li>
                    <li><strong>Séchage.</strong> Au soleil sur aires de séchage, jusqu’à moins de 9 % d’humidité.</li>
                    <li><strong>Contrôle qualité.</strong> Première inspection : défauts, corps étrangers et humidité.</li>
                    <li><strong>Ensachage.</strong> En sacs de jute cousus.</li>
                    <li><strong>Contrôle final.</strong> Inspection avant expédition du lot empilé.</li>
                    <li><strong>Expédition.</strong> Chargement à la tonne au port de Conakry.</li>
                </ol>
            </div>
        </section>
        <section class="section alt" id="fournitures">
            <div class="wrap narrow prose">
                <h2>Fournitures de protection des conteneurs</h2>
                <h3>Sacs déshydratants (drybags)</h3>
                <p>Sacs absorbeurs d’humidité suspendus le long des parois du conteneur pour éviter la condensation (« pluie de conteneur ») pendant le transport maritime.</p>
                <h3>Papier kraft</h3>
                <p>Revêtement kraft épais pour les parois et le plancher du conteneur, qui protège la marchandise de la condensation et de la contamination.</p>
            </div>
        </section>
        <section class="section" id="contact">
            <div class="wrap narrow prose">
                <h2>Contact</h2>
                <p>E-mail : <a href="mailto:contact@indoafric.com?subject=Demande%20de%20devis">contact@indoafric.com</a><br>Conakry : <a href="tel:+224622935756">+224 622 93 57 56</a><br>Inde : <a href="tel:+919940049123">+91 99400 49123</a><br>WhatsApp : <a href="${WA}" target="_blank" rel="noopener">+224 622 93 57 56</a></p>
                <p>Vous pouvez aussi utiliser notre <a href="/#contact">formulaire de devis</a> (en anglais).</p>
            </div>
        </section>`
});
