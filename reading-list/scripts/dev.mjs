import { config } from 'dotenv';
import { spawn } from 'node:child_process';
config({ path: '.dev.vars', quiet: true });
if (!process.env.DATABASE_URL) throw new Error('Copy .dev.vars.example to .dev.vars and configure local Postgres.');
const child = spawn(process.execPath, ['node_modules/wrangler/bin/wrangler.js', 'dev', '--ip', '127.0.0.1', '--port', '8789'], {
  stdio: 'inherit', env: { ...process.env, WRANGLER_SEND_METRICS: 'false', CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_HYPERDRIVE: process.env.DATABASE_URL },
});
child.on('exit', code => process.exit(code ?? 1));
