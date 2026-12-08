# Cloudflare: allow AI search crawlers (GEO P0)

`robots.txt` already allows crawling. Live probes on 2026-12-08 showed Cloudflare returning **403** for:

- `GPTBot`
- `ClaudeBot`
- `PerplexityBot`
- `Bytespider`

While `Googlebot`, `OAI-SearchBot`, `ChatGPT-User`, and `Google-Extended` received **200**.

These blocks are almost always **Bot Fight Mode** or a **WAF custom rule**, not `robots.txt`.

## What to change in the Cloudflare dashboard

1. Open the zone for **caracardline.com**.
2. **Security → Bots**
   - If **Bot Fight Mode** is on, either turn it off for this zone, or use **Super Bot Fight Mode** / WAF skips so verified AI search crawlers are not challenged/blocked.
3. **Security → WAF → Custom rules** (and rate limiting rules)
   - Look for rules that block “AI scrapers”, “bots”, or specific user-agents.
   - Add a **Skip** / **Allow** exception for known AI search bots (or move them to a monitored allow path instead of Block).
4. Suggested allowlist user-agents (match substring, case-insensitive):
   - `GPTBot`
   - `OAI-SearchBot`
   - `ChatGPT-User`
   - `ClaudeBot`
   - `anthropic-ai`
   - `PerplexityBot`
   - `Google-Extended`
   - Optionally keep `Bytespider` blocked if you only care about Western AI search.
5. After saving, verify from a machine outside the dashboard:

```bash
curl -sI -A 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; GPTBot/1.0; +https://openai.com/gptbot)' https://caracardline.com/
curl -sI -A 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; ClaudeBot/1.0; +claude.ai)' https://caracardline.com/
curl -sI -A 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; PerplexityBot/1.0)' https://caracardline.com/
```

Expect **HTTP 200** (not 403).

## Notes

- You can still rate-limit abusive scrapers; GEO needs **fetch access**, not unlimited bandwidth.
- This file cannot change your Cloudflare account from the repo — someone with zone admin access must apply the steps above.
- After deploy, also confirm `https://caracardline.com/sitemap.xml` returns `application/xml` (or `text/xml`), not the SPA HTML shell.
