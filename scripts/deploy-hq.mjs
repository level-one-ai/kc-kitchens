// Sends the built site (dist/) to Level One HQ, where it shows at the company's link
// (hq.levelone.digital/site/<slug>) and in HQ's Websites section. Needs SITES_DEPLOY_KEY.
import { readdir, readFile } from 'node:fs/promises';
import { join, relative } from 'node:path';

const HQ = process.env.HQ_URL || 'https://hq.levelone.digital';
const KEY = process.env.SITES_DEPLOY_KEY;
const site = JSON.parse(await readFile('content/site.json', 'utf8'));
if (!KEY) {
  console.log('No SITES_DEPLOY_KEY secret yet: built, not sent to HQ.');
  process.exit(0);
}

async function walk(dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...(await walk(p)));
    else out.push(p);
  }
  return out;
}
const files = (await walk('dist')).map((p) => relative('dist', p).split('\\').join('/'));
const TYPES = { html: 'text/html; charset=utf-8', css: 'text/css', js: 'text/javascript', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', json: 'application/json', woff2: 'font/woff2', ico: 'image/x-icon' };

const call = async (body) => {
  const r = await fetch(`${HQ}/api/sites/deploy`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-sites-key': KEY }, body: JSON.stringify({ leadId: site.leadId, ...body }) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`HQ said ${r.status}: ${d.error ?? ''}`);
  return d;
};

// Upload links are asked for 20 files at a time (HQ runs on Cloudflare's free plan: 50 calls per request).
const paths = [];
for (let i = 0; i < files.length; i += 20) {
  const part = files.slice(i, i + 20);
  const up = await call({ op: 'start', files: part });
  for (const [j, f] of up.files.entries()) {
    const ext = f.name.split('.').pop().toLowerCase();
    const r = await fetch(f.signedUrl, { method: 'PUT', headers: { 'content-type': TYPES[ext] ?? 'application/octet-stream', 'x-upsert': 'true' }, body: await readFile(join('dist', part[j])) });
    if (!r.ok) throw new Error(`Upload of ${part[j]} failed (${r.status})`);
    paths.push(f.path);
  }
  console.log(`Uploaded ${paths.length} of ${files.length}`);
}
const done = await call({ op: 'finish', paths, repo: process.env.GITHUB_REPOSITORY, commit: (process.env.GITHUB_SHA ?? '').slice(0, 7) });
console.log(`Live in HQ: ${done.url} (${files.length} files)`);
