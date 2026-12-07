import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';

const base = process.env.API_BASE_URL || 'http://127.0.0.1:8789';
const alice = process.env.TEST_USER_A || '1';
const bob = process.env.TEST_USER_B || '2';
const run = randomUUID();
const owned = [];
let checks = 0;
async function request(method, path, user, body, expected) {
  const response = await fetch(base + path, {
    method, headers: { ...(user ? { 'x-user-id': user } : {}), 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
  });
  assert.equal(response.status, expected, `${method} ${path}: expected ${expected}, got ${response.status}`);
  checks++;
  return response.status === 204 ? null : response.json();
}
try {
  await request('GET', '/api/items', undefined, undefined, 400);
  await request('GET', '/api/items', 'abc', undefined, 400);
  await request('GET', '/api/items', '2147483648', undefined, 400);
  await request('GET', '/api/items', '2147483647', undefined, 404);
  for (const body of [{ url: 'bad', title: 'Bad URL' }, { url: 'ftp://example.test/a', title: 'Wrong protocol' }, { url: 'https://example.test', title: ' ' }, { url: 'https://example.test', title: 'x', user_id: Number(bob) }, '{']) {
    await request('POST', '/api/items', alice, body, 400);
  }
  const payload = { url: `https://example.test/pig64/${run}`, title: 'Integration test article' };
  const first = (await request('POST', '/api/items', alice, payload, 201)).item;
  owned.push([alice, first.id]);
  assert.equal(first.user_id, Number(alice)); assert.equal(first.is_read, false);
  await request('POST', '/api/items', alice, payload, 409);
  const other = (await request('POST', '/api/items', bob, payload, 201)).item;
  owned.push([bob, other.id]);
  const second = (await request('POST', '/api/items', alice, { ...payload, url: payload.url + '/second' }, 201)).item;
  owned.push([alice, second.id]);
  const list = (await request('GET', '/api/items', alice, undefined, 200)).items;
  assert.ok(list.every(i => i.user_id === Number(alice)));
  assert.ok(list.findIndex(i => i.id === second.id) < list.findIndex(i => i.id === first.id));
  assert.ok(!list.some(i => i.id === other.id));
  await request('PATCH', `/api/items/${first.id}`, bob, { is_read: true }, 404);
  await request('DELETE', `/api/items/${first.id}`, bob, undefined, 404);
  await request('PATCH', `/api/items/${first.id}`, alice, { is_read: 'true' }, 400);
  await request('PATCH', `/api/items/${first.id}`, alice, {}, 400);
  await request('PATCH', '/api/items/nope', alice, { is_read: true }, 400);
  await request('DELETE', '/api/items/0', alice, undefined, 400);
  const read = (await request('PATCH', `/api/items/${first.id}`, alice, { is_read: true }, 200)).item;
  assert.equal(read.is_read, true);
  const unread = (await request('PATCH', `/api/items/${first.id}`, alice, { is_read: false }, 200)).item;
  assert.equal(unread.is_read, false);
  await request('DELETE', `/api/items/${first.id}`, alice, undefined, 204);
  await request('DELETE', `/api/items/${first.id}`, alice, undefined, 404);
  const remaining = (await request('GET', '/api/items', alice, undefined, 200)).items;
  assert.ok(!remaining.some(i => i.id === first.id));
  console.log(`PASS: ${checks} HTTP checks, ownership isolation, ordering and read/unread assertions.`);
} finally {
  for (const [user, id] of owned) {
    const response = await fetch(`${base}/api/items/${id}`, { method: 'DELETE', headers: { 'x-user-id': user } });
    assert.ok([204, 404].includes(response.status), 'Failed to clean this test run item');
  }
}
