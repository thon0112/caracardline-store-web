#!/usr/bin/env node
/**
 * Writes public/sitemap.xml for caracardline.com.
 *
 * Env:
 *   SITEMAP_API_URL or VITE_API_URL — API origin (no trailing slash).
 *     Default: https://api.caracardline.com
 *   SITEMAP_SITE_ORIGIN — site origin. Default: https://caracardline.com
 *   SITEMAP_OUT — output path. Default: <repo>/public/sitemap.xml
 *
 * Fetches all storefront-visible catalog items via GET /api/catalog (cursor pages).
 * Fails the build if the API is unreachable so deploys do not ship a stale/missing map
 * unless SITEMAP_ALLOW_EMPTY=1 (writes static routes only).
 */
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, "..");

const SITE_ORIGIN = (
  process.env.SITEMAP_SITE_ORIGIN || "https://caracardline.com"
).replace(/\/$/, "");
const API_ORIGIN = (
  process.env.SITEMAP_API_URL ||
  process.env.VITE_API_URL ||
  "https://api.caracardline.com"
).replace(/\/$/, "");
const OUT =
  process.env.SITEMAP_OUT || join(ROOT, "public", "sitemap.xml");
const ALLOW_EMPTY = process.env.SITEMAP_ALLOW_EMPTY === "1";
const PAGE_LIMIT = 50;
const UA = "caracardline-sitemap-generator/1.0";

/** Indexable static / catalog routes (no cart/checkout/account/order/track). */
const STATIC_PATHS = [
  "/",
  "/about",
  "/services",
  "/card-repair",
  "/disclaimer",
  "/shipping",
  "/refund",
  "/catalog",
  "/catalog/booster_box",
  "/catalog/card",
  "/catalog/accessory",
  "/catalog/card_pool",
];

function xmlEscape(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function locUrl(path) {
  if (path === "/") return `${SITE_ORIGIN}/`;
  return `${SITE_ORIGIN}${path.startsWith("/") ? path : `/${path}`}`;
}

function urlEntry(path, { lastmod, changefreq, priority } = {}) {
  const lines = [`  <url>`, `    <loc>${xmlEscape(locUrl(path))}</loc>`];
  if (lastmod) {
    lines.push(`    <lastmod>${xmlEscape(lastmod)}</lastmod>`);
  }
  if (changefreq) {
    lines.push(`    <changefreq>${changefreq}</changefreq>`);
  }
  if (priority != null) {
    lines.push(`    <priority>${priority}</priority>`);
  }
  lines.push(`  </url>`);
  return lines.join("\n");
}

function toDateOnly(iso) {
  if (!iso || typeof iso !== "string") return undefined;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return undefined;
  return d.toISOString().slice(0, 10);
}

async function fetchCatalogPage(cursor) {
  const qs = new URLSearchParams({ limit: String(PAGE_LIMIT) });
  if (cursor) qs.set("cursor", cursor);
  const url = `${API_ORIGIN}/api/catalog?${qs}`;
  const res = await fetch(url, {
    headers: { Accept: "application/json", "User-Agent": UA },
  });
  if (!res.ok) {
    throw new Error(`GET ${url} → ${res.status} ${res.statusText}`);
  }
  return res.json();
}

async function fetchAllSlugs() {
  const bySlug = new Map();
  let cursor = null;
  let pages = 0;
  const maxPages = 500;

  do {
    const data = await fetchCatalogPage(cursor);
    const items = Array.isArray(data?.items) ? data.items : [];
    for (const item of items) {
      const slug = typeof item?.slug === "string" ? item.slug.trim() : "";
      if (!slug) continue;
      if (item?.hideInList === true) continue;
      bySlug.set(slug, toDateOnly(item.createdAt));
    }
    cursor =
      typeof data?.nextCursor === "string" && data.nextCursor
        ? data.nextCursor
        : null;
    pages += 1;
    if (pages >= maxPages) {
      throw new Error(`catalog pagination exceeded ${maxPages} pages`);
    }
  } while (cursor);

  return bySlug;
}

function buildXml(slugMap) {
  const today = new Date().toISOString().slice(0, 10);
  const parts = [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`,
  ];

  for (const path of STATIC_PATHS) {
    const priority =
      path === "/"
        ? "1.0"
        : path === "/card-repair"
          ? "0.9"
          : path.startsWith("/catalog")
            ? "0.8"
            : "0.7";
    const changefreq = path === "/" || path.startsWith("/catalog") ? "daily" : "weekly";
    parts.push(
      urlEntry(path, { lastmod: today, changefreq, priority }),
    );
  }

  const slugs = [...slugMap.keys()].sort((a, b) => a.localeCompare(b));
  for (const slug of slugs) {
    parts.push(
      urlEntry(`/item/${encodeURIComponent(slug)}`, {
        lastmod: slugMap.get(slug) || today,
        changefreq: "daily",
        priority: "0.6",
      }),
    );
  }

  parts.push(`</urlset>`, "");
  return parts.join("\n");
}

async function main() {
  console.log(`[sitemap] API ${API_ORIGIN}`);
  console.log(`[sitemap] site ${SITE_ORIGIN}`);

  let slugMap = new Map();
  try {
    slugMap = await fetchAllSlugs();
    console.log(`[sitemap] catalog products: ${slugMap.size}`);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (!ALLOW_EMPTY) {
      console.error(`[sitemap] failed: ${msg}`);
      console.error(
        "[sitemap] set SITEMAP_ALLOW_EMPTY=1 to write static routes only",
      );
      process.exit(1);
    }
    console.warn(`[sitemap] catalog fetch failed (${msg}); static routes only`);
  }

  const xml = buildXml(slugMap);
  mkdirSync(dirname(OUT), { recursive: true });
  writeFileSync(OUT, xml, "utf8");
  console.log(
    `[sitemap] wrote ${OUT} (${STATIC_PATHS.length + slugMap.size} urls)`,
  );
}

main();
