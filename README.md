# Dispatch Security and Automation

> *Safety is our priority, with privacy at the core.*

Marketing and service showcase website for **Dispatch Security and Automation**, tailored in clear, jargon-free language for **homeowners, businesses, and enterprise properties**. Currently deployed as a live demo on **GitHub Pages** at `https://just-another-dev88.github.io/dispatch-sec/`, with Cloudflare Workers Static Assets configuration retained for future manual deployment to `https://dispatch-security.rain-dev.net`.

## Key Sections

- **Services**: Plain-language overview of all five offerings — CCTV Installation, Smart Home & Building Automation, Remote Configuration & Support, Power & Internet Redundancy, and Traffic Privacy & Private Networking.
- **How It Works**:
  - **Outage Protection**: Interactive walkthrough of *Normal Day*, *Internet Goes Out*, *Power Outage*, and *Cloud Service Outage*.
  - **Traffic Privacy**: Everyday explanation of how camera footage, personal/business devices, smart appliances, guests, and remote support stay safely separated.
- **Our Privacy Promise & How We Work**: Clear ownership guarantees and a four-step project walkthrough.
- **FAQ & Consultation Summary Builder**: Plain-English Q&A accordion and interactive setup recommender that generates a copyable summary for home, business, or enterprise consultations.

## Project Structure

- `.github/workflows/deploy.yml` — GitHub Actions CI/CD pipeline (`validate` on PRs/pushes + `deploy` to **GitHub Pages** on pushes to `main` or manual dispatch).
- `public/` — Static site published to GitHub Pages and Cloudflare Workers:
  - `public/index.html` — Semantic HTML5 markup, SEO/Open Graph metadata, inline SVG favicon, and interactive outage diagram.
  - `public/styles.css` — Zero-dependency vanilla CSS design system.
  - `public/script.js` — Progressive-enhancement JavaScript for adaptive navigation, interactive Outage Protection & Traffic Privacy explorers, FAQ controls, live recommendation builder, and accessible form validation.
  - `public/404.html` — Branded custom 404 page using relative paths (`styles.css`, `./`).
  - `public/_headers` — Security headers and immutable caching rules for Cloudflare Workers Static Assets.
  - `public/assets/` — Optimized architectural WebP photography (`hero-residence.webp`, `smart-interior.webp`, `networking-rack.webp`).
- `wrangler.jsonc` — Cloudflare Workers Static Assets configuration (`./public`, `404-page` handling, and custom domain `dispatch-security.rain-dev.net`).
- `package.json` — Local scripts (`dev`, `deploy`, `check`) using `wrangler`.

## Active Demo CI/CD (GitHub Pages)

Pushes to `main` (and manual **workflow_dispatch** runs) execute `.github/workflows/deploy.yml`:

1. **`validate`** — Verifies all required static files exist and runs `node --check public/script.js`.
2. **`deploy`** — Uploads `./public` and deploys it to GitHub Pages via `actions/deploy-pages@v5`.

## Local Development

```bash
npm install
npm run dev
```

Or serve `public/` directly with Python:

```bash
python3 -m http.server 8000 --directory public
```

## Future Manual Deployment (Cloudflare Workers)

The Cloudflare Workers configuration (`wrangler.jsonc`, `package.json`, `public/_headers`) is ready whenever you want to publish to `https://dispatch-security.rain-dev.net`:

```bash
npm install
npm run check   # dry-run asset bundle validation
npm run deploy  # authenticate via `npx wrangler login` or CLOUDFLARE_API_TOKEN first
```

> **Note:** Ensure there is no conflicting manual CNAME/A DNS record for `dispatch-security.rain-dev.net` before deploying with Wrangler so Cloudflare can bind the Worker Custom Domain automatically.

## Customization Notes

- Replace the placeholder contact address `hello@dispatchsecurity.example` (and consultation hours) in `public/index.html`.
- The consultation form in `public/script.js` runs locally in the browser and prepares a copyable summary without transmitting data externally; connect the `submit` handler to your backend or form endpoint before going live.
