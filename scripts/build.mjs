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
const img = (i, alt, { cls = '', eager = false, sizes = '(max-width: 860px) 100vw, 50vw' } = {}) =>
  `<img src="${i.src}"${i.srcset ? ` srcset="${i.srcset}" sizes="${sizes}"` : ''} width="${i.w}" height="${i.h}" alt="${esc(alt)}"${cls ? ` class="${cls}"` : ''} ${eager ? 'fetchpriority="high"' : 'loading="lazy" decoding="async"'}>`;
const arrow = `<svg width="18" height="10" viewBox="0 0 18 10" aria-hidden="true"><path d="M0 5h16M12 1l4 4-4 4" fill="none" stroke="currentColor"/></svg>`;
const lines = (arr, tag = 'h1', cls = 'h1', extra = '') => `<${tag} class="${cls} lines"${extra}>${arr.map((l) => `<span class="ln"><span>${l}</span></span>`).join('')}</${tag}>`;

const NAV = [
  ['index.html', 'Home'],
  ['kitchens.html', 'Kitchens'],
  ['bathrooms.html', 'Bathrooms'],
  ['doors-and-worktops.html', 'Doors & Worktops'],
  ['services.html', 'Services'],
  ['about.html', 'About'],
  ['testimonials.html', 'Testimonials'],
  ['enquiries.html', 'Enquiries'],
];

function layout({ file, title, description, body, home = false }) {
  const nav = NAV.filter(([f]) => f !== 'index.html')
    .map(([f, l]) => `<a href="${f}"${f === file ? ' aria-current="page"' : ''}>${l}</a>`)
    .join('');
  const drawer = NAV.map(([f, l]) => `<a class="big" href="${f}"${f === file ? ' aria-current="page"' : ''}>${l}</a>`).join('');
  return `<!doctype html>
<html lang="en-GB" class="${home ? 'home' : 'inner'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="theme-color" content="#f4efe8">
<link rel="icon" href="img/kc-mark.png">
<link rel="preload" as="font" type="font/woff2" href="fonts/instrument-serif-latin-400-normal.woff2" crossorigin>
<link rel="stylesheet" href="css/site.css">
${home ? `<link rel="preload" as="image" href="img/hero-1600.webp" imagesrcset="${HERO.srcset}" imagesizes="100vw">` : ''}
<script>
  // Loading screen on the first visit to the home page; the same panel closes and opens between pages.
  (function () { var h = document.documentElement, s = sessionStorage;
    var first = ${home ? 'true' : 'false'} && !s.getItem('kc-seen'); var nav = s.getItem('kc-nav');
    if (!first && !nav) h.classList.add('ld-done'); else if (!first) h.classList.add('no-loader');
    s.removeItem('kc-nav'); })();
</script>
</head>
<body>
<div id="loader" aria-hidden="true">
  <div class="ld-sheet"></div>
  <div class="ld-box"><div class="ld-mark"></div><div class="ld-name">Kitchens &amp; Bathrooms</div><div class="ld-count" aria-hidden="true"></div><div class="ld-bar"><i></i></div></div>
</div>
<header class="head" id="head">
  <div class="wrap">
    <a class="brand" href="index.html" aria-label="${esc(site.name)}, home"><i class="mark"></i><span class="wordmark">Kitchens &amp; Bathrooms</span></a>
    <nav class="nav" aria-label="Main">${nav}</nav>
    <a class="head-call" href="tel:${site.phoneIntl}">${site.phone}</a>
    <button class="menu-btn" aria-label="Menu" aria-expanded="false"><i></i><i></i></button>
  </div>
</header>
<div class="drawer" aria-hidden="true">${drawer}<div class="foot"><a class="label" href="tel:${site.phoneIntl}">${site.phone}</a><a class="label" href="mailto:${site.email}">${site.email}</a></div></div>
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
        <p class="lede" style="margin-top:20px;font-size:15px">A family-run kitchen and bathroom company in Bonnyrigg, designing and fitting across ${esc(site.areas)} since ${site.since}.</p></div>
      <div><h4 class="label">Visit</h4><ul>${site.address.map((a) => `<li>${esc(a)}</li>`).join('')}</ul></div>
      <div><h4 class="label">Talk to Ricky</h4><ul><li><a href="tel:${site.phoneIntl}">${site.phone}</a></li><li><a href="mailto:${site.email}">${site.email}</a></li><li><a href="${site.facebook}" rel="noopener" target="_blank">Facebook</a></li><li><a href="${site.twitter}" rel="noopener" target="_blank">Twitter</a></li></ul></div>
      <div><h4 class="label">Explore</h4><ul>${NAV.slice(1).map(([f, l]) => `<li><a href="${f}">${l}</a></li>`).join('')}</ul></div>
    </div>
    <div class="foot-big" aria-hidden="true">KC Kitchens</div>
    <div class="foot-base label"><span>© ${new Date().getFullYear()} ${esc(site.name)}</span><span><a href="terms.html">Terms &amp; Conditions</a> · <a href="privacy.html">Privacy Policy</a></span><span>Kitchens &amp; bathrooms, made for living</span></div>
  </div>
</footer>`;
}

const cta = (title = ['Let’s start', '<em>your</em> project.']) => `
<section class="cta" data-section>
  <div class="cta-media" data-parallax="0.12">${img(pick('trad2'), 'A painted kitchen with a dark worktop island', { sizes: '100vw' })}</div>
  <div class="wrap">
    <div>
      <p class="label">Free design and estimate</p>
      ${lines(title, 'h2', 'display', ' data-scrub')}
    </div>
    <div>
      <p class="label">Call Ricky</p>
      <a class="phone" href="tel:${site.phoneIntl}">${site.phone}</a>
      <a class="btn light" href="enquiries.html">Send an enquiry ${arrow}</a>
    </div>
  </div>
</section>`;

const pageHero = ({ label, title, intro, image, alt }) => `
<section class="page-hero intro">
  <div class="wrap">
    <div><p class="label fade">${label}</p>${lines(title)}</div>
    <p class="lede fade">${intro}</p>
  </div>
</section>
${image ? `<div class="wrap"><div class="page-media reveal-img" data-reveal><div data-parallax="0.1" style="height:100%">${img(image, alt, { sizes: '100vw', eager: true })}</div></div></div>` : ''}`;

const navBtns = `<button class="car-btn prev" aria-label="Previous">${arrow}</button><button class="car-btn next" aria-label="Next">${arrow}</button>`;
const carousel = (slides, label) => `<div class="carousel" role="region" aria-label="${esc(label)}">
  <div class="car-track bleed-right" tabindex="0">${slides}</div>
  <div class="car-foot"><span class="car-count">01 / 01</span><span class="car-progress"><i></i></span>${navBtns}</div>
</div>`;
const photoSlides = (list, label, cls = '') => list.map((i, k) => `<figure class="slide zoomable ${cls}">${'<div class="ph">' + img(i, `${label} ${k + 1}`) + '</div>'}</figure>`).join('');

const gallery = (list, label) =>
  list.length
    ? `<section class="pad" data-section><div class="wrap"><div class="row-head"><p class="label">${label}</p><p class="label">Swipe or use the arrows · tap to enlarge</p></div>${carousel(photoSlides(list, label), label)}</div></section>`
    : '';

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

/* ---------------- pages ---------------- */
const pages = {};

pages['index.html'] = {
  title: `${site.name} | Kitchen and bathroom design and fitting in Edinburgh`,
  description: `Family-run kitchen and bathroom design and installation in Bonnyrigg, serving Edinburgh, Midlothian and East Lothian since ${site.since}. Free design and estimates.`,
  home: true,
  body: `
<section class="hero intro" id="top">
  <div class="hero-media" data-parallax="0.18">${img(HERO, 'A calm bathroom with a sunken bath, oak floor and a lake view', { eager: true, sizes: '100vw' })}</div>
  <div class="hero-copy wrap">
    ${lines(['Spaces', 'made for', '<em>living.</em>'], 'h1', 'display')}
    <div class="hero-card fade"><p class="sub">Kitchens and bathrooms, designed and fitted in Edinburgh and the Lothians since ${site.since}.</p><a class="arrow-link" href="kitchens.html">View our work ${arrow}</a></div>
  </div>
  <div class="hero-foot fade"><div class="wrap"><span class="scroll-cue label"><i></i>Scroll</span></div></div>
</section>

<section class="pad" data-section>
  <div class="wrap">
    <div class="row-head"><p class="label">Featured work</p><a class="arrow-link" href="kitchens.html">All projects ${arrow}</a></div>
    <div data-rise>${carousel(`<a class="slide card" href="kitchens.html"><div class="ph">${img(pick('trad2'), 'A white shaker kitchen with a dark island and bar stools')}</div><div class="meta"><div><h3 class="h3">Shaker Kitchen</h3><p class="label">Kitchen design &amp; installation</p></div>${arrow}</div></a><a class="slide card" href="bathrooms.html"><div class="ph">${img(pick('bat2'), 'A freestanding bath in a panelled bathroom')}</div><div class="meta"><div><h3 class="h3">Freestanding Bath</h3><p class="label">Bathroom design</p></div>${arrow}</div></a><a class="slide card" href="doors-and-worktops.html"><div class="ph">${img(pick('5'), 'A curved dark island with an oak floor')}</div><div class="meta"><div><h3 class="h3">Island Kitchen</h3><p class="label">Doors &amp; worktops</p></div>${arrow}</div></a><a class="slide card" href="bathrooms.html"><div class="ph">${img(pick('fresco-grey-drift-main'), 'A grey bathroom with a corner shower')}</div><div class="meta"><div><h3 class="h3">Family Bathroom</h3><p class="label">Bathroom design</p></div>${arrow}</div></a><a class="slide card" href="kitchens.html"><div class="ph">${img(pick('trad4'), 'A cream kitchen with an island and pendant lights')}</div><div class="meta"><div><h3 class="h3">Classic Cream Kitchen</h3><p class="label">Kitchen design &amp; installation</p></div>${arrow}</div></a><a class="slide card" href="bathrooms.html"><div class="ph">${img(pick('cypress-main'), 'A bathroom with a patterned feature wall')}</div><div class="meta"><div><h3 class="h3">Patterned Bathroom</h3><p class="label">Bathroom design</p></div>${arrow}</div></a>`, 'Featured work')}</div>
    </div>
  </div>
</section>

<section class="pad" data-section style="padding-top:0">
  <div class="wrap">
    <div class="row-head"><div>${lines(['Our', 'Services'], 'h2', 'h2 split-title', ' data-scrub')}</div><p class="label" style="max-width:22ch;text-align:right">From your inspiration to our installation</p></div>
    <div class="services">
      ${[
        ['01', 'Kitchen design &amp; installation', 'Bespoke kitchens planned around how you cook and live, with solid granite or stone worktops, then fitted by our own trades from the old kitchen out to the last handle.', 'kitchens.html', pick('2'), 'A white gloss kitchen with a curved island'],
        ['02', 'Bathroom design &amp; installation', 'Bathrooms made to your space and budget, from easy-access showers with low trays to full suites, with the workmanship guaranteed for five years.', 'bathrooms.html', pick('fresco-grey-drift-main'), 'A grey bathroom with a corner shower'],
        ['03', 'Doors &amp; worktop replacements', 'If your units are sound, we give your kitchen a new face: made-to-measure doors and drawer fronts in over 50 styles, new worktops and appliances.', 'doors-and-worktops.html', pick('trad1'), 'An oak kitchen with a pendant light'],
      ]
        .map(
          ([n, t, p, href, im, alt]) => `<article class="svc">
        <div class="svc-copy" data-rise><span class="num">${n}</span><h3 class="h3">${t}</h3><p>${p}</p><a class="arrow-link" href="${href}">Find out more ${arrow}</a></div>
        <div class="svc-media reveal-img" data-reveal>${img(im, alt)}</div>
      </article>`,
        )
        .join('')}
    </div>
  </div>
</section>

<section class="band" data-section>
  <div class="band-copy">
    <p class="label">About KC</p>
    ${lines(['Family run.', 'Fitted by us.', `<em>Since ${site.since}.</em>`], 'h2', 'h2', ' data-scrub')}
    <p class="lede" data-rise>We take on one project at a time and see it through from the first conversation to the final clean. Our own joiners, plumbers, painters and floor layers do the work, and every job is guaranteed and insured.</p>
    <div data-rise><a class="arrow-link" href="about.html">Our story ${arrow}</a></div>
  </div>
  <div class="band-media reveal-img" data-reveal><div data-parallax="0.12" style="position:absolute;inset:0">${img(pick('trad4'), 'A cream kitchen with an island and pendant lights', { sizes: '60vw' })}</div></div>
</section>

<section class="pad-s" data-section>
  <div class="wrap">
    <div class="stats">
      <div class="stat" data-rise><b data-count="${years}">${years}</b><span class="label">Years in business</span></div>
      <div class="stat" data-rise><b data-count="50" data-suffix="+">50+</b><span class="label">Door styles and colours</span></div>
      <div class="stat" data-rise><b data-count="5">5</b><span class="label">Year bathroom guarantee</span></div>
      <div class="stat" data-rise><b data-count="1">1</b><span class="label">Project at a time</span></div>
    </div>
  </div>
</section>

<section class="pad" data-section>
  <div class="wrap">
    <div class="row-head"><div>${lines(['How it', '<em>works</em>'], 'h2', 'h2 split-title', ' data-scrub')}</div></div>
    <div class="steps">
      <div class="step" data-rise><h3 class="h3">A free chat</h3><p>Tell us what you'd like to change. We'll visit, measure and listen.</p></div>
      <div class="step" data-rise><h3 class="h3">Design &amp; estimate</h3><p>We draw up your new room and give you a clear, no-obligation estimate.</p></div>
      <div class="step" data-rise><h3 class="h3">The showroom</h3><p>Pop into our Bonnyrigg showroom to meet Ricky, choose finishes and book your dates.</p></div>
      <div class="step" data-rise><h3 class="h3">Fitted by us</h3><p>Our own trades remove the old room and fit the new one, then tidy up behind them.</p></div>
    </div>
  </div>
</section>

${reviews.length ? `<section class="pad" data-section style="padding-top:0">
  <div class="wrap">
    <div class="row-head"><div>${lines(['Kind', '<em>words</em>'], 'h2', 'h2 split-title', ' data-scrub')}</div><a class="arrow-link" href="testimonials.html">All testimonials ${arrow}</a></div>
    <div class="quotes">${quoteList(reviews.filter((r) => r.text.length < 330).slice(0, 3))}</div>
  </div>
</section>
<div class="marquee" aria-hidden="true"><div class="marquee-track">${[...reviews, ...reviews].map((r) => `<span>${esc(r.name)}</span>`).join('')}</div></div>` : ''}

<section class="pad-s"><div class="wrap"><div class="badges"><p class="label">Recommended by</p>${['trustmark', 'which', 'fairtrade'].filter((b) => existsSync(`src/img/badges/${b}.png`)).map((b) => `<img src="img/badges/${b}.png" alt="${b === 'which' ? 'Which?' : b[0].toUpperCase() + b.slice(1)}" height="56" loading="lazy">`).join('')}</div></div></section>
${cta()}`,
};

pages['kitchens.html'] = {
  title: `Kitchen design and installation | ${site.name}`,
  description: 'Bespoke kitchens designed and fitted in Edinburgh and the Lothians, from door and worktop makeovers to complete new kitchens with granite or stone worktops.',
  body: `${pageHero({ label: 'Kitchens', title: ['Kitchens,', '<em>start</em> to finish.'], intro: 'From a door and worktop refresh to a fully bespoke kitchen with granite or stone work surfaces, we design it with you, remove the old one and fit the new one with our own trades.', image: pick('2'), alt: 'A white kitchen with a curved island and an extractor' })}
<section class="pad" data-section>
  <div class="wrap two">
    <div>${lines(['From your', 'inspiration', 'to our', '<em>installation.</em>'], 'h2', 'h2', ' data-scrub')}</div>
    <div class="prose" data-rise>
      <p>Every kitchen starts with a conversation: how you cook, who's at home, and what isn't working now. We'll give you free advice and a no-obligation quote, then draw up a design that fits your room and your budget.</p>
      <p>Once you're happy, we take care of the whole project. We take out your old kitchen and fit the new one, with experienced tradespeople whose work is guaranteed and insured. Prefer to do some of it yourself? We can plan it, or fit it only.</p>
      <p><a class="arrow-link" href="enquiries.html">Book a free design visit ${arrow}</a></p>
    </div>
  </div>
</section>
${gallery(imgs.kitchens ?? [], 'Kitchen gallery')}
<section class="pad" data-section style="padding-top:0"><div class="wrap two"><div><p class="label">Why choose us</p></div><div>${why}</div></div></section>
${cta()}`,
};

pages['bathrooms.html'] = {
  title: `Bathroom design and installation | ${site.name}`,
  description: 'Bathrooms designed and fitted in Edinburgh and the Lothians, with easy-access showers, full suites and workmanship guaranteed for five years.',
  body: `${pageHero({ label: 'Bathrooms', title: ['Bathrooms', 'to <em>unwind</em> in.'], intro: 'Made to your space and your budget, from low-level shower trays and easy-access cubicles to complete new suites. We look after the whole job, from taking out the old suite to fitting the new one.', image: pick('bat2'), alt: 'A freestanding bath beside tall windows' })}
<section class="pad" data-section>
  <div class="wrap two">
    <div>${lines(['Five years', 'of <em>peace</em>', 'of mind.'], 'h2', 'h2', ' data-scrub')}</div>
    <div class="prose" data-rise>
      <p>Tell us how you use your bathroom and what you'd like it to be. We'll give you free design advice and a no-obligation quote, with options for every budget.</p>
      <p>We manage the whole project, from removing your existing suite to the finishing touches, and our workmanship on bathrooms is guaranteed for five years and fully insured.</p>
      <p><a class="arrow-link" href="enquiries.html">Ask for a free quote ${arrow}</a></p>
    </div>
  </div>
</section>
${gallery((imgs.bathrooms ?? []).filter((i) => !/\/1-0\.webp$/.test(i.src)), 'Bathroom gallery')}
<section class="pad" data-section style="padding-top:0"><div class="wrap two"><div><p class="label">Why choose us</p></div><div>${why}</div></div></section>
${cta()}`,
};

pages['doors-and-worktops.html'] = {
  title: `Kitchen door and worktop replacements | ${site.name}`,
  description: 'Give your kitchen a new look without replacing it: made-to-measure doors and drawer fronts in over 50 styles, new worktops and appliances. Free design and quote.',
  body: `${pageHero({ label: 'Doors &amp; Worktops', title: ['A new kitchen,', '<em>without</em> starting', 'again.'], intro: 'If your wall and base units are in good shape, we can transform your kitchen with made-to-measure doors and drawer fronts, new worktops and new appliances, for a fraction of the upheaval.', image: pick('trad1'), alt: 'An oak kitchen with an island and wine cooler' })}
<section class="pad" data-section>
  <div class="wrap two">
    <div>${lines(['Over <em>50</em>', 'door styles', 'and colours.'], 'h2', 'h2', ' data-scrub')}</div>
    <div class="prose" data-rise>
      <p>First we check your existing units. If they're sound, we measure up for new doors and drawer fronts, add any extra units you need, and fit new worktops.</p>
      <p>We can also supply and fit a new oven, hob, hood, sink and taps, so the whole room feels new. Design and quotes are free.</p>
      <p><a class="arrow-link" href="enquiries.html">Get a free quote ${arrow}</a></p>
    </div>
  </div>
</section>
<section class="pad-s" data-section style="padding-top:0"><div class="wrap"><div class="row-head"><p class="label">New doors and worktops</p></div>${carousel(photoSlides(['trad3', '7', '1', 'trad1', '3', '6'].map(pick), 'Kitchen doors and worktops'), 'Doors and worktops')}</div></section>
<section class="pad" data-section><div class="wrap two"><div><p class="label">Why choose us</p></div><div>${why}</div></div></section>
${cta()}`,
};

pages['services.html'] = {
  title: `Our services | ${site.name}`,
  description: 'Free design and estimates for new kitchens and bathrooms, door and worktop replacements, and installation by our own trades.',
  body: `${pageHero({ label: 'Services', title: ['Everything,', 'under <em>one</em> roof.'], intro: 'Free design and estimates for new kitchens and bathrooms, and door and worktop replacements. Our products are sourced locally and our own joiners, plumbers, painters and floor layers do the work.', image: pick('5'), alt: 'A dark curved island in a bright kitchen' })}
<section class="pad" data-section>
  <div class="wrap">
    <div class="steps" style="margin-top:0">
      <div class="step" data-rise><h3 class="h3">Kitchen design &amp; installation</h3><p>Bespoke kitchens for every budget, designed with you and fitted by our team.</p><p style="margin-top:16px"><a class="arrow-link" href="kitchens.html">Kitchens ${arrow}</a></p></div>
      <div class="step" data-rise><h3 class="h3">Bathroom design &amp; installation</h3><p>Showers, suites and full bathrooms, with a five-year workmanship guarantee.</p><p style="margin-top:16px"><a class="arrow-link" href="bathrooms.html">Bathrooms ${arrow}</a></p></div>
      <div class="step" data-rise><h3 class="h3">Doors &amp; worktops</h3><p>A new look for a sound kitchen, with over 50 door styles and new worktops.</p><p style="margin-top:16px"><a class="arrow-link" href="doors-and-worktops.html">Doors &amp; worktops ${arrow}</a></p></div>
      <div class="step" data-rise><h3 class="h3">Planning or fitting only</h3><p>Made-to-measure work, and help with just the design or just the fitting.</p><p style="margin-top:16px"><a class="arrow-link" href="enquiries.html">Ask us ${arrow}</a></p></div>
    </div>
  </div>
</section>
<section class="band" data-section>
  <div class="band-copy">
    <p class="label">How it works</p>
    ${lines(['A chat,', 'a design,', '<em>a date.</em>'], 'h2', 'h2', ' data-scrub')}
    <p class="lede" data-rise>We start by finding out what you'd like to change, then give you an estimate. When you're ready, visit our Bonnyrigg showroom to meet Ricky, choose your finishes and book your installation.</p>
    <div data-rise><a class="arrow-link" href="enquiries.html">Arrange a consultation ${arrow}</a></div>
  </div>
  <div class="band-media reveal-img" data-reveal><div data-parallax="0.12" style="position:absolute;inset:0">${img(pick('senator-bathroom-main'), 'A bathroom with a brick wall and teal tiles', { sizes: '60vw' })}</div></div>
</section>
${cta()}`,
};

pages['about.html'] = {
  title: `About us | ${site.name}`,
  description: `A local family business in Bonnyrigg, designing and fitting kitchens and bathrooms since ${site.since}.`,
  body: `${pageHero({ label: 'About us', title: ['A family', 'business,', `<em>since ${site.since}.</em>`], intro: `KC Kitchens &amp; Bathrooms has been designing and fitting kitchens and bathrooms in Bonnyrigg, Edinburgh, Midlothian and East Lothian since September ${site.since}.`, image: pick('trad4'), alt: 'A cream kitchen with an island' })}
<section class="pad" data-section>
  <div class="wrap two">
    <div>${lines(['One project', 'at a <em>time.</em>'], 'h2', 'h2', ' data-scrub')}</div>
    <div class="prose" data-rise>
      <p>We work on one project at a time, so your kitchen or bathroom has our full attention from the first visit to the final clean.</p>
      <p>We handle everything ourselves: the design, the estimate, taking out the old room and fitting the new one. Every job is fully project managed, guaranteed and insured, with free estimates and designs made to suit every budget.</p>
      <p>Call Ricky on <a href="tel:${site.phoneIntl}">${site.phone}</a> for a free, no-obligation quote.</p>
    </div>
  </div>
</section>
<section class="pad-s" data-section style="padding-top:0"><div class="wrap"><div class="stats">
  <div class="stat" data-rise><b data-count="${years}">${years}</b><span class="label">Years in business</span></div>
  <div class="stat" data-rise><b data-count="3">3</b><span class="label">Counties covered</span></div>
  <div class="stat" data-rise><b data-count="5">5</b><span class="label">Year bathroom guarantee</span></div>
  <div class="stat" data-rise><b data-count="1">1</b><span class="label">Project at a time</span></div>
</div></div></section>
<section class="pad" data-section><div class="wrap two"><div><p class="label">Why choose us</p></div><div>${why}</div></div></section>
${cta()}`,
};

pages['testimonials.html'] = {
  title: `Testimonials | ${site.name}`,
  description: 'What our customers say about their new kitchens and bathrooms.',
  body: `${pageHero({ label: 'Testimonials', title: ['In their', '<em>own</em> words.'], intro: 'Kind words from homeowners across Edinburgh and the Lothians, as they sent them to us.' })}
<section class="pad" data-section style="padding-top:0"><div class="wrap"><div class="quotes">${quoteList(reviews)}</div></div></section>
${cta()}`,
};

pages['enquiries.html'] = {
  title: `Enquiries | ${site.name}`,
  description: 'Ask for a free, no-obligation quote. We reply within 24 hours to arrange your free estimate and design.',
  body: `${pageHero({ label: 'Enquiries', title: ['Let’s talk', 'about your', '<em>room.</em>'], intro: 'For a free, no-obligation quotation, call Ricky or send us a message. We’ll reply within 24 hours to arrange your free estimate and design.' })}
<section class="pad" data-section style="padding-top:0">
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

pages['terms.html'] = {
  title: `Terms & Conditions | ${site.name}`,
  description: 'Terms and conditions.',
  body: `${pageHero({ label: 'Legal', title: ['Terms &amp;', 'Conditions'], intro: 'The terms we work to.' })}<section class="pad" style="padding-top:0"><div class="wrap"><div class="prose">${await legal('terms')}</div></div></section>`,
};
pages['privacy.html'] = {
  title: `Privacy Policy | ${site.name}`,
  description: 'Privacy policy.',
  body: `${pageHero({ label: 'Legal', title: ['Privacy', 'Policy'], intro: 'How we look after your information.' })}<section class="pad" style="padding-top:0"><div class="wrap"><div class="prose">${await legal('privacy')}</div></div></section>`,
};

/* ---------------- write ---------------- */
await rm('dist', { recursive: true, force: true });
await mkdir('dist', { recursive: true });
await cp('src', 'dist', { recursive: true });
for (const [file, p] of Object.entries(pages)) await writeFile(`dist/${file}`, layout({ file, ...p }));
console.log(`Built ${Object.keys(pages).length} pages into dist/`);
