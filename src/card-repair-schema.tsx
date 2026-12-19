import { WHATSAPP_CHAT_URL } from "./components/WhatsAppFloat.js";
import { edgeSeoAlreadyPresent } from "./edge-seo-present.js";
import { zhHant } from "./locale/zh-Hant.js";
import {
  buildOrganizationJsonLd,
  organizationIdRef,
} from "./organization-schema.js";
import { BRAND_NAME, SITE_ORIGIN, type JsonLd } from "./site-seo.js";
import {
  buildMerchantReturnPolicy,
  merchantReturnPolicyRef,
} from "./merchant-return-policy.js";
import {
  buildOfferShippingDetails,
  buildOfferShippingDetailsForOffer,
} from "./offer-shipping-details.js";

const CARD_REPAIR_PATH = "/card-repair";
const CARD_REPAIR_URL = `${SITE_ORIGIN}${CARD_REPAIR_PATH}`;
const HERO_IMAGE_URL =
  "https://cdn.caracardline.com/assets/1780582479414-4238e26fe63f0393-fix-step.webp";

export type CardRepairGalleryItem = {
  id: string;
  title: string;
  beforeUrl: string;
  afterUrl: string;
  note?: string | null;
};

function buildBreadcrumbJsonLd(): JsonLd {
  return {
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: zhHant.navHome,
        item: `${SITE_ORIGIN}/`,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: zhHant.navOtherServices,
        item: `${SITE_ORIGIN}/services`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: zhHant.cardRepairTitle,
        item: CARD_REPAIR_URL,
      },
    ],
  };
}

function buildGalleryItemListJsonLd(
  gallery: CardRepairGalleryItem[],
): JsonLd | undefined {
  if (gallery.length === 0) return undefined;

  return {
    "@type": "ItemList",
    name: zhHant.cardRepairStepsTitle,
    itemListElement: gallery.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      item: {
        "@type": "ImageObject",
        name: item.title,
        description: item.note?.trim() || undefined,
        contentUrl: item.afterUrl,
        thumbnailUrl: item.beforeUrl,
      },
    })),
  };
}

function buildFaqPageJsonLd(): JsonLd {
  return {
    "@type": "FAQPage",
    "@id": `${CARD_REPAIR_URL}#faq`,
    url: CARD_REPAIR_URL,
    inLanguage: ["zh-Hant", "en"],
    mainEntity: zhHant.cardRepairFaqs.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.a,
      },
    })),
  };
}

export function buildCardRepairJsonLd(
  gallery: CardRepairGalleryItem[],
): JsonLd {
  const galleryImages = gallery.flatMap((item) => [item.beforeUrl, item.afterUrl]);
  const images = [HERO_IMAGE_URL, ...galleryImages];

  const service: JsonLd = {
    "@type": "Service",
    "@id": `${CARD_REPAIR_URL}#service`,
    name: zhHant.cardRepairTitle,
    alternateName: [
      zhHant.cardRepairTitleEn,
      "專業卡牌修復",
      "卡牌維修",
      "PTCG 卡牌修復",
    ],
    description: zhHant.cardRepairSchemaDescription,
    url: CARD_REPAIR_URL,
    serviceType: "PTCG 卡牌修復",
    image: images,
    provider: organizationIdRef(),
    areaServed: {
      "@type": "AdministrativeArea",
      name: "Hong Kong",
      alternateName: "香港",
    },
    offers: {
      "@type": "Offer",
      url: CARD_REPAIR_URL,
      priceCurrency: "HKD",
      price: "300.00",
      priceSpecification: {
        "@type": "PriceSpecification",
        minPrice: "300.00",
        priceCurrency: "HKD",
        description: zhHant.cardRepairPriceSpecDescription,
      },
      availability: "https://schema.org/InStock",
      hasMerchantReturnPolicy: merchantReturnPolicyRef(),
      shippingDetails: buildOfferShippingDetailsForOffer(),
    },
    availableChannel: {
      "@type": "ServiceChannel",
      serviceUrl: WHATSAPP_CHAT_URL,
      servicePhone: "+85255053984",
      availableLanguage: ["zh-Hant", "en"],
    },
    potentialAction: {
      "@type": "CommunicateAction",
      name: zhHant.cardRepairCtaWhatsApp,
      target: WHATSAPP_CHAT_URL,
    },
  };

  const graph: JsonLd[] = [
    buildMerchantReturnPolicy(),
    buildOfferShippingDetails(),
    buildOrganizationJsonLd(),
    buildBreadcrumbJsonLd(),
    service,
    buildFaqPageJsonLd(),
    {
      "@type": "WebPage",
      "@id": CARD_REPAIR_URL,
      url: CARD_REPAIR_URL,
      name: zhHant.cardRepairTitle,
      alternateName: zhHant.cardRepairTitleEn,
      description: zhHant.cardRepairMetaDescription,
      inLanguage: ["zh-Hant", "en"],
      isPartOf: {
        "@type": "WebSite",
        name: BRAND_NAME,
        url: SITE_ORIGIN,
      },
      about: { "@id": `${CARD_REPAIR_URL}#service` },
      primaryImageOfPage: HERO_IMAGE_URL,
    },
  ];

  const galleryList = buildGalleryItemListJsonLd(gallery);
  if (galleryList) graph.push(galleryList);

  return {
    "@context": "https://schema.org",
    "@graph": graph,
  };
}

export function CardRepairJsonLd({
  gallery,
}: {
  gallery: CardRepairGalleryItem[];
}) {
  if (edgeSeoAlreadyPresent()) return null;

  const jsonLd = buildCardRepairJsonLd(gallery);

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
    />
  );
}
