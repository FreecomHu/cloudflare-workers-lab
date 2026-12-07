import { config } from 'dotenv';
import { Client } from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
config({ path: '.dev.vars', quiet: true });
if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required');
const client = new Client({ connectionString: process.env.DATABASE_URL });
try { await client.connect(); await migrate(drizzle(client), { migrationsFolder: './drizzle' }); console.log('Migrations applied.'); }
catch { console.error('Migration failed. Check the database connection and migration state.'); process.exitCode = 1; }
finally { await client.end(); }
