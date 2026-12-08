import { injectSeoHtml } from "./inject.js";
import { resolveSeoPayload } from "./resolve-page.js";
import { defaultApiOrigin } from "./site.js";

function isHtmlRequest(request: Request): boolean {
  if (request.method !== "GET" && request.method !== "HEAD") return false;
  const accept = request.headers.get("accept") || "";
  // Crawlers often omit Accept or send */*
  if (!accept || accept.includes("*/*") || accept.includes("text/html")) {
    return true;
  }
  return false;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    // Agent catalogs are not published; return real 404s so SPA fallback
    // does not serve index.html (Lighthouse Agentic Browsing / ARD).
    if (
      url.pathname === "/.well-known/ard.json" ||
      url.pathname === "/.well-known/ai-catalog.json"
    ) {
      return new Response("Not Found", {
        status: 404,
        headers: { "content-type": "text/plain; charset=utf-8" },
      });
    }

    // Never rewrite real static files that exist as assets.
    if (
      url.pathname === "/sitemap.xml" ||
      url.pathname === "/robots.txt" ||
      url.pathname === "/llms.txt" ||
      url.pathname === "/favicon.ico" ||
      url.pathname.startsWith("/assets/")
    ) {
      return env.ASSETS.fetch(request);
    }

    const apiOrigin = defaultApiOrigin(env);
    let payload = null;
    try {
      if (isHtmlRequest(request)) {
        payload = await resolveSeoPayload(url, apiOrigin);
      }
    } catch (err) {
      console.error("[edge-seo] resolve failed", err);
      payload = null;
    }

    // SPA shell (index.html via not_found_handling for app routes).
    const assetResponse = await env.ASSETS.fetch(request);

    if (!payload) return assetResponse;

    const contentType = assetResponse.headers.get("content-type") || "";
    if (!contentType.includes("text/html")) {
      return assetResponse;
    }

    if (request.method === "HEAD") {
      // HEAD: still rewrite meta length may differ; serve GET-equivalent headers via GET transform is heavy.
      // Pass through asset headers for HEAD without body injection.
      return new Response(null, {
        status: assetResponse.status,
        headers: assetResponse.headers,
      });
    }

    return injectSeoHtml(assetResponse, payload);
  },
} satisfies ExportedHandler<Env>;
