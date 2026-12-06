import assert from 'node:assert/strict';

const request = (url, options = {}) => fetch(url, { ...options, signal: AbortSignal.timeout(15000) });

export async function verifyEndpoints(apiBase, siteBase) {
  const hello = new URL('/api/hello', apiBase);
  const response = await request(hello);
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type'), /application\/json/);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.deepEqual(await response.json(), {
    message: 'Hello from Cloudflare Workers', learner: 'Yikang Hu', project: 'PIG-61',
  });
  const head = await request(hello, { method: 'HEAD' });
  assert.equal(head.status, 200);
  assert.equal(await head.text(), '');
  const method = await request(hello, { method: 'POST', body: 'not accepted' });
  assert.equal(method.status, 405);
  assert.equal(method.headers.get('allow'), 'GET, HEAD');
  assert.deepEqual(await method.json(), { error: 'Method not allowed' });
  const missing = await request(new URL('/missing', apiBase));
  assert.equal(missing.status, 404);
  assert.deepEqual(await missing.json(), { error: 'Not found' });
  console.log('PASS API: JSON response, configured values, HEAD, rejected POST, and 404.');

  const site = await request(new URL('/', siteBase));
  assert.equal(site.status, 200);
  assert.match(site.headers.get('content-type'), /text\/html/);
  const html = await site.text();
  assert.match(html, /Yikang Hu/);
  assert.match(html, /PIG-61/);
  assert.match(html, /href="\/styles.css"/);
  const css = await request(new URL('/styles.css', siteBase));
  assert.equal(css.status, 200);
  assert.match(css.headers.get('content-type'), /text\/css/);
  assert.match(await css.text(), /@media/);
  const missingPage = await request(new URL('/this-page-does-not-exist', siteBase));
  assert.equal(missingPage.status, 404);
  assert.match(await missingPage.text(), /Page not found/);
  console.log('PASS static site: HTML content, CSS, responsive rules, and custom 404.');
}
