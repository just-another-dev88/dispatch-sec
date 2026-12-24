# Dispatch Security and Automation

> *Safety is our priority, with privacy as a core.*

Marketing and architecture-showcase website for **Dispatch Security and Automation**, hosted on **Cloudflare Workers Static Assets** at `https://dispatch-security.rain-dev.net`.

## Project Structure

- `wrangler.jsonc` — Cloudflare Workers Static Assets configuration (`./public`, `404-page` handling, and custom domain `dispatch-security.rain-dev.net`).
- `package.json` — Local scripts (`dev`, `deploy`, `check`) using `wrangler`.
- `.github/workflows/deploy.yml` — GitHub Actions CI/CD pipeline (`validate` on PRs/pushes + `deploy` on pushes to `main` or manual dispatch using `cloudflare/wrangler-action@v4`).
- `public/` — Static site served by Cloudflare Workers:
  - `public/index.html` — Semantic HTML5 markup, SEO/Open Graph metadata, inline SVG favicon, and interactive failover topology schematic.
  - `public/styles.css` — Zero-dependency vanilla CSS design system.
  - `public/script.js` — Progressive-enhancement JavaScript for adaptive navigation, Architecture Lab simulators, FAQ controls, live brief builder, and accessible form validation.
  - `public/404.html` — Styled custom 404 page using root-relative `/styles.css`.
  - `public/_headers` — Security headers (strict CSP, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`) and immutable caching for `/assets/*`.
  - `public/assets/` — Optimized architectural WebP photography (`hero-residence.webp`, `smart-interior.webp`, `networking-rack.webp`).

## Local Development

Install dependencies and run locally with Wrangler:

```bash
npm install
npm run dev
```

To verify the asset bundle without deploying:

```bash
npm run check
```

## CI/CD Deployment (Cloudflare Workers)

Pushes to `main` (and manual **workflow_dispatch** runs) execute `.github/workflows/deploy.yml`:

1. **`validate`** — Runs `npm ci`, checks required static files and `node --check public/script.js`, and runs `npx wrangler deploy --dry-run`.
2. **`deploy`** — Verifies Cloudflare secrets are present and deploys with `cloudflare/wrangler-action@v4` (`wrangler deploy`), provisioning the `dispatch-security.rain-dev.net` custom domain DNS record and TLS certificate automatically.

### Required GitHub Actions Secrets

Configure these under **Settings → Secrets and variables → Actions**:

- `CLOUDFLARE_API_TOKEN` — Scoped Cloudflare API token with:
  - Account → **Workers Scripts: Edit**
  - Zone (`rain-dev.net`) → **Zone: Read**, **Workers Routes: Edit**, **DNS: Edit**
- `CLOUDFLARE_ACCOUNT_ID` — Your Cloudflare Account ID (visible in the Workers & Pages sidebar).

> **Note:** Ensure there is no conflicting manual CNAME/A DNS record for `dispatch-security.rain-dev.net` before the first deploy so Cloudflare can bind the Worker Custom Domain automatically.

## Customization Notes

- Replace the placeholder contact address `hello@dispatchsecurity.example` (and consultation hours) in `public/index.html`.
- The consultation form in `public/script.js` runs locally in the browser and prepares a copyable brief without transmitting data externally; connect the `submit` handler to your backend or form endpoint before going live.
