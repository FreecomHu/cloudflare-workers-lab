import { config } from 'dotenv';
import { Client } from 'pg';
config({ path: '.dev.vars', quiet: true });
if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required');
const client = new Client({ connectionString: process.env.DATABASE_URL });
try {
  await client.connect();
  const result = await client.query("INSERT INTO users (email) VALUES ('alice@example.test'), ('bob@example.test') ON CONFLICT (email) DO UPDATE SET email = EXCLUDED.email RETURNING id, email");
  console.log('Fictional learning users:', result.rows);
} catch { console.error('Seed failed. Apply migrations first.'); process.exitCode = 1; }
finally { await client.end(); }
