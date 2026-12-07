# Reading List API — PIG-64

An isolated learning project by Yikang Hu: Hono + Zod + Drizzle + PostgreSQL on Cloudflare Workers, with Hyperdrive in deployment.

## Scope and identity

This exercise uses `x-user-id` as requested by PIG-64. It is **not authentication**: anyone can impersonate a demo user by changing the header. Use fictional data only. It is not a production user-data service. It never fetches saved article URLs.

The Worker name is `freecomhu-pig64-reading-list`. No Piggyway team services are modified. Missing or malformed user IDs return 400; unknown users return 404. Item updates and deletes filter by both item ID and user ID and return 404 for another user's item.

## Local development (Node 24 and Docker)

1. From the repository root, enter `reading-list`, then run `npm ci`.
2. Copy `.dev.vars.example` to `.dev.vars`. Choose a local password and set both `POSTGRES_PASSWORD` and `DATABASE_URL` consistently (URL-encode special password characters).
3. Run `docker compose --env-file .dev.vars up -d --wait`.
4. Run `npm run db:migrate` and `npm run db:seed`. The seed reports the two fictional user IDs; on an empty database they are 1 and 2.
5. Run `npm run dev`. This starts `wrangler dev` on `http://127.0.0.1:8789`, with the local Hyperdrive override read from `.dev.vars`.
6. In another terminal, run `npm test` and `npm run typecheck`.

`docker compose stop` stops the local container and retains its data. Do not remove the volume unless intentionally discarding this practice database.

On the original Windows machine Docker is not yet installed. A separate `pig64_reading` database in an existing local PostgreSQL 15 instance was used for interim verification. That is not claimed as local Docker verification. The CI workflow separately tests against Docker Postgres on its runner.

## Endpoints and examples

Examples use Bash curl syntax; on Windows use `curl.exe` and adapt quoting to your shell. Replace item ID 1 with the ID returned by POST.

```bash
# List your own items, newest first (created_at DESC, id DESC)
curl http://127.0.0.1:8789/api/items -H 'x-user-id: 1'

# Add an item: 201; repeat the same URL for the same user: 409
curl -X POST http://127.0.0.1:8789/api/items \
  -H 'x-user-id: 1' -H 'Content-Type: application/json' \
  -d '{"url":"https://example.com/article","title":"My article"}'

# Mark as read: 200 (send false to mark unread)
curl -X PATCH http://127.0.0.1:8789/api/items/1 \
  -H 'x-user-id: 1' -H 'Content-Type: application/json' \
  -d '{"is_read":true}'

# Remove an item: 204; missing or another user item: 404
curl -X DELETE http://127.0.0.1:8789/api/items/1 -H 'x-user-id: 1'

# Invalid URL: 400 with a field-level validation message
curl -X POST http://127.0.0.1:8789/api/items \
  -H 'x-user-id: 1' -H 'Content-Type: application/json' \
  -d '{"url":"invalid","title":"Example"}'
```

URLs must use HTTP(S), with at most 2048 characters. Titles are trimmed, nonempty and at most 200 characters. PATCH accepts only a boolean `is_read`. Unknown body fields are rejected. Malformed JSON returns 400. Bodies over 16 KiB return 413. Unexpected errors return a generic 500 without database credentials or SQL details.

## Schema and migrations

`src/db/schema.ts` defines `users` and `reading_items`, a foreign key, a unique `(user_id, url)` constraint, and a user/date index. Duplicate inserts use `ON CONFLICT DO NOTHING` on that specific unique constraint, allowing the API to return 409 safely, including under races.

Generate migrations with `npm run db:generate`; review and commit the SQL and Drizzle metadata under `drizzle/`. `npm run db:migrate` applies migrations to the database selected in `.dev.vars` or process environment. It builds both tables from an empty database and can be run again safely. `npm run db:seed` adds fictional users idempotently.

## Neon and Hyperdrive

Neon CLI links this app to the user's personal project. `neon init` stores connections in ignored `.env.local`; `DATABASE_URL_UNPOOLED` is the direct connection intended for Hyperdrive and migrations. Do not commit env files or paste their contents into chat.

`npx tsx scripts/neon-migrate.ts` applies committed migrations and seeds the fictional users through Neon's HTTPS driver. This is useful when local outbound PostgreSQL TCP connections are unavailable. Worker requests still use Drizzle's `node-postgres` adapter through Hyperdrive, not the HTTPS driver.

The dedicated Hyperdrive configuration points at the direct Neon endpoint, with SQL caching disabled so writes are immediately reflected in subsequent list calls. Its public configuration ID is set in the GitHub workflow; database credentials are stored only in Hyperdrive. The committed all-zero ID in `wrangler.json` is a local-only placeholder; `npm run deploy` refuses to deploy without a real `HYPERDRIVE_ID` environment variable.

## GitHub Actions

The workflow verifies types, rebuilds an empty Docker Postgres database using migrations, and runs 25 HTTP checks against real `wrangler dev`. Only a successful push to `main` deploys.

Configure these in this personal repository:
- Actions secrets: `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.
- The workflow sets the non-secret `HYPERDRIVE_ID` for this project's dedicated configuration.

The deployment token needs permissions for deploying this Worker and using its Hyperdrive binding. Database credentials stay in Hyperdrive; GitHub Actions does not need a Neon password. Apply future cloud schema migrations before deploying code that depends on them.

## Verification status

- Passed locally: all 25 HTTP checks plus ownership isolation, newest-first ordering and read/unread assertions; TypeScript check.
- Fresh local PostgreSQL database: migration and fictional-user seed passed.
- Personal Neon database: HTTPS connectivity, migration and seed passed.
- Dedicated Hyperdrive created and its Neon connection validated: `0c309cb9b3024299bce4a2a70bb872d7`; SQL caching is disabled.
- Deployed API: https://freecomhu-pig64-reading-list.freecomhyk.workers.dev — all 25 HTTP checks passed against the live Worker and Neon via Hyperdrive.
- Pending: successful GitHub Actions Docker verification and automatic deployment. Docker remains unavailable on the original Windows workstation.
- Dependency audit currently reports four moderate findings in Drizzle Kit's development-only esbuild dependency chain; no force downgrade was applied. These are not used by the deployed Worker. Do not expose Drizzle Kit's development server.

## References

- [Cloudflare: Drizzle with Hyperdrive](https://developers.cloudflare.com/hyperdrive/examples/connect-to-postgres/postgres-drivers-and-libraries/drizzle-orm/)
- [Hyperdrive local development](https://developers.cloudflare.com/hyperdrive/configuration/local-development/)
- [Drizzle migration generation](https://orm.drizzle.team/docs/drizzle-kit-generate)
- [Neon setup instructions](https://neon.com/get-started/prompt.md)
