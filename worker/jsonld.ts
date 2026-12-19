import {
  BRAND_ALTERNATE_NAMES,
  BRAND_NAME,
  CAROUSELL_URL,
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
    alternateName: [...BRAND_ALTERNATE_NAMES],
    url: SITE_ORIGIN,
    logo: SITE_LOGO_URL,
    image: DEFAULT_OG_IMAGE,
    description: SITE_DESCRIPTION,
    areaServed: {
      "@type": "Country",
      name: "Hong Kong",
      alternateName: "香港",
    },
    sameAs: [INSTAGRAM_URL, THREADS_URL, CAROUSELL_URL],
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

export const CARD_REPAIR_NAME = "香港專業卡牌維修";
export const CARD_REPAIR_NAME_EN = "Hong Kong card repair";
export const CARD_REPAIR_META_DESCRIPTION =
  "卡拉卡LINE 香港專業卡牌維修（Hong Kong card repair）：PTCG／寶可夢卡摺痕、壓痕、白邊、刮傷。HK$300 起，約 14–21 個工作日，可面交或順豐。";
export const CARD_REPAIR_INTRO =
  "卡拉卡LINE 在香港提供專業卡牌維修（Hong Kong card repair），處理 Pokémon TCG（PTCG）及其他收藏卡的摺痕、壓痕、白邊、白點、刮傷與邊角損傷。修復費用 HK$300 起，一般需時 14–21 個工作日，可面交或順豐郵寄。實際效果視卡況而定，報價前請 WhatsApp 附上正反面清晰照片。";
export const CARD_REPAIR_SCHEMA_DESCRIPTION =
  "香港專業卡牌維修：處理 PTCG 及其他卡牌的壓痕、摺痕、邊角損傷、白邊／白點、刮傷／劃痕與狗咬邊。舊卡及其他主流卡牌可先評估。補色屬加工類處理，白點範圍太大或太深時未必建議；送評前會先評估是否適合。修復費用 HK$300 起，視乎修復項目及卡牌價值調整，需時約 14–21 個工作日。請先 WhatsApp 附上卡牌正反面清晰照片評估，確認報價後可面交或順豐寄送。修復屬不可逆處理，不保證達到特定鑑定分數。";
export const CARD_REPAIR_PRICE_SPEC_DESCRIPTION =
  "修復費用 HK$300 起，視乎修復項目及卡牌價值調整，需時約 14–21 個工作日。";

export const CARD_REPAIR_FAQS: { q: string; a: string }[] = [
  {
    q: "可以修哪些損傷？",
    a: "狗咬邊、摺痕、壓痕、白邊、白點、刮傷與邊角損傷等等都可以先進行評估再修復。",
  },
  {
    q: "補色能不能送評？",
    a: "補色在合適的情況下是可以送評，我們會先進行評估，如果白點範圍太大或太深時未必建議修補。",
  },
  {
    q: "舊卡可以修復嗎？",
    a: "舊卡也是可以修復的，但由於舊卡的材質可能已經老化，修復後的效果可能不如新卡。",
  },
  {
    q: "除了PTCG，還可以修復其他卡牌嗎？",
    a: "大部份主流卡牌都可以修復，例如UA、One Piece、Digimon、遊戲王等都有相關修復服務。",
  },
  {
    q: "費用和時間怎樣計算？",
    a: "修復費用 HK$300 起，視修復項目及卡牌價值調整。一般需時 14–21 個工作日，加急可以另議。",
  },
  {
    q: "怎樣把卡交給你們？",
    a: "可面交或順豐郵寄。請先用 WhatsApp 附上卡牌正反面清晰照片，確認報價後再寄出。",
  },
  {
    q: "修完還可以送評嗎？",
    a: "可以送評，但維修不保證達到特定鑑定分數。修復屬不可逆處理，送評前建議先評估風險。",
  },
];

export function buildCardRepairJsonLd(): JsonLd {
  const url = `${SITE_ORIGIN}/card-repair`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      buildMerchantReturnPolicy(),
      buildOfferShippingDetails(),
      buildOrganizationJsonLd(),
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
            name: CARD_REPAIR_NAME,
            item: url,
          },
        ],
      },
      {
        "@type": "Service",
        "@id": `${url}#service`,
        name: CARD_REPAIR_NAME,
        alternateName: [
          CARD_REPAIR_NAME_EN,
          "專業卡牌修復",
          "卡牌維修",
          "PTCG 卡牌修復",
        ],
        description: CARD_REPAIR_SCHEMA_DESCRIPTION,
        url,
        serviceType: "PTCG 卡牌修復",
        provider: { "@id": ORGANIZATION_ID },
        areaServed: {
          "@type": "AdministrativeArea",
          name: "Hong Kong",
          alternateName: "香港",
        },
        offers: {
          "@type": "Offer",
          url,
          priceCurrency: "HKD",
          price: "300.00",
          priceSpecification: {
            "@type": "PriceSpecification",
            minPrice: "300.00",
            priceCurrency: "HKD",
            description: CARD_REPAIR_PRICE_SPEC_DESCRIPTION,
          },
          availability: "https://schema.org/InStock",
          hasMerchantReturnPolicy: { "@id": RETURN_ID },
          shippingDetails: buildOfferShippingDetailsForOffer(),
        },
        availableChannel: {
          "@type": "ServiceChannel",
          serviceUrl: WHATSAPP_CHAT_URL,
          servicePhone: "+85255053984",
          availableLanguage: ["zh-Hant", "en"],
        },
      },
      {
        "@type": "FAQPage",
        "@id": `${url}#faq`,
        url,
        inLanguage: ["zh-Hant", "en"],
        mainEntity: CARD_REPAIR_FAQS.map((item) => ({
          "@type": "Question",
          name: item.q,
          acceptedAnswer: { "@type": "Answer", text: item.a },
        })),
      },
      {
        "@type": "WebPage",
        "@id": url,
        url,
        name: CARD_REPAIR_NAME,
        alternateName: CARD_REPAIR_NAME_EN,
        description: CARD_REPAIR_META_DESCRIPTION,
        inLanguage: ["zh-Hant", "en"],
        isPartOf: { "@type": "WebSite", name: BRAND_NAME, url: SITE_ORIGIN },
        about: { "@id": `${url}#service` },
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
