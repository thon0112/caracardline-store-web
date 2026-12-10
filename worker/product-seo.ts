import type { CatalogListItem } from "./catalog-api.js";
import { stripTags } from "./escape.js";
import {
  buildMerchantReturnPolicy,
  buildOfferShippingDetails,
  buildOfferShippingDetailsForOffer,
  organizationId,
  returnPolicyRef,
  type JsonLd,
} from "./jsonld.js";
import { BRAND_NAME, SITE_ORIGIN } from "./site.js";

function displayTitle(item: CatalogListItem): string {
  return (item.title || "").trim() || BRAND_NAME;
}

function imageUrls(item: CatalogListItem): string[] {
  const out: string[] = [];
  const push = (u: string | null | undefined) => {
    const s = typeof u === "string" ? u.trim() : "";
    if (s && !out.includes(s)) out.push(s);
  };
  if (item.imageUrls?.length) {
    for (const u of item.imageUrls) push(u);
    return out;
  }
  push(item.card?.largeImage);
  push(item.card?.image);
  return out;
}

function productDescription(item: CatalogListItem): string {
  if (item.description?.trim()) {
    const plain = stripTags(item.description);
    if (plain) return plain;
  }
  const parts = [
    displayTitle(item),
    item.card?.collection,
    item.card?.rare,
    item.condition,
    item.productType,
  ].filter((p): p is string => typeof p === "string" && p.trim().length > 0);
  return parts.join(" · ") || displayTitle(item);
}

function itemCondition(productType: string, condition: string | null): string {
  const code = productType.trim().toLowerCase();
  if (code === "booster_box" || code === "accessory" || code === "card_pool") {
    return "https://schema.org/NewCondition";
  }
  const c = (condition ?? "").trim().toUpperCase();
  if (!c || c === "NEW" || c === "SEALED" || c === "MINT") {
    return "https://schema.org/NewCondition";
  }
  return "https://schema.org/UsedCondition";
}

function productBrand(item: CatalogListItem): string {
  const code = item.productType.trim().toLowerCase();
  if (code === "card" || code === "booster_box" || code === "card_pool") {
    return "Pokemon";
  }
  return BRAND_NAME;
}

function productMpn(item: CatalogListItem): string {
  if (item.psaId?.trim()) return item.psaId.trim();
  if (item.card?.id != null) return String(item.card.id);
  return item.productId.trim();
}

function catalogPathForType(productType: string): string {
  const code = productType.trim().toLowerCase();
  if (
    code === "booster_box" ||
    code === "card" ||
    code === "accessory" ||
    code === "card_pool"
  ) {
    return `/catalog/${code}`;
  }
  return "/catalog";
}

function catalogLabel(productType: string): string {
  switch (productType.trim().toLowerCase()) {
    case "booster_box":
      return "商品目錄 · PTCG 原盒";
    case "card":
      return "商品目錄 · 單卡";
    case "accessory":
      return "商品目錄 · 周邊";
    case "card_pool":
      return "商品目錄 · 卡拉卡池 & 卡拉福袋";
    default:
      return "商品目錄";
  }
}

export function buildProductJsonLd(item: CatalogListItem): JsonLd {
  const url = `${SITE_ORIGIN}/item/${encodeURIComponent(item.slug.trim())}`;
  const images = imageUrls(item);
  const catalogHref = catalogPathForType(item.productType);
  const catalogUrl = `${SITE_ORIGIN}${catalogHref}`;

  const additional: JsonLd[] = [];
  if (item.psaId?.trim()) {
    additional.push({
      "@type": "PropertyValue",
      name: "PSA Certification Number",
      value: item.psaId.trim(),
    });
  }
  if (item.card?.collection?.trim()) {
    additional.push({
      "@type": "PropertyValue",
      name: "Collection",
      value: item.card.collection.trim(),
    });
  }
  if (item.card?.rare?.trim()) {
    additional.push({
      "@type": "PropertyValue",
      name: "Rarity",
      value: item.card.rare.trim(),
    });
  }
  if (item.condition?.trim()) {
    additional.push({
      "@type": "PropertyValue",
      name: "Condition",
      value: item.condition.trim(),
    });
  }

  const offer: JsonLd = {
    "@type": "Offer",
    url,
    priceCurrency: "HKD",
    ...(item.askForPrice ? {} : { price: Number(item.listPrice).toFixed(2) }),
    availability: item.soldOut
      ? "https://schema.org/OutOfStock"
      : "https://schema.org/InStock",
    itemCondition: itemCondition(item.productType, item.condition),
    seller: { "@id": organizationId() },
    hasMerchantReturnPolicy: returnPolicyRef(),
    shippingDetails: buildOfferShippingDetailsForOffer(),
  };

  const product: JsonLd = {
    "@type": "Product",
    "@id": `${url}#product`,
    name: displayTitle(item),
    url,
    sku: item.productId.trim(),
    mpn: productMpn(item),
    description: productDescription(item),
    brand: { "@type": "Brand", name: productBrand(item) },
    image: images.length === 1 ? images[0] : images.length > 1 ? images : undefined,
    offers: offer,
    additionalProperty: additional.length ? additional : undefined,
  };

  return {
    "@context": "https://schema.org",
    "@graph": [
      buildMerchantReturnPolicy(),
      buildOfferShippingDetails(),
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "首頁",
            item: `${SITE_ORIGIN}/`,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: catalogLabel(item.productType),
            item: catalogUrl,
          },
          {
            "@type": "ListItem",
            position: 3,
            name: displayTitle(item),
            item: url,
          },
        ],
      },
      product,
    ],
  };
}

export function buildCompactProductJsonLd(item: CatalogListItem): JsonLd {
  const url = `${SITE_ORIGIN}/item/${encodeURIComponent(item.slug.trim())}`;
  const images = imageUrls(item);
  return {
    "@type": "Product",
    "@id": `${url}#product`,
    name: displayTitle(item),
    url,
    sku: item.productId.trim(),
    mpn: productMpn(item),
    description: productDescription(item),
    brand: { "@type": "Brand", name: productBrand(item) },
    image: images[0],
    offers: {
      "@type": "Offer",
      url,
      priceCurrency: "HKD",
      ...(item.askForPrice ? {} : { price: Number(item.listPrice).toFixed(2) }),
      availability: item.soldOut
        ? "https://schema.org/OutOfStock"
        : "https://schema.org/InStock",
      itemCondition: itemCondition(item.productType, item.condition),
      seller: { "@id": organizationId() },
      // Required for Merchant listings when this Product is treated as an offer
      // (e.g. homepage ItemList). Return policy uses `@id` (supported); shipping
      // is nested so Merchant listings do not report missing shippingDetails.
      hasMerchantReturnPolicy: returnPolicyRef(),
      shippingDetails: buildOfferShippingDetailsForOffer(),
    },
  };
}

export { displayTitle, imageUrls, productDescription };
