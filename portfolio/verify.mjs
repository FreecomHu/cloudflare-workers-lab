import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const config = JSON.parse(await readFile(new URL('./wrangler.jsonc', import.meta.url), 'utf8'));
assert.equal(config.name, 'freecomhu-pig65-portfolio');
assert.equal(config.assets.directory, './public');
assert.equal(config.routes, undefined);
const base = process.env.PORTFOLIO_URL;
async function read(path) {
  if (!base) return readFile(new URL(`./public/${path}`, import.meta.url), 'utf8');
  const response = await fetch(new URL(path, base.endsWith('/') ? base : `${base}/`));
  assert.equal(response.status, 200, path);
  return response.text();
}
const html = await read('index.html');
assert.match(html, /<html lang="en">/);
assert.equal((html.match(/<article>/g) || []).length, 3);
for (const id of ['main', 'work', 'skills', 'contact']) assert.ok(html.includes(`id="${id}"`));
for (const match of html.matchAll(/href="#([^"]+)"/g)) assert.ok(html.includes(`id="${match[1]}"`));
for (const link of ['github.com/FreecomHu', 'linkedin.com/in/', 'mailto:freecomhyk@outlook.com']) assert.ok(html.includes(link));
const css = await read('styles.css');
assert.ok(css.includes('@media(max-width:600px)'));
for (const font of ['manrope-latin-400-normal.woff2', 'manrope-latin-600-normal.woff2']) {
  if (base) {
    const r = await fetch(new URL(`/fonts/${font}`, base));
    assert.equal(r.status, 200);
    assert.ok((await r.arrayBuffer()).byteLength > 1000);
  } else assert.ok((await readFile(new URL(`./public/fonts/${font}`, import.meta.url))).length > 1000);
}
if (base) {
  const missing = await fetch(new URL('/missing-page-check', base));
  assert.equal(missing.status, 404);
  assert.ok((await missing.text()).includes('Return to my portfolio'));
}
console.log(base ? 'Live portfolio, CSS, fonts and 404 verified.' : 'Portfolio content, assets and dedicated Worker scope verified.');
