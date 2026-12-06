import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'node:net';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { verifyEndpoints } from './check-endpoints.mjs';
import './check-scope.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const cli = fileURLToPath(new URL('../node_modules/wrangler/bin/wrangler.js', import.meta.url));
const children = [];
const ports = [];

async function freePort() {
  const server = createServer();
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const port = server.address().port;
  await new Promise(resolve => server.close(resolve));
  return port;
}

async function start(folder) {
  let port;
  do { port = await freePort(); } while (ports.includes(port));
  ports.push(port);
  const child = spawn(process.execPath, [cli, 'dev', '--config', `workers/${folder}/wrangler.jsonc`, '--ip', '127.0.0.1', '--port', String(port), '--inspector-port', '0', '--local'], {
    cwd: root, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, CI: 'true', WRANGLER_SEND_METRICS: 'false' },
  });
  children.push(child);
  let logs = '';
  child.stdout.on('data', chunk => { logs = (logs + chunk).slice(-12000); });
  child.stderr.on('data', chunk => { logs = (logs + chunk).slice(-12000); });
  let spawnError;
  child.on('error', error => { spawnError = error; });
  const base = `http://127.0.0.1:${port}`;
  for (let attempt = 0; attempt < 120; attempt++) {
    if (spawnError) throw spawnError;
    if (child.exitCode !== null) throw new Error(`${folder} stopped during startup.\n${logs}`);
    try {
      const response = await fetch(`${base}${folder === 'api' ? '/api/hello' : '/'}`, { signal: AbortSignal.timeout(500) });
      await response.arrayBuffer();
      if (response.ok) return base;
    } catch {}
    await delay(500);
  }
  throw new Error(`${folder} startup timed out.\n${logs}`);
}

async function stop(child) {
  if (!child.pid || child.exitCode !== null) return;
  if (process.platform === 'win32') {
    const killer = spawn('taskkill', ['/PID', String(child.pid), '/T', '/F'], { windowsHide: true, stdio: 'ignore' });
    await once(killer, 'exit');
  } else {
    const exited = once(child, 'exit');
    child.kill('SIGTERM');
    await Promise.race([exited, delay(3000)]);
    if (child.exitCode === null) child.kill('SIGKILL');
  }
}

try {
  const api = await start('api');
  const site = await start('site');
  await verifyEndpoints(api, site);
  console.log('All local integration checks passed against real Wrangler development servers.');
} finally {
  await Promise.all(children.map(stop));
}
