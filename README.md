# caracardline-store-web

Standalone Vite + React storefront (split from the monorepo’s `apps/store-web`). It talks to the Cloudflare Worker API via `VITE_API_URL` in production; in dev, `/api` is proxied to `VITE_DEV_API_URL` or `http://127.0.0.1:8787`.

## Local

```bash
npm install
npm run dev
```

## Sitemap (GEO)

`npm run build` / `deploy` runs `prebuild` → `scripts/generate-sitemap.mjs`, which writes `public/sitemap.xml` from the catalog API plus static routes. Vite copies it into `dist/`, so Cloudflare serves a real XML file (not the SPA shell).

- Default API: `https://api.caracardline.com` (override with `SITEMAP_API_URL` or `VITE_API_URL`)
- Manual: `npm run sitemap`
- Offline/static-only fallback: `SITEMAP_ALLOW_EMPTY=1 npm run sitemap`

`public/robots.txt` includes `Sitemap: https://caracardline.com/sitemap.xml`.

`public/llms.txt` is a Markdown site summary for AI agents (Lighthouse Agentic Browsing). Vite copies it into `dist/` like other static assets.

There is no ARD / MCP agent catalog. The worker returns **404** for `/.well-known/ard.json` and `/.well-known/ai-catalog.json` so SPA `not_found_handling` does not serve `index.html` for those URLs.

AI crawler 403s are a **Cloudflare dashboard** fix — see [docs/cloudflare-ai-bots.md](docs/cloudflare-ai-bots.md).

## Edge SEO (GEO P1)

`worker/index.ts` runs first on key HTML routes (`/`, `/about`, `/card-repair`, `/catalog*`, `/item/*`, policies) plus the well-known agent-catalog paths above. It fetches the SPA `index.html` from assets, then injects per-route `<title>` / meta / JSON-LD and a hidden `#edge-seo` prerender block (so users do not flash unstyled text before React mounts; crawlers still read it in the HTML).

- API origin: Wrangler var `STORE_API_ORIGIN` (default `https://api.caracardline.com`)
- Static files (`/sitemap.xml`, `/robots.txt`, `/llms.txt`, `/assets/*`) are not rewritten

## Cloudflare Pages

- **Root directory:** `/` (this repo root)
- **Build command:** `npm run build`
- **Output:** `dist`
- Set **`VITE_API_URL`** to your Worker origin (no trailing slash). Ensure the same origin (or `SITEMAP_API_URL`) is reachable at build time so the sitemap can paginate `/api/catalog`.

If you use **`SKIP_DEPENDENCY_INSTALL=1`**, use build command **`npm run build:cf`**.

## Syncing from the monorepo

Source of truth for the app in the big repo is `apps/store-web/`. After changing it, copy updated files into this repo and commit here, or merge manually.

This folder lives under the monorepo path but is **gitignored** there so it can keep its **own** `.git` and remote without nesting inside the parent repository.

To publish only this app: `cd caracardline-store-web`, add a GitHub remote, and push.
