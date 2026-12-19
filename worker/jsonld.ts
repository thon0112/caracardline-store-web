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
    returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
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
    q: "香港修卡幾錢？",
    a: "卡牌修復費用 HK$300 起，視乎修復項目及卡牌價錢調整。請先 WhatsApp 附上卡牌正反面清晰照片評估，確認報價後先開始，實際報價以收到實卡檢查為準。",
  },
  {
    q: "點解修卡收費貴？",
    a: "我地團隊修復過千張卡，大量評分上升個案，有足夠經驗評估收費包含傷勢評估同 alteration 風險判斷。邊啲位置唔應該修、補色有咩風險，會喺開始前講清楚，唔會為咗接單亂補。"
  },
  {
    q: "修卡要幾耐？",
    a: "一般需時 14–21 個工作日，加急另議。",
  },
  {
    q: "影相報價準唔準？",
    a: "相片可以初步評估可修復範圍同風險，最終以收到實卡檢查為準。如報價有出入，會先同你確認先開始。",
  },
  {
    q: "卡牌白邊／白點修唔修得？",
    a: "背面同邊位白邊／白點一般較有改善空間。補色屬加工類處理，如白點範圍太大或者太深，不建議補色。",
  },
  {
    q: "卡牌壓痕／凹痕修唔修得？",
    a: "視乎壓痕深度同位置，淺壓痕較有機會改善。實際可否修復及效果，需視乎損傷程度與卡牌材質，建議先影相評估。",
  },
  {
    q: "卡牌摺痕修唔修得？",
    a: "摺痕可以評估改善，但太彎太深嘅摺痕難以完全消失，修完可能仍隱約見到，開始前會講清楚預期效果。",
  },
  {
    q: "卡牌翹邊／毛邊點處理？",
    a: "翹邊同毛邊可以整理改善，效果視乎邊位損傷程度，建議影近鏡評估。",
  },
  {
    q: "卡牌表面污漬／指紋清唔清到？",
    a: "一般表面污漬可以清潔，深入卡面嘅污漬要先評估，先決定點處理。",
  },
  {
    q: "卡牌角位撞凹修唔修得？",
    a: "視乎凹陷程度同有無露白，請影角位近鏡評估。",
  },
  {
    q: "修完卡仲送唔送到 PSA？",
    a: "可以送評，但維修不保證達到特定鑑定分數。修復屬不可逆處理，送評前建議先評估風險。",
  },
  {
    q: "補色會唔會被 PSA 當 alteration 彈回頭？",
    a: "補色屬加工類處理，可能影響鑑定結果或被視為 altered。面積愈大、位置愈明顯，風險愈高；如打算送評，請先告知，我們會建議是否適合處理。",
  },
  {
    q: "點解正面補色風險高過背面？",
    a: "正面涉及圖案同邊框，色差痕跡較易被睇出，alteration 風險高過背面邊位補色。",
  },
  {
    q: "修卡可唔可以保證升分？",
    a: "唔可以。修復旨在改善外觀觀感與基本護理，不保證達到特定鑑定分數。",
  },
  {
    q: "PSA 8 修完有無機會變 9／10？",
    a: "視乎扣分原因。置中問題修唔到；白邊、壓痕等改善後有機會，但唔保證分數。",
  },
  {
    q: "已鑑定嘅卡可唔可以爆殼修？",
    a: "可以先評估，爆殼另加費用，修完可再安排 PSA 代鑑。重新鑑定分數唔保證同之前一樣。",
  },
  {
    q: "舊卡可以修復嗎？",
    a: "可以先評估。舊卡材質與損傷情況差異較大，修復效果與風險需逐張判斷，老卡不能過度修復，喺安全及可鑑定範圍盡可能改善。",
  },
  {
    q: "邊啲卡唔建議修？",
    a: "正面大面積補色、損傷太深、alteration 風險高，或者修復成本高過價值提升嘅卡，一般唔建議修，評估時會直接講。",
  },
  {
    q: "有冇實體店？點交收？",
    a: "主力網店，無實體店。可預約荃灣西站面交檢查，或順豐寄送。請先 WhatsApp 附上卡牌正反面清晰照片，確認可修復、報價及交收方式後再交卡。",
  },
  {
    q: "寄順豐安唔安全？",
    a: "建議用卡套加硬卡夾加泡泡紙包裝，寄出前影相記錄卡況。確認報價後先寄出，避免未確認直接寄出。",
  },
  {
    q: "修復過程有無進度更新？",
    a: "確認方案後開始修復，完成會通知面交或寄回；中途如有問題會先聯絡你。",
  },
  {
    q: "評估後唔修可唔可以攞返？",
    a: "可以。評估後你決定唔修，可以安排交回；未經你同意唔會加工。",
  },
  {
    q: "除修復外仲有咩服務？",
    a: "提供買取 PSA、販賣 PSA、卡牌修復同代鑑 PSA。買取只收 PSA 卡，唔收 CGC；代鑑只做 PSA。",
  },
  {
    q: "修完可唔可以一條龍代鑑？",
    a: "可以，修復完成後可安排 PSA 代鑑。",
  },
  {
    q: "足球卡／其他 TCG 修唔修？",
    a: "足球卡暫時唔做。其他卡牌可以先查詢，不同卡牌材質與表面處理不同，是否適合修復需視乎實際情況評估。",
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
        inLanguage: "zh-Hant",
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
