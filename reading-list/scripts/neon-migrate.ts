import { config } from 'dotenv';
import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import { migrate } from 'drizzle-orm/neon-http/migrator';
config({ path: '.env.local', quiet: true });
if (!process.env.DATABASE_URL_UNPOOLED) throw new Error('Neon direct connection is missing');
try {
  const sql = neon(process.env.DATABASE_URL_UNPOOLED);
  await migrate(drizzle(sql), { migrationsFolder: './drizzle' });
  const users = await sql`INSERT INTO users (email) VALUES ('alice@example.test'), ('bob@example.test') ON CONFLICT (email) DO UPDATE SET email=EXCLUDED.email RETURNING id, email`;
  console.log(JSON.stringify({ migrated: true, fictionalUsers: users }));
} catch { console.error('Neon migration failed; credentials were not printed.'); process.exitCode = 1; }
