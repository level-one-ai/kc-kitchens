// Copies KC Kitchens' photos and testimonials from their current website (kc-kitchens.com) into this
// repository, so the new site shows their real work and their real customers' words.
// Runs in the GitHub Action (it needs the open internet). Writes:
//   src/img/site/<name>.webp      every photo, resized to 1800px wide
//   content/images.json           which photos are on which of their pages
//   content/testimonials.json     their testimonials, as written on their site
//   content/raw/<page>.html       the pages as fetched (for checking)
import { mkdir, writeFile } from 'node:fs/promises';
import sharp from 'sharp';

const BASE = 'https://www.kc-kitchens.com';
const PAGES = {
  home: '/kitchen-and-bathroom-installations-edinburgh-and-lothians',
  kitchens: '/kitchen/our-kitchen-design-installations',
  doors: '/kitchen/doors-worktop-replacements',
  bathrooms: '/bathroom-design-and-installation',
  services: '/services',
  about: '/about-us',
  testimonials: '/testimonials',
  enquiries: '/enquiries',
  terms: '/terms-conditions',
  privacy: '/privacy-policy',
};
const SKIP = /logo\.png|fairtrade|trustmark|which\(|which%28|\/icons?\//i;
const BADGES = { fairtrade: '/sites/default/files/images/fairtrade(1).png', trustmark: '/sites/default/files/images/trustmark(1).png', which: '/sites/default/files/images/which(1).png' };

await mkdir('src/img/site', { recursive: true });
await mkdir('content/raw', { recursive: true });

// curl rather than fetch: the old site's server trips up Node's fetch (https, then plain http).
import { execFileSync } from 'node:child_process';
const get = async (url) => {
  for (const u of [url, url.replace(/^https:/, 'http:')]) {
    for (let i = 0; i < 3; i++) {
      try {
        const buf = execFileSync('curl', ['-sSL', '--fail', '--max-time', '40', '-A', 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/120 Safari/537.36', u], { maxBuffer: 64 * 1024 * 1024 });
        return { ok: true, text: async () => buf.toString('utf8'), arrayBuffer: async () => buf };
      } catch (e) {
        console.log(`retry ${u}: ${String(e.stderr ?? e.message).trim().slice(0, 160)}`);
        await new Promise((res) => setTimeout(res, 1500 * (i + 1)));
      }
    }
  }
  throw new Error(`Could not fetch ${url}`);
};

const abs = (u) => new URL(u.replace(/&amp;/g, '&'), BASE).href;
// The full-size file behind a Drupal image style (…/styles/<style>/public/<path>?itok=…).
const original = (u) => u.replace(/\/styles\/[^/]+\/public\//, '/').replace(/\?.*$/, '');
const nameOf = (u) => decodeURIComponent(u.split('/').pop()).replace(/\.[a-z]+$/i, '').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase();

const images = {};
const saved = new Map();

async function save(url) {
  if (saved.has(url)) return saved.get(url);
  const r = await get(url).catch(() => null);
  if (!r) return null;
  const buf = Buffer.from(await r.arrayBuffer());
  const meta = await sharp(buf).metadata().catch(() => null);
  if (!meta || (meta.width ?? 0) < 300) return null; // icons and tiny thumbnails
  const name = nameOf(url);
  const out = `src/img/site/${name}.webp`;
  await sharp(buf).rotate().resize({ width: 1800, withoutEnlargement: true }).webp({ quality: 80 }).toFile(out);
  const info = { src: `img/site/${name}.webp`, w: Math.min(meta.width, 1800), h: Math.round(Math.min(meta.width, 1800) * meta.height / meta.width), from: url };
  saved.set(url, info);
  return info;
}

for (const [key, path] of Object.entries(PAGES)) {
  const html = await (await get(BASE + path)).text();
  await writeFile(`content/raw/${key}.html`, html);
  console.log(`${key}: ${html.length} bytes: ${html.replace(/\s+/g, ' ').slice(0, 300)}`);
  const urls = new Set();
  for (const m of html.matchAll(/(?:src|href)="([^"]+\.(?:jpe?g|png|webp)(?:\?[^"]*)?)"/gi)) {
    const u = original(abs(m[1]));
    if (u.includes('/sites/default/files/') && !SKIP.test(u)) urls.add(u);
  }
  images[key] = [];
  for (const u of urls) {
    const info = await save(u);
    if (info) images[key].push(info);
  }
  console.log(`${key}: ${images[key].length} photos`);
}

// The trust badges (kept small, as PNG).
await mkdir('src/img/badges', { recursive: true });
for (const [k, p] of Object.entries(BADGES)) {
  const r = await get(BASE + p).catch(() => null);
  if (r) await sharp(Buffer.from(await r.arrayBuffer())).resize({ height: 160, withoutEnlargement: true }).png().toFile(`src/img/badges/${k}.png`).catch((e) => console.log(`badge ${k}: ${e.message.slice(0, 80)}`));
}

await writeFile('content/images.json', JSON.stringify(images, null, 2));

// Testimonials: each one is a block of text followed by the customer's name (and sometimes a date).
const raw = (await import('node:fs')).readFileSync('content/raw/testimonials.html', 'utf8');
const main = raw.match(/<div[^>]+class="[^"]*(?:field-name-body|field--name-body|node__content|region-content)[^"]*"[^>]*>([\s\S]*?)<\/(?:article|section)>/i)?.[1] ?? raw;
const text = (h) => h.replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&#39;|&rsquo;|&lsquo;/g, "'").replace(/&quot;|&ldquo;|&rdquo;/g, '"').replace(/&pound;/g, '£').replace(/[ \t]+/g, ' ').trim();
const paras = [...main.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)].map((m) => text(m[1])).filter(Boolean);
const NAME = /^(?:-\s*)?((?:Mr|Mrs|Ms|Miss|Dr|The|W\.|[A-Z][a-z]+)[^.!?]{0,60}?)(?:[,\s]+((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\.?\s*\d{4}))?$/;
const testimonials = [];
let buf = [];
for (const p of paras) {
  const lines = p.split('\n').map((l) => l.trim()).filter(Boolean);
  const last = lines[lines.length - 1] ?? '';
  const sig = last.length < 70 && NAME.exec(last);
  if (sig && (buf.length || lines.length > 1)) {
    const body = [...buf, ...lines.slice(0, -1)].join('\n').trim();
    if (body.length > 40) testimonials.push({ text: body.replace(/^["']|["']$/g, ''), name: sig[1].replace(/[,\s]+$/, ''), date: sig[2] ?? '' });
    buf = [];
  } else buf.push(...lines);
}
await writeFile('content/testimonials.json', JSON.stringify(testimonials, null, 2));
console.log(`testimonials: ${testimonials.length}`);
