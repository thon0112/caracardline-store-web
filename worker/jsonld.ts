import {
  BRAND_NAME,
  DEFAULT_OG_IMAGE,
  INSTAGRAM_URL,
  SITE_DESCRIPTION,
  SITE_LOGO_URL,
  SITE_ORIGIN,
  SITE_TITLE,
  THREADS_URL,
  WHATSAPP_CHAT_URL,
} from "./site.js";

export type JsonLd = Record<string, unknown>;

const ORGANIZATION_ID = `${SITE_ORIGIN}/#organization`;
const WEBSITE_ID = `${SITE_ORIGIN}/#website`;
const STORE_ID = `${SITE_ORIGIN}/#store`;
const RETURN_ID = `${SITE_ORIGIN}/refund#return-policy`;
const SHIPPING_ID = `${SITE_ORIGIN}/shipping#shipping-policy`;

export function buildMerchantReturnPolicy(): JsonLd {
  return {
    "@type": "MerchantReturnPolicy",
    "@id": RETURN_ID,
    url: `${SITE_ORIGIN}/refund`,
    applicableCountry: "HK",
    returnPolicyCategory:
      "https://schema.org/MerchantReturnFiniteReturnWindow",
    merchantReturnDays: 7,
    returnMethod: "https://schema.org/ReturnByMail",
    returnFees: "https://schema.org/ReturnFeesCustomerResponsibility",
  };
}

function offerShippingDetailsFields(): JsonLd {
  return {
    url: `${SITE_ORIGIN}/shipping`,
    shippingDestination: {
      "@type": "DefinedRegion",
      addressCountry: "HK",
    },
    shippingRate: {
      "@type": "MonetaryAmount",
      currency: "HKD",
      maxValue: 50,
    },
    deliveryTime: {
      "@type": "ShippingDeliveryTime",
      handlingTime: {
        "@type": "QuantitativeValue",
        minValue: 1,
        maxValue: 3,
        unitCode: "DAY",
      },
      transitTime: {
        "@type": "QuantitativeValue",
        minValue: 1,
        maxValue: 3,
        unitCode: "DAY",
      },
    },
  };
}

/** Graph policy node with `@id` (for Organization / cross-refs). */
export function buildOfferShippingDetails(): JsonLd {
  return {
    "@type": "OfferShippingDetails",
    "@id": SHIPPING_ID,
    ...offerShippingDetailsFields(),
  };
}

/** Nested under Offer.shippingDetails — no `@id` (avoids Merchant duplicate merge). */
export function buildOfferShippingDetailsForOffer(): JsonLd {
  return {
    "@type": "OfferShippingDetails",
    ...offerShippingDetailsFields(),
  };
}

export function buildOrganizationJsonLd(): JsonLd {
  return {
    "@type": "Organization",
    "@id": ORGANIZATION_ID,
    name: BRAND_NAME,
    url: SITE_ORIGIN,
    logo: SITE_LOGO_URL,
    image: DEFAULT_OG_IMAGE,
    description: SITE_DESCRIPTION,
    sameAs: [INSTAGRAM_URL, THREADS_URL],
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "customer service",
      availableLanguage: ["zh-Hant"],
      url: WHATSAPP_CHAT_URL,
    },
    hasMerchantReturnPolicy: { "@id": RETURN_ID },
  };
}

export function buildHomeJsonLd(featured: JsonLd[]): JsonLd {
  const graph: JsonLd[] = [
    buildMerchantReturnPolicy(),
    buildOfferShippingDetails(),
    buildOrganizationJsonLd(),
    {
      "@type": "WebSite",
      "@id": WEBSITE_ID,
      url: SITE_ORIGIN,
      name: SITE_TITLE,
      description: SITE_DESCRIPTION,
      publisher: { "@id": ORGANIZATION_ID },
      inLanguage: "zh-Hant",
      potentialAction: {
        "@type": "SearchAction",
        target: {
          "@type": "EntryPoint",
          urlTemplate: `${SITE_ORIGIN}/catalog?q={search_term_string}`,
        },
        "query-input": "required name=search_term_string",
      },
    },
    {
      "@type": "WebPage",
      "@id": `${SITE_ORIGIN}/#webpage`,
      url: `${SITE_ORIGIN}/`,
      name: SITE_TITLE,
      description: SITE_DESCRIPTION,
      isPartOf: { "@id": WEBSITE_ID },
      about: { "@id": ORGANIZATION_ID },
      primaryImageOfPage: DEFAULT_OG_IMAGE,
      inLanguage: "zh-Hant",
    },
    {
      "@type": "OnlineStore",
      "@id": STORE_ID,
      name: BRAND_NAME,
      url: SITE_ORIGIN,
      image: DEFAULT_OG_IMAGE,
      description: SITE_DESCRIPTION,
      priceRange: "$$",
      areaServed: { "@type": "Country", name: "Hong Kong" },
      parentOrganization: { "@id": ORGANIZATION_ID },
      hasOfferCatalog: {
        "@type": "OfferCatalog",
        name: "商品目錄",
        url: `${SITE_ORIGIN}/catalog`,
      },
    },
  ];

  if (featured.length > 0) {
    graph.push({
      "@type": "ItemList",
      name: "精選商品",
      itemListElement: featured.map((item, index) => ({
        "@type": "ListItem",
        position: index + 1,
        item,
      })),
    });
  }

  return { "@context": "https://schema.org", "@graph": graph };
}

export function buildCardRepairJsonLd(): JsonLd {
  const url = `${SITE_ORIGIN}/card-repair`;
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
            name: "更多服務",
            item: `${SITE_ORIGIN}/services`,
          },
          {
            "@type": "ListItem",
            position: 3,
            name: "專業卡牌修復服務",
            item: url,
          },
        ],
      },
      {
        "@type": "Service",
        "@id": `${url}#service`,
        name: "專業卡牌修復服務",
        description:
          "專業卡牌修復：精修摺痕、壓痕、白邊、白點及各種損傷。費用 $300 起，需時約 14–21 個工作日。不保證達到特定鑑定分數。",
        url,
        serviceType: "Trading card repair and restoration",
        provider: {
          "@type": "Organization",
          name: BRAND_NAME,
          url: SITE_ORIGIN,
        },
        areaServed: { "@type": "Country", name: "Hong Kong" },
        offers: {
          "@type": "Offer",
          url,
          priceCurrency: "HKD",
          price: "300.00",
          priceSpecification: {
            "@type": "PriceSpecification",
            minPrice: "300.00",
            priceCurrency: "HKD",
          },
          availability: "https://schema.org/InStock",
          hasMerchantReturnPolicy: { "@id": RETURN_ID },
          shippingDetails: buildOfferShippingDetailsForOffer(),
        },
        availableChannel: {
          "@type": "ServiceChannel",
          serviceUrl: WHATSAPP_CHAT_URL,
          servicePhone: "+85255053984",
          availableLanguage: ["zh-Hant"],
        },
      },
    ],
  };
}

export function organizationId(): string {
  return ORGANIZATION_ID;
}

export function returnPolicyRef(): JsonLd {
  return { "@id": RETURN_ID };
}

export function shippingDetailsRef(): JsonLd {
  return { "@id": SHIPPING_ID };
}
