import type { SeoPayload } from "./seo-types.js";
import { DEFAULT_OG_IMAGE, pageCanonical } from "./site.js";

function setOrCreateMetaByName(head: Element, name: string, content: string) {
  // HTMLRewriter cannot query; we rewrite known tags in on() handlers instead.
  void head;
  void name;
  void content;
}

/**
 * Inject per-route title/meta/JSON-LD and prerender body into the SPA shell.
 */
export function injectSeoHtml(
  assetResponse: Response,
  payload: SeoPayload,
): Response {
  const meta = payload.meta;
  const canonical = pageCanonical(meta.canonicalPath);
  const ogImage = meta.ogImage?.trim() || DEFAULT_OG_IMAGE;
  const ogType = meta.ogType ?? "website";
  const description = meta.description?.trim() || "";

  const jsonLdHtml = payload.jsonLd
    ? `<script type="application/ld+json">${JSON.stringify(payload.jsonLd).replace(/</g, "\\u003c")}</script>`
    : "";

  const robotsContent = meta.noindex ? "noindex, nofollow" : null;

  let titleDone = false;
  let descDone = false;
  let canonicalDone = false;
  let robotsDone = false;
  const ogDone = new Set<string>();
  const twDone = new Set<string>();

  return new HTMLRewriter()
    .on("title", {
      element(el) {
        el.setInnerContent(meta.title);
        titleDone = true;
      },
    })
    .on('meta[name="description"]', {
      element(el) {
        if (description) {
          el.setAttribute("content", description);
          descDone = true;
        } else {
          el.remove();
          descDone = true;
        }
      },
    })
    .on('meta[name="robots"]', {
      element(el) {
        if (robotsContent) {
          el.setAttribute("content", robotsContent);
          robotsDone = true;
        } else {
          el.remove();
          robotsDone = true;
        }
      },
    })
    .on('link[rel="canonical"]', {
      element(el) {
        el.setAttribute("href", canonical);
        canonicalDone = true;
      },
    })
    .on('meta[property="og:title"]', {
      element(el) {
        el.setAttribute("content", meta.title);
        ogDone.add("og:title");
      },
    })
    .on('meta[property="og:description"]', {
      element(el) {
        if (description) el.setAttribute("content", description);
        ogDone.add("og:description");
      },
    })
    .on('meta[property="og:url"]', {
      element(el) {
        el.setAttribute("content", canonical);
        ogDone.add("og:url");
      },
    })
    .on('meta[property="og:image"]', {
      element(el) {
        el.setAttribute("content", ogImage);
        ogDone.add("og:image");
      },
    })
    .on('meta[property="og:type"]', {
      element(el) {
        el.setAttribute("content", ogType);
        ogDone.add("og:type");
      },
    })
    .on('meta[name="twitter:title"]', {
      element(el) {
        el.setAttribute("content", meta.title);
        twDone.add("twitter:title");
      },
    })
    .on('meta[name="twitter:description"]', {
      element(el) {
        if (description) el.setAttribute("content", description);
        twDone.add("twitter:description");
      },
    })
    .on('meta[name="twitter:image"]', {
      element(el) {
        el.setAttribute("content", ogImage);
        twDone.add("twitter:image");
      },
    })
    .on("head", {
      element(el) {
        // Ensure missing tags exist (index.html already has most).
        if (!titleDone) {
          el.append(`<title>${escapeXml(meta.title)}</title>`, { html: true });
        }
        if (!descDone && description) {
          el.append(
            `<meta name="description" content="${escapeAttr(description)}" />`,
            { html: true },
          );
        }
        if (!canonicalDone) {
          el.append(`<link rel="canonical" href="${escapeAttr(canonical)}" />`, {
            html: true,
          });
        }
        if (robotsContent && !robotsDone) {
          el.append(
            `<meta name="robots" content="${escapeAttr(robotsContent)}" />`,
            { html: true },
          );
        }
        if (jsonLdHtml) {
          el.append(jsonLdHtml, { html: true });
        }
        void setOrCreateMetaByName;
      },
    })
    .on("body", {
      element(el) {
        // Keep crawlable copy out of the painted UI so shoppers never flash
        // unstyled prerender text before React mounts. Crawlers still see it
        // in the HTML (and get title/meta/JSON-LD above).
        el.prepend(
          `<div id="edge-seo" data-edge-seo="1" hidden style="display:none!important" aria-hidden="true">${payload.bodyHtml}</div>`,
          { html: true },
        );
      },
    })
    .transform(assetResponse);
}

function escapeAttr(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;");
}

function escapeXml(s: string): string {
  return escapeAttr(s).replace(/>/g, "&gt;");
}
