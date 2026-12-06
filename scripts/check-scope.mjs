import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

for (const [folder, name] of [['api', 'freecomhu-pig61-api'], ['site', 'freecomhu-pig61-site']]) {
  const config = JSON.parse(await readFile(new URL(`../workers/${folder}/wrangler.jsonc`, import.meta.url), 'utf8'));
  assert.equal(config.name, name, 'Only the two dedicated learning Workers may be deployed.');
  assert.equal(config.workers_dev, true);
  for (const key of ['route', 'routes', 'env', 'account_id', 'kv_namespaces', 'd1_databases', 'r2_buckets', 'services', 'durable_objects', 'queues']) {
    assert.equal(config[key], undefined, `Unexpected shared-resource configuration: ${key}`);
  }
}
console.log('Scope verified: only freecomhu-pig61-api and freecomhu-pig61-site; no custom routes or shared service bindings.');
