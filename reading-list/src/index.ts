import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { z } from 'zod';
import { Client } from 'pg';
import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { and, desc, eq } from 'drizzle-orm';
import { readingItems, users } from './db/schema';

type Env = { Bindings: { HYPERDRIVE: Hyperdrive }; Variables: { userId: number; db: NodePgDatabase } };
const app = new Hono<Env>();
const idSchema = z.string().regex(/^[1-9]\d*$/, 'Must be a positive integer').transform(Number).pipe(z.number().int().max(2147483647));
const addSchema = z.object({
  url: z.string().trim().max(2048).url().refine(v => /^https?:\/\//i.test(v), 'Only HTTP and HTTPS URLs are accepted'),
  title: z.string().trim().min(1).max(200),
}).strict();
const patchSchema = z.object({ is_read: z.boolean() }).strict();
const errors = (error: z.ZodError) => ({ error: 'invalid_input', details: error.issues.map(i => ({ field: i.path.join('.'), message: i.message })) });

app.get('/', c => c.json({ project: 'PIG-64', service: 'Reading list API', authentication: 'Learning demo: x-user-id is not real authentication. Use fictional data only.' }));
app.use('/api/*', bodyLimit({ maxSize: 16384, onError: c => c.json({ error: 'body_too_large' }, 413) }));
app.use('/api/*', async (c, next) => {
  const parsed = idSchema.safeParse(c.req.header('x-user-id'));
  if (!parsed.success) return c.json({ error: 'invalid_user_id', message: 'Provide a positive integer x-user-id header.' }, 400);
  const client = new Client({ connectionString: c.env.HYPERDRIVE.connectionString, connectionTimeoutMillis: 10000 });
  try {
    await client.connect();
    const db = drizzle(client);
    const found = await db.select({ id: users.id }).from(users).where(eq(users.id, parsed.data)).limit(1);
    if (!found.length) return c.json({ error: 'user_not_found' }, 404);
    c.set('userId', parsed.data);
    c.set('db', db);
    await next();
  } finally { await client.end(); }
});
app.get('/api/items', async c => c.json({ items: await c.get('db').select().from(readingItems)
  .where(eq(readingItems.user_id, c.get('userId'))).orderBy(desc(readingItems.created_at), desc(readingItems.id)) }));
app.post('/api/items', async c => {
  const body = await c.req.json().catch(() => undefined);
  const parsed = addSchema.safeParse(body);
  if (!parsed.success) return c.json(errors(parsed.error), 400);
  const rows = await c.get('db').insert(readingItems).values({ ...parsed.data, user_id: c.get('userId') })
    .onConflictDoNothing({ target: [readingItems.user_id, readingItems.url] }).returning();
  if (!rows.length) return c.json({ error: 'duplicate_url', message: 'This URL is already in your reading list.' }, 409);
  return c.json({ item: rows[0] }, 201);
});
app.patch('/api/items/:id', async c => {
  const id = idSchema.safeParse(c.req.param('id'));
  if (!id.success) return c.json({ error: 'invalid_item_id' }, 400);
  const parsed = patchSchema.safeParse(await c.req.json().catch(() => undefined));
  if (!parsed.success) return c.json(errors(parsed.error), 400);
  const rows = await c.get('db').update(readingItems).set(parsed.data)
    .where(and(eq(readingItems.id, id.data), eq(readingItems.user_id, c.get('userId')))).returning();
  return rows.length ? c.json({ item: rows[0] }) : c.json({ error: 'item_not_found' }, 404);
});
app.delete('/api/items/:id', async c => {
  const id = idSchema.safeParse(c.req.param('id'));
  if (!id.success) return c.json({ error: 'invalid_item_id' }, 400);
  const rows = await c.get('db').delete(readingItems)
    .where(and(eq(readingItems.id, id.data), eq(readingItems.user_id, c.get('userId')))).returning({ id: readingItems.id });
  return rows.length ? c.body(null, 204) : c.json({ error: 'item_not_found' }, 404);
});
app.notFound(c => c.json({ error: 'not_found' }, 404));
app.onError((_error, c) => c.json({ error: 'internal_error', message: 'The request could not be completed.' }, 500));
export default app;
