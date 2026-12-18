// Builds the KC Kitchens & Bathrooms website into dist/: one layout, ten pages.
// Content: content/site.json (details), content/images.json + content/testimonials.json (copied from
// their current site by scripts/fetch-content.mjs), content/raw/{terms,privacy}.html (their legal pages).
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';

const site = JSON.parse(await readFile('content/site.json', 'utf8'));
const imgs = existsSync('content/images.json') ? JSON.parse(await readFile('content/images.json', 'utf8')) : {};
const reviews = existsSync('content/testimonials.json') ? JSON.parse(await readFile('content/testimonials.json', 'utf8')) : [];
const years = new Date().getFullYear() - site.since;

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const HERO = { src: 'img/hero-1600.webp', srcset: 'img/hero-960.webp 960w, img/hero-1600.webp 1600w, img/hero-2400.webp 2400w', w: 2576, h: 1438 };
const pick = (name) => {
  for (const list of Object.values(imgs)) for (const i of list) if (i.src.endsWith(`/${name}.webp`)) return i;
  return HERO;
};
const img = (i, alt, { eager = false, sizes = '(max-width: 860px) 100vw, 50vw' } = {}) =>
  `<img src="${i.src}"${i.srcset ? ` srcset="${i.srcset}" sizes="${sizes}"` : ''} width="${i.w}" height="${i.h}" alt="${esc(alt)}" ${eager ? 'fetchpriority="high"' : 'loading="lazy" decoding="async"'}>`;
const arrow = `<svg width="18" height="10" viewBox="0 0 18 10" aria-hidden="true"><path d="M0 5h16M12 1l4 4-4 4" fill="none" stroke="currentColor"/></svg>`;
const lines = (arr, tag = 'h2', cls = 'cap', extra = '') => `<${tag} class="${cls} lines"${extra}>${arr.map((l) => `<span class="ln"><span>${l}</span></span>`).join('')}</${tag}>`;
// "OUR" / "SERVICES" section titles with a small line beside them, as in Dean's reference video
const secHead = (a, b, note) => `<div class="sec-head"><p class="label">${note}</p>${lines([a, b], 'h2', 'cap split', ' data-scrub')}</div>`;

const NAV = [
  ['kitchens.html', 'Kitchens'],
  ['bathrooms.html', 'Bathrooms'],
  ['doors-and-worktops.html', 'Doors & Worktops'],
  ['services.html', 'Services'],
  ['about.html', 'About'],
  ['testimonials.html', 'Reviews'],
];

function layout({ file, title, description, body, home = false, tone = 'light' }) {
  const pills = NAV.map(([f, l]) => `<a href="${f}"${f === file ? ' aria-current="page"' : ''}>${l}</a>`).join('');
  const drawer = [['index.html', 'Home'], ...NAV, ['enquiries.html', 'Contact']].map(([f, l]) => `<a class="big" href="${f}"${f === file ? ' aria-current="page"' : ''}>${l}</a>`).join('');
  return `<!doctype html>
<html lang="en-GB" class="${home ? 'home' : 'inner'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="theme-color" content="#f6f2ec">
<link rel="icon" href="img/kc-mark.png">
<link rel="preload" as="font" type="font/woff2" href="fonts/inter-tight-latin-wght-normal.woff2" crossorigin>
<link rel="stylesheet" href="css/site.css">
${home ? `<link rel="preload" as="image" href="img/hero-1600.webp" imagesrcset="${HERO.srcset}" imagesizes="100vw">` : ''}
<script>
  // Loading screen on the first visit to the home page; the same sheet covers and lifts between pages.
  (function () { var h = document.documentElement, s = sessionStorage;
    var first = ${home ? 'true' : 'false'} && !s.getItem('kc-seen'); var nav = s.getItem('kc-nav');
    if (!first && !nav) h.classList.add('ld-done'); else if (!first) h.classList.add('no-loader');
    s.removeItem('kc-nav'); })();
</script>
</head>
<body>
<div id="loader" aria-hidden="true">
  <div class="ld-sheet"></div>
  <div class="ld-box"><div class="ld-mark"></div><div class="ld-name">Kitchens &amp; Bathrooms</div><div class="ld-count" aria-hidden="true">001</div><div class="ld-bar"><i></i></div></div>
</div>
<header class="head" id="head" data-tone="${tone}" data-hero-tone="${tone}">
  <div class="wrap">
    <a class="brand" href="index.html" aria-label="${esc(site.name)}, home"><i class="mark"></i><span class="wordmark">Kitchens &amp; Bathrooms</span></a>
    <nav class="pills" aria-label="Main">${pills}</nav>
    <a class="contact-btn" href="enquiries.html">Contact</a>
    <button class="menu-btn" aria-label="Menu" aria-expanded="false"><i></i><i></i></button>
  </div>
</header>
<div class="drawer" aria-hidden="true">${drawer}<div class="foot"><a class="btn" href="enquiries.html">Book an enquiry ${arrow}</a><a class="label" href="tel:${site.phoneIntl}">${site.phone}</a><a class="label" href="mailto:${site.email}">${site.email}</a></div></div>
<main id="main">
${body}
</main>
${footer()}
<div class="lightbox" aria-hidden="true"><button>Close</button><img alt=""></div>
<script src="js/site.js" defer></script>
</body>
</html>`;
}

function footer() {
  return `<footer class="foot">
  <div class="wrap">
    <div class="foot-top">
      <div><a class="brand" href="index.html"><i class="mark"></i><span class="wordmark">Kitchens &amp; Bathrooms</span></a>
        <p style="margin-top:20px;font-size:15px;max-width:40ch">A family-run kitchen and bathroom company in Bonnyrigg, designing and fitting across ${esc(site.areas)} since ${site.since}.</p></div>
      <div><h4 class="label">Visit</h4><ul>${site.address.map((a) => `<li>${esc(a)}</li>`).join('')}</ul></div>
      <div><h4 class="label">Talk to Ricky</h4><ul><li><a href="tel:${site.phoneIntl}">${site.phone}</a></li><li><a href="mailto:${site.email}">${site.email}</a></li><li><a href="${site.facebook}" rel="noopener" target="_blank">Facebook</a></li><li><a href="${site.twitter}" rel="noopener" target="_blank">Twitter</a></li></ul></div>
      <div><h4 class="label">Explore</h4><ul>${[...NAV, ['enquiries.html', 'Enquiries']].map(([f, l]) => `<li><a href="${f}">${l}</a></li>`).join('')}</ul></div>
    </div>
    <div class="foot-big" aria-hidden="true">KC Kitchens</div>
    <div class="foot-base label"><span>© ${new Date().getFullYear()} ${esc(site.name)}</span><span><a href="terms.html">Terms &amp; Conditions</a> · <a href="privacy.html">Privacy Policy</a></span><span>Spaces made for living</span></div>
  </div>
</footer>`;
}

// closing call to action over a photo, the words set right (reference video)
const cta = (image = pick('trad2')) => `
<section class="cta">
  <div class="cta-media" data-parallax="0.12">${img(image, '', { sizes: '100vw' })}</div>
  <div class="wrap">
    <p class="label">Free design and estimate</p>
    ${lines(['Let’s start', 'your', 'project'], 'h2', 'cap', ' data-scrub')}
    <a class="phone" href="tel:${site.phoneIntl}">${site.phone}</a>
    <a class="btn" href="enquiries.html">Book an enquiry ${arrow}</a>
  </div>
</section>`;

// full-photo page header with the title over it (after Kultus)
const pageHero = ({ eyebrow, words, script, lede, image, alt, buttons = true }) => `
<section class="ph" data-page-hero>
  <div class="ph-img" data-ph-img>${img(image, alt, { sizes: '100vw', eager: true })}</div>
  <div class="ph-veil"></div>
  <div class="wrap ph-copy" data-ph-copy>
    <p class="label ph-eyebrow">${eyebrow}</p>
    <h1 class="ph-title">${words.map((w, i) => `<span class="w" style="animation-delay:${0.35 + i * 0.09}s">${w}</span>`).join('')}${script ? `<span class="script">${script}</span>` : ''}</h1>
    ${lede ? `<p class="ph-lede">${lede}</p>` : ''}
    ${buttons ? `<div class="ph-btns"><a class="btn" href="enquiries.html">Book an enquiry ${arrow}</a><a class="btn ghost" href="tel:${site.phoneIntl}">${site.phone}</a></div>` : ''}
  </div>
</section>`;

// carousels only move on their own
const carousel = (slides, label) => `<div class="carousel" role="region" aria-label="${esc(label)}" data-carousel><div class="car-track">${slides}</div></div>`;
const photoSlides = (list, label) => list.map((i, k) => `<figure class="slide zoomable"><div class="ph-box">${img(i, `${label} ${k + 1}`)}</div></figure>`).join('');
const gallery = (list, label, title) =>
  list.length ? `<section class="pad"><div class="wrap">${title}${carousel(photoSlides(list, label), label)}</div></section>` : '';

const why = `<ul class="ticks">
  <li>A local family business, trading since ${site.since}</li>
  <li>Full design and installation, start to finish</li>
  <li>Made for your home and your budget</li>
  <li>Every job project managed, guaranteed and insured</li>
  <li>Free estimates and no-obligation quotes</li>
  <li>Recommended by Trustmark, Which? and Fairtrade</li>
</ul>`;

const quoteList = (list) =>
  list
    .map((r) => {
      const t = r.text.replace(/\n+/g, ' ').trim();
      return `<figure class="quote" data-rise><figcaption><strong>${esc(r.name)}</strong><span class="label">${esc(r.date || 'KC customer')}</span></figcaption><blockquote class="${t.length > 260 ? 'long' : ''}">“${esc(t)}”</blockquote></figure>`;
    })
    .join('');

const legal = async (key) => {
  if (!existsSync(`content/raw/${key}.html`)) return '<p>This page is being updated.</p>';
  const h = await readFile(`content/raw/${key}.html`, 'utf8');
  const m = h.match(/field-name-body[\s\S]*?<div class="field-item[^>]*>([\s\S]*?)<\/div>\s*<\/div>\s*<\/div>/);
  return (m?.[1] ?? '')
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, '')
    .replace(/\s(style|class|id|align)="[^"]*"/gi, '')
    .replace(/<(?!\/?(p|h[2-4]|ul|ol|li|strong|em|b|i|br|a)\b)[^>]+>/gi, '')
    .replace(/<a\b[^>]*href="([^"]*)"[^>]*>/gi, (_, u) => `<a href="${/^https?:|^mailto:/.test(u) ? u : 'index.html'}">`)
    .replace(/<p>\s*(&nbsp;)?\s*<\/p>/gi, '');
};

const kitchensList = imgs.kitchens ?? [];
const bathroomsList = (imgs.bathrooms ?? []).filter((i) => !/\/1-0\.webp$/.test(i.src));
const doorsList = ['trad3', '7', '1', 'trad1', '3', '6', 'trad2', 'trad4', '5', '2'].map(pick).filter((i) => i !== HERO);

/* ---------------- pages ---------------- */
const pages = {};

pages['index.html'] = {
  title: `${site.name} | Kitchen and bathroom design and fitting in Edinburgh`,
  description: `Family-run kitchen and bathroom design and installation in Bonnyrigg, serving Edinburgh, Midlothian and East Lothian since ${site.since}. Free design and estimates.`,
  home: true,
  tone: 'dark',
  body: `
<section class="hero" data-hero>
  <div class="hero-media" data-hero-img>${img(HERO, 'A calm bathroom with a sunken bath, oak floor and a lake view', { eager: true, sizes: '100vw' })}</div>
  <div class="hero-copy wrap">
    <div class="hero-mono-wrap" data-hero-part><div class="hero-mono" role="img" aria-label="KC"></div></div>
    <h1 class="hero-title">
      <span class="sr">Spaces made for living: KC Kitchens &amp; Bathrooms</span>
      <span class="hero-caps lines" data-hero-part aria-hidden="true"><span class="ln"><span>Spaces made for</span></span></span>
      <span class="hero-living script" data-hero-part aria-hidden="true">living</span>
    </h1>
    <div class="hero-under" data-hero-part>
      <p class="hero-sub">Kitchens and bathrooms, designed and fitted in Edinburgh and the Lothians since ${site.since}.</p>
      <div class="hero-btns"><a class="btn" href="enquiries.html">Book an enquiry ${arrow}</a><a class="arrow-link" href="kitchens.html">View our work ${arrow}</a></div>
    </div>
  </div>
  <a class="hero-scroll" href="#services" aria-label="Scroll down">${arrow}</a>
</section>

<section class="pad sheet-first" id="services" data-sheet>
  <div class="wrap">
    ${secHead('Our', 'Services', 'From your inspiration to our installation')}
    <div class="services">
      ${[
        ['01', 'Kitchen design &amp; installation', 'Bespoke kitchens planned around how you cook and live, with granite or stone worktops, fitted by our own trades from the old kitchen out to the last handle.', 'kitchens.html', pick('2'), 'A white gloss kitchen with a curved island'],
        ['02', 'Bathroom design &amp; installation', 'Bathrooms made for your space and budget, from easy-access showers with low trays to full suites, with our workmanship guaranteed for five years.', 'bathrooms.html', pick('fresco-grey-drift-main'), 'A grey bathroom with a corner shower'],
        ['03', 'Doors &amp; worktop replacements', 'If your units are sound, we give your kitchen a new face: made-to-measure doors and drawer fronts in over 50 styles, new worktops and appliances.', 'doors-and-worktops.html', pick('trad1'), 'An oak kitchen with a pendant light'],
      ]
        .map(
          ([n, t, p, href, im, alt]) => `<article class="svc">
        <div class="svc-copy" data-rise><h3 class="h3">${t}</h3><p>${p}</p><a class="arrow-link" href="${href}">Find out more ${arrow}</a></div>
        <div class="svc-media" data-rise><span class="num">${n}</span><div class="ph-box">${img(im, alt)}</div></div>
      </article>`,
        )
        .join('')}
    </div>
  </div>
</section>

<section class="pad" style="padding-top:0">
  <div class="wrap">
    ${secHead('About', 'Company', 'A family business, one project at a time')}
    <div class="about-grid">
      <div class="vert" aria-hidden="true">KC Kitchens</div>
      <div class="figs">
        <div class="fig" data-rise><div class="ph-box">${img(pick('trad4'), 'A cream kitchen with an island')}</div><div><b data-count="${years}">${years}</b><span class="label">Years in business</span><p>Designing and fitting kitchens and bathrooms in Bonnyrigg since September ${site.since}.</p></div></div>
        <div class="fig" data-rise><div class="ph-box">${img(pick('trad3'), 'A painted kitchen with a range cooker')}</div><div><b data-count="50" data-suffix="+">50+</b><span class="label">Door styles and colours</span><p>Made-to-measure doors and drawer fronts to give a sound kitchen a new look.</p></div></div>
        <div class="fig" data-rise><div class="ph-box">${img(pick('bat2'), 'A freestanding bath')}</div><div><b data-count="5">5</b><span class="label">Year bathroom guarantee</span><p>Our own joiners, plumbers, painters and floor layers do the work, guaranteed and insured.</p></div></div>
      </div>
    </div>
  </div>
</section>

<section class="pad" style="padding-top:0">
  <div class="wrap">
    ${secHead('Our', 'Portfolio', 'Kitchens and bathrooms across the Lothians')}
    ${[
      ['01', 'Kitchen design', 'Complete new kitchens, designed with you and fitted by our team, from shaker to handleless.', 'Edinburgh &amp; Lothians', 'Design &amp; fit', kitchensList],
      ['02', 'Bathroom design', 'Suites, showers and wet rooms made for the space, with a five-year workmanship guarantee.', 'Midlothian', '5 year guarantee', bathroomsList],
      ['03', 'Doors &amp; worktops', 'New doors, drawer fronts and worktops for kitchens that are sound underneath.', 'East Lothian', '50+ styles', doorsList],
    ]
      .map(
        ([n, t, p, area, extra, list]) => `<div class="work" data-rise><div><h3 class="h3">${t}</h3><p>${p}</p></div><div style="display:flex;gap:30px;align-items:end"><dl><div><dt>Area</dt><dd>${area}</dd></div><div><dt>Service</dt><dd>${extra}</dd></div></dl><span class="num">${n}</span></div></div>
    <div class="work-strip">${carousel(photoSlides(list, t.replace(/&amp;/g, '&')), t.replace(/&amp;/g, '&'))}</div>`,
      )
      .join('')}
  </div>
</section>

<section class="pad" style="padding-top:0">
  <div class="wrap">
    ${secHead('How it', 'Works', 'Four simple steps')}
    <div class="steps">
      <div class="step" data-rise><h3 class="h3">A free chat</h3><p>Tell us what you'd like to change. We'll visit, measure and listen.</p></div>
      <div class="step" data-rise><h3 class="h3">Design &amp; estimate</h3><p>We draw up your new room and give you a clear, no-obligation estimate.</p></div>
      <div class="step" data-rise><h3 class="h3">The showroom</h3><p>Pop into our Bonnyrigg showroom to meet Ricky, choose finishes and book your dates.</p></div>
      <div class="step" data-rise><h3 class="h3">Fitted by us</h3><p>Our own trades remove the old room and fit the new one, then tidy up behind them.</p></div>
    </div>
  </div>
</section>

${reviews.length ? `<section class="pad" style="padding-top:0">
  <div class="wrap">
    ${secHead('Kind', 'Words', 'From our customers')}
    <div>${quoteList(reviews.filter((r) => r.text.length < 330).slice(0, 3))}</div>
    <p style="margin-top:30px"><a class="arrow-link" href="testimonials.html">All reviews ${arrow}</a></p>
  </div>
</section>` : ''}

<section class="pad-s"><div class="wrap"><div class="badges"><p class="label">Recommended by</p>${['trustmark', 'which', 'fairtrade'].filter((b) => existsSync(`src/img/badges/${b}.png`)).map((b) => `<img src="img/badges/${b}.png" alt="${b === 'which' ? 'Which?' : b[0].toUpperCase() + b.slice(1)}" height="56" loading="lazy">`).join('')}</div></div></section>
${cta()}`,
};

pages['kitchens.html'] = {
  title: `Kitchen design and installation | ${site.name}`,
  description: 'Bespoke kitchens designed and fitted in Edinburgh and the Lothians, from door and worktop makeovers to complete new kitchens with granite or stone worktops.',
  body: `${pageHero({ eyebrow: 'Kitchen design &amp; installation', words: ['Kitchens,', 'start', 'to'], script: 'finish', lede: 'From a door and worktop refresh to a fully bespoke kitchen with granite or stone worktops, we design it with you, take out the old one and fit the new one with our own trades.', image: pick('2'), alt: 'A white kitchen with a curved island' })}
<section class="pad sheet-first" data-sheet>
  <div class="wrap two">
    <div>${lines(['From your', 'inspiration', 'to our', 'installation'], 'h2', 'cap', ' data-scrub')}</div>
    <div class="prose" data-rise>
      <p>Every kitchen starts with a conversation: how you cook, who's at home, and what isn't working now. We'll give you free advice and a no-obligation quote, then draw up a design that fits your room and your budget.</p>
      <p>Once you're happy, we look after the whole project. We take out your old kitchen and fit the new one, with experienced tradespeople whose work is guaranteed and insured. Prefer to do some of it yourself? We can plan it, or fit it only.</p>
      <p><a class="arrow-link" href="enquiries.html">Book a free design visit ${arrow}</a></p>
    </div>
  </div>
</section>
${gallery(kitchensList, 'Kitchen gallery', secHead('Our', 'Kitchens', 'A few of the kitchens we have fitted'))}
<section class="pad" style="padding-top:0"><div class="wrap two"><div><p class="label">Why choose us</p></div><div>${why}</div></div></section>
${cta(pick('trad4'))}`,
};

pages['bathrooms.html'] = {
  title: `Bathroom design and installation | ${site.name}`,
  description: 'Bathrooms designed and fitted in Edinburgh and the Lothians, with easy-access showers, full suites and workmanship guaranteed for five years.',
  body: `${pageHero({ eyebrow: 'Bathroom design &amp; installation', words: ['Bathrooms', 'to'], script: 'unwind in', lede: 'Made for your space and your budget, from low-level shower trays and easy-access cubicles to complete new suites. We look after the whole job, from taking out the old suite to fitting the new one.', image: pick('bat2'), alt: 'A freestanding bath beside tall windows' })}
<section class="pad sheet-first" data-sheet>
  <div class="wrap two">
    <div>${lines(['Five years', 'of peace', 'of mind'], 'h2', 'cap', ' data-scrub')}</div>
    <div class="prose" data-rise>
      <p>Tell us how you use your bathroom and what you'd like it to be. We'll give you free design advice and a no-obligation quote, with options for every budget.</p>
      <p>We manage the whole project, from removing your existing suite to the finishing touches, and our workmanship on bathrooms is guaranteed for five years and fully insured.</p>
      <p><a class="arrow-link" href="enquiries.html">Ask for a free quote ${arrow}</a></p>
    </div>
  </div>
</section>
${gallery(bathroomsList, 'Bathroom gallery', secHead('Our', 'Bathrooms', 'A few of the bathrooms we have fitted'))}
<section class="pad" style="padding-top:0"><div class="wrap two"><div><p class="label">Why choose us</p></div><div>${why}</div></div></section>
${cta(pick('fresco-grey-drift-main'))}`,
};

pages['doors-and-worktops.html'] = {
  title: `Kitchen door and worktop replacements | ${site.name}`,
  description: 'Give your kitchen a new look without replacing it: made-to-measure doors and drawer fronts in over 50 styles, new worktops and appliances. Free design and quote.',
  body: `${pageHero({ eyebrow: 'Doors &amp; worktop replacements', words: ['A', 'new', 'kitchen,'], script: 'without starting again', lede: 'If your wall and base units are in good shape, we can transform your kitchen with made-to-measure doors and drawer fronts, new worktops and new appliances, with far less upheaval.', image: pick('trad1'), alt: 'An oak kitchen with an island' })}
<section class="pad sheet-first" data-sheet>
  <div class="wrap two">
    <div>${lines(['Over 50', 'door styles', 'and colours'], 'h2', 'cap', ' data-scrub')}</div>
    <div class="prose" data-rise>
      <p>First we check your existing units. If they're sound, we measure up for new doors and drawer fronts, add any extra units you need, and fit new worktops.</p>
      <p>We can also supply and fit a new oven, hob, hood, sink and taps, so the whole room feels new. Design and quotes are free.</p>
      <p><a class="arrow-link" href="enquiries.html">Get a free quote ${arrow}</a></p>
    </div>
  </div>
</section>
${gallery(doorsList, 'Doors and worktops', secHead('New', 'Looks', 'Doors, drawer fronts and worktops'))}
<section class="pad" style="padding-top:0"><div class="wrap two"><div><p class="label">Why choose us</p></div><div>${why}</div></div></section>
${cta(pick('trad3'))}`,
};

pages['services.html'] = {
  title: `Our services | ${site.name}`,
  description: 'Free design and estimates for new kitchens and bathrooms, door and worktop replacements, and installation by our own trades.',
  body: `${pageHero({ eyebrow: 'Our services', words: ['Everything,', 'under', 'one'], script: 'roof', lede: 'Free design and estimates for new kitchens and bathrooms, and door and worktop replacements. Our products are sourced locally and our own joiners, plumbers, painters and floor layers do the work.', image: pick('5'), alt: 'A dark curved island in a bright kitchen' })}
<section class="pad sheet-first" data-sheet>
  <div class="wrap">
    ${secHead('What we', 'Do', 'Design and fitting, all in house')}
    <div class="steps">
      <div class="step" data-rise><h3 class="h3">Kitchens</h3><p>Bespoke kitchens for every budget, designed with you and fitted by our team.</p><p style="margin-top:16px"><a class="arrow-link" href="kitchens.html">Kitchens ${arrow}</a></p></div>
      <div class="step" data-rise><h3 class="h3">Bathrooms</h3><p>Showers, suites and full bathrooms, with a five-year workmanship guarantee.</p><p style="margin-top:16px"><a class="arrow-link" href="bathrooms.html">Bathrooms ${arrow}</a></p></div>
      <div class="step" data-rise><h3 class="h3">Doors &amp; worktops</h3><p>A new look for a sound kitchen, with over 50 door styles and new worktops.</p><p style="margin-top:16px"><a class="arrow-link" href="doors-and-worktops.html">Doors &amp; worktops ${arrow}</a></p></div>
      <div class="step" data-rise><h3 class="h3">Plan or fit only</h3><p>Made-to-measure work, and help with just the design or just the fitting.</p><p style="margin-top:16px"><a class="arrow-link" href="enquiries.html">Ask us ${arrow}</a></p></div>
    </div>
  </div>
</section>
<section class="pad" style="padding-top:0">
  <div class="wrap">
    ${secHead('How it', 'Works', 'A chat, a design, a date')}
    <div class="two"><div class="prose" data-rise><p>We start by finding out what you'd like to change, then give you an estimate. When you're ready, visit our Bonnyrigg showroom to meet Ricky, choose your finishes and book your installation.</p><p><a class="arrow-link" href="enquiries.html">Arrange a consultation ${arrow}</a></p></div>
    <div class="svc-media" data-rise><div class="ph-box">${img(pick('senator-bathroom-main'), 'A bathroom with a brick wall and teal tiles')}</div></div></div>
  </div>
</section>
${cta()}`,
};

pages['about.html'] = {
  title: `About us | ${site.name}`,
  description: `A local family business in Bonnyrigg, designing and fitting kitchens and bathrooms since ${site.since}.`,
  body: `${pageHero({ eyebrow: 'About us', words: ['A', 'family', 'business,'], script: `since ${site.since}`, lede: `KC Kitchens &amp; Bathrooms has designed and fitted kitchens and bathrooms in Bonnyrigg, Edinburgh, Midlothian and East Lothian since September ${site.since}.`, image: pick('trad4'), alt: 'A cream kitchen with an island' })}
<section class="pad sheet-first" data-sheet>
  <div class="wrap two">
    <div>${lines(['One project', 'at a time'], 'h2', 'cap', ' data-scrub')}</div>
    <div class="prose" data-rise>
      <p>We work on one project at a time, so your kitchen or bathroom has our full attention from the first visit to the final clean.</p>
      <p>We handle everything ourselves: the design, the estimate, taking out the old room and fitting the new one. Every job is project managed, guaranteed and insured, with free estimates and designs made to suit every budget.</p>
      <p>Call Ricky on <a href="tel:${site.phoneIntl}">${site.phone}</a> for a free, no-obligation quote.</p>
    </div>
  </div>
</section>
<section class="pad-s" style="padding-top:0"><div class="wrap"><div class="stats">
  <div class="stat" data-rise><b data-count="${years}">${years}</b><span class="label">Years in business</span></div>
  <div class="stat" data-rise><b data-count="3">3</b><span class="label">Counties covered</span></div>
  <div class="stat" data-rise><b data-count="5">5</b><span class="label">Year bathroom guarantee</span></div>
  <div class="stat" data-rise><b data-count="1">1</b><span class="label">Project at a time</span></div>
</div></div></section>
<section class="pad"><div class="wrap two"><div><p class="label">Why choose us</p></div><div>${why}</div></div></section>
${cta()}`,
};

pages['testimonials.html'] = {
  title: `Reviews | ${site.name}`,
  description: 'What our customers say about their new kitchens and bathrooms.',
  body: `${pageHero({ eyebrow: 'Reviews', words: ['In', 'their'], script: 'own words', lede: 'Kind words from homeowners across Edinburgh and the Lothians, as they sent them to us.', image: pick('trad2'), alt: 'A white shaker kitchen' })}
<section class="pad sheet-first" data-sheet><div class="wrap">${secHead('Kind', 'Words', 'From our customers')}<div>${quoteList(reviews)}</div></div></section>
${cta()}`,
};

pages['enquiries.html'] = {
  title: `Enquiries | ${site.name}`,
  description: 'Ask for a free, no-obligation quote. We reply within 24 hours to arrange your free estimate and design.',
  body: `${pageHero({ eyebrow: 'Enquiries', words: ['Let’s', 'talk', 'about', 'your'], script: 'room', lede: 'For a free, no-obligation quotation, call Ricky or send us a message. We’ll reply within 24 hours to arrange your free estimate and design.', image: HERO, alt: 'A calm bathroom with a lake view', buttons: false })}
<section class="pad sheet-first" data-sheet>
  <div class="wrap two">
    <div class="contact-list" data-rise>
      <div><p class="label">Call</p><a href="tel:${site.phoneIntl}">${site.phone}</a></div>
      <div><p class="label">Email</p><a href="mailto:${site.email}">${site.email}</a></div>
      <div><p class="label">Showroom</p><p class="lede" style="margin:0">${site.address.join('<br>')}</p></div>
    </div>
    <form class="form" data-endpoint="${esc(site.formEndpoint)}" novalidate data-rise>
      <div class="field"><label class="label" for="f-name">Name</label><input id="f-name" name="name" required autocomplete="name"></div>
      <div class="field"><label class="label" for="f-business">Business (if any)</label><input id="f-business" name="business" autocomplete="organization"></div>
      <div class="field"><label class="label" for="f-email">Email</label><input id="f-email" name="email" type="email" required autocomplete="email"></div>
      <div class="field"><label class="label" for="f-phone">Telephone</label><input id="f-phone" name="telephone" type="tel" required autocomplete="tel"></div>
      <div class="field"><label class="label" for="f-enq">Enquiry</label><select id="f-enq" name="enquiry" required><option value="">Select</option><option>General Enquiry</option><option>Kitchens</option><option>Bathrooms</option><option>Bedrooms</option><option>Arrange Consultation</option></select></div>
      <div class="field"><label class="label" for="f-hear">How did you hear about us?</label><select id="f-hear" name="heard" required><option value="">Select</option><option>Web / Search</option><option>Which? Magazine</option><option>Referral</option></select></div>
      <div class="field full"><label class="label" for="f-comments">Comments</label><textarea id="f-comments" name="comments" required></textarea></div>
      <div class="full"><button class="btn" type="submit">Send enquiry ${arrow}</button></div>
      <p class="done full">Thank you. We'll be in touch within 24 hours to arrange your free estimate and design.</p>
    </form>
  </div>
</section>`,
};

const legalPage = async (key, title, words, script, image) => ({
  title: `${title} | ${site.name}`,
  description: title,
  body: `${pageHero({ eyebrow: 'Legal', words, script, image, alt: '', buttons: false })}<section class="pad sheet-first" data-sheet><div class="wrap"><div class="prose">${await legal(key)}</div></div></section>`,
});
pages['terms.html'] = await legalPage('terms', 'Terms & Conditions', ['Terms', '&amp;'], 'conditions', pick('6'));
pages['privacy.html'] = await legalPage('privacy', 'Privacy Policy', ['Privacy'], 'policy', pick('3'));

/* ---------------- write ---------------- */
await rm('dist', { recursive: true, force: true });
await mkdir('dist', { recursive: true });
await cp('src', 'dist', { recursive: true });
for (const [file, p] of Object.entries(pages)) await writeFile(`dist/${file}`, layout({ file, ...p }));
console.log(`Built ${Object.keys(pages).length} pages into dist/`);
