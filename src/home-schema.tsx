import type { CatalogListItem } from "./api.js";
import { zhHant } from "./locale/zh-Hant.js";
import { buildCatalogProductJsonLd } from "./catalog-product-schema.js";
import { edgeSeoAlreadyPresent } from "./edge-seo-present.js";
import {
  buildOrganizationJsonLd,
  organizationIdRef,
} from "./organization-schema.js";
import {
  BRAND_NAME,
  DEFAULT_OG_IMAGE,
  ORGANIZATION_ID,
  SITE_DESCRIPTION,
  SITE_ORIGIN,
  SITE_TITLE,
  type JsonLd,
} from "./site-seo.js";
import { buildMerchantReturnPolicy } from "./merchant-return-policy.js";
import { buildOfferShippingDetails } from "./offer-shipping-details.js";

const HOME_URL = `${SITE_ORIGIN}/`;
const WEBSITE_ID = `${SITE_ORIGIN}/#website`;
const WEBPAGE_ID = `${HOME_URL}#webpage`;
const STORE_ID = `${SITE_ORIGIN}/#store`;

function buildWebSiteJsonLd(): JsonLd {
  return {
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    url: SITE_ORIGIN,
    name: SITE_TITLE,
    description: SITE_DESCRIPTION,
    publisher: organizationIdRef(),
    inLanguage: "zh-Hant",
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${SITE_ORIGIN}/catalog?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };
}

function buildWebPageJsonLd(): JsonLd {
  return {
    "@type": "WebPage",
    "@id": WEBPAGE_ID,
    url: HOME_URL,
    name: SITE_TITLE,
    description: SITE_DESCRIPTION,
    isPartOf: { "@id": WEBSITE_ID },
    about: organizationIdRef(),
    primaryImageOfPage: DEFAULT_OG_IMAGE,
    inLanguage: "zh-Hant",
  };
}

function buildOnlineStoreJsonLd(): JsonLd {
  return {
    "@type": "OnlineStore",
    "@id": STORE_ID,
    name: BRAND_NAME,
    url: SITE_ORIGIN,
    image: DEFAULT_OG_IMAGE,
    description: SITE_DESCRIPTION,
    priceRange: "$$",
    areaServed: {
      "@type": "Country",
      name: "Hong Kong",
    },
    parentOrganization: organizationIdRef(),
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: zhHant.catalogTitle,
      url: `${SITE_ORIGIN}/catalog`,
    },
  };
}

function buildFeaturedProductJsonLd(item: CatalogListItem): JsonLd {
  return buildCatalogProductJsonLd(item, { sellerId: ORGANIZATION_ID });
}

function buildFeaturedItemListJsonLd(
  items: CatalogListItem[],
): JsonLd | undefined {
  if (items.length === 0) return undefined;

  return {
    "@type": "ItemList",
    name: "精選商品",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      item: buildFeaturedProductJsonLd(item),
    })),
  };
}

export function buildHomeJsonLd(items: CatalogListItem[]): JsonLd {
  const graph: JsonLd[] = [
    buildMerchantReturnPolicy(),
    buildOfferShippingDetails(),
    buildOrganizationJsonLd(),
    buildWebSiteJsonLd(),
    buildWebPageJsonLd(),
    buildOnlineStoreJsonLd(),
  ];

  const featured = buildFeaturedItemListJsonLd(items);
  if (featured) graph.push(featured);

  return {
    "@context": "https://schema.org",
    "@graph": graph,
  };
}

export function HomeJsonLd({ items }: { items: CatalogListItem[] }) {
  // Edge Worker already emitted home JSON-LD; skip client copy to avoid
  // duplicate OfferShippingDetails / Product fields after JS rendering.
  if (edgeSeoAlreadyPresent()) return null;

  const jsonLd = buildHomeJsonLd(items);

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
    />
  );
}
