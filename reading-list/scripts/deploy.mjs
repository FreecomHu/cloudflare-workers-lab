import { readFile, writeFile, unlink } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
const id = process.env.HYPERDRIVE_ID;
if (!id || !/^[a-f0-9]{32}$/i.test(id) || /^0+$/.test(id)) throw new Error('Set HYPERDRIVE_ID to the dedicated PIG-64 Hyperdrive configuration ID.');
const cfg = JSON.parse(await readFile('wrangler.json', 'utf8'));
if (cfg.name !== 'freecomhu-pig64-reading-list') throw new Error('Unexpected Worker target');
cfg.hyperdrive[0].id = id;
await writeFile('wrangler.deploy.json', JSON.stringify(cfg, null, 2));
try { const result = spawnSync(process.execPath, ['node_modules/wrangler/bin/wrangler.js', 'deploy', '--config', 'wrangler.deploy.json'], { stdio: 'inherit' }); process.exitCode = result.status ?? 1; }
finally { await unlink('wrangler.deploy.json'); }
