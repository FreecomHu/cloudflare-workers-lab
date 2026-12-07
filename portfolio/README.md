# Yikang Hu — Portfolio

An English portfolio designed in Figma first and implemented with semantic HTML and CSS. No client-side JavaScript, database access, trackers or private project data.

- [Live portfolio](https://freecomhu-pig65-portfolio.freecomhyk.workers.dev/)
- [Figma desktop](https://www.figma.com/design/evaAgUkYapoc6yZEZidT4F?node-id=2-46)
- [Figma mobile](https://www.figma.com/design/evaAgUkYapoc6yZEZidT4F?node-id=2-115)

## Run locally

From the repository root, with Node 24:

```sh
npm ci
node portfolio/verify.mjs
npx wrangler dev --config portfolio/wrangler.jsonc --ip 127.0.0.1 --port 8765
```

Open http://127.0.0.1:8765. Check 1440px and 390px widths, keyboard navigation, all project links, and the custom 404 page. The 320px and tablet layouts also adapt without horizontal overflow.

## Deploy

Every push to main runs `.github/workflows/portfolio.yml`: validate content and Worker scope, run a Wrangler dry build, deploy with `cloudflare/wrangler-action@v4`, then check the live page, CSS, fonts and 404 response. Repository Actions secrets are `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`. Never put their values in source code.

Optional manual deployment: `npx wrangler deploy --config portfolio/wrangler.jsonc` after authenticating to your personal Cloudflare account. This configuration deploys only `freecomhu-pig65-portfolio`, with no custom routes, bindings or shared team resources.

## Design and review

Manrope 400/600 is served locally with its OFL license. Shared Figma components cover project cards, links, buttons and skill tags. Desktop uses three project columns; mobile stacks cards. Colors and spacing follow the Figma variables. Review corrected unnecessary fixed heights on buttons and skill tags; all text uses Manrope and both frames have no horizontal child overflow. The implementation adds visible keyboard focus, a skip link, reduced-motion support and a narrower 320px breakpoint.

The projects are personal learning exercises, not claims of commercial experience. Figma viewing may require an authorized Figma account; sharing permissions must be checked separately.
