# Cloudflare Workers Lab

Yikang Hu's personal learning project for PIG-61: a JSON API, a static website, and automatic deployments through GitHub Actions.

## Scope

This project deploys only **freecomhu-pig61-api** and **freecomhu-pig61-site** to a personal Cloudflare account using `workers.dev` URLs. It does not modify Piggyway repositories, shared Workers, custom-domain routes, databases, or storage. `npm run check:scope` checks the configuration before deployment.

## Requirements

- Node.js 24 and npm
- A Cloudflare account
- A GitHub repository owned by FreecomHu

Install the locked dependencies:

```sh
npm ci
```

## Develop locally

Run these commands in two separate terminals from the repository root:

```sh
npm run dev:api
```

The JSON endpoint is `http://localhost:8787/api/hello`.

```sh
npm run dev:site
```

The website is `http://localhost:8788`.

The API reads the non-secret `GREETING` and `LEARNER` values from `vars` in its Wrangler configuration. GET returns:

```json
{
  "message": "Hello from Cloudflare Workers",
  "learner": "Yikang Hu",
  "project": "PIG-61"
}
```

HEAD returns the same status and headers without a body. Other methods receive 405, and unknown API routes receive 404. The static site has its own 404 page.

## Verify

```sh
npm test
```

This starts both real Wrangler development servers on available loopback ports, checks the JSON response and configuration, HEAD/POST/404 handling, the static HTML and CSS, and the custom 404 page. It then stops only the processes it created.

## Deploy from your machine

```sh
npx wrangler login
npx wrangler whoami
npm run check:scope
npm run deploy:api
npm run deploy:site
```

Before deploying, verify that Wrangler is using your personal learning account. If more than one account is available, explicitly select it with `CLOUDFLARE_ACCOUNT_ID`. Record the two `workers.dev` URLs printed by Wrangler.

## Deploy automatically

In this repository's **Settings → Secrets and variables → Actions**, add:

| Repository secret | Value |
| --- | --- |
| `CLOUDFLARE_API_TOKEN` | A token based on **Edit Cloudflare Workers**, limited to the personal learning account |
| `CLOUDFLARE_ACCOUNT_ID` | The same account's ID |

Keep the token only in GitHub repository secrets and your password manager. Never commit it or paste it into chat, issues, screenshots, or logs. Do not grant the token access to other team accounts.

The workflow in `.github/workflows/deploy.yml` runs integration tests for pull requests and pushes to `main` or the initial `codex/pig61-workers-lab` preparation branch. Only a push to `main` deploys. It uses `cloudflare/wrangler-action@v4` for each of the two dedicated Workers and then checks both live URLs. Deployments are serialized so two pushes cannot overwrite each other mid-deployment.

To prove automatic deployment, make a visible text change, commit it, push to `main`, and check that both workflow jobs are green and the website shows the change.

To run the same live checks yourself, set `API_BASE_URL` and `SITE_BASE_URL` to the deployed base URLs, then run:

```sh
npm run check:live
```

## Configuration and secrets

- **vars:** Non-sensitive plain-text configuration in `wrangler.jsonc`, available as `env.NAME` inside a Worker. This lab demonstrates it through `GREETING` and `LEARNER`.
- **Bindings:** Named connections or values made available through `env`. This lab needs no shared database or storage bindings. The static site uses `assets.directory` and does not need a Worker script or an `ASSETS` binding.
- **Worker secrets:** Encrypted runtime values. If a future exercise needs one, run `npx wrangler secret put DEMO_SECRET --config workers/api/wrangler.jsonc` and enter its value interactively. This lab does not require a runtime secret.
- **Local secrets:** Put local development values in an untracked `.dev.vars` next to the relevant Wrangler config. The ignore rules exclude `.dev.vars*` and `.env*` throughout this repository.
- **Deployment token:** Used by GitHub Actions to authorize deployment. It is different from a secret consumed by application code.

## Workers Static Assets and Pages

Workers Static Assets uploads HTML, CSS, images, and other files as part of a Worker deployment. Cloudflare serves these files, and the same platform can also run API or server-side code. This lab uses a separate assets-only Worker to make the distinction easy to see.

Pages is a separate website deployment workflow and supports dynamic behavior through Pages Functions. For this new project, Workers provides a direct path to combining static assets, APIs, and additional Worker features. Pages can still be appropriate when maintaining an existing Pages project and its established deployment workflow. This exercise builds both deliverables on Workers.

## Completion evidence

After deployment, record the API URL, static site URL, and successful GitHub Actions run in `docs/verification.md`. Submit those two URLs and this repository link with a short explanation of Workers Static Assets versus Pages as a comment on PIG-61. Preserve the issue's existing status and assignee.

## References

- [Workers CLI getting started](https://developers.cloudflare.com/workers/get-started/guide/)
- [Workers Static Assets](https://developers.cloudflare.com/workers/static-assets/)
- [Migrate from Pages to Workers](https://developers.cloudflare.com/workers/static-assets/migration-guides/migrate-from-pages/)
- [GitHub Actions deployments](https://developers.cloudflare.com/workers/ci-cd/external-cicd/github-actions/)
- [Official Wrangler action](https://github.com/cloudflare/wrangler-action)
