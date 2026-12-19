import { WHATSAPP_CHAT_URL } from "./components/WhatsAppFloat.js";
import { merchantReturnPolicyRef } from "./merchant-return-policy.js";
import {
  BRAND_ALTERNATE_NAMES,
  BRAND_NAME,
  CAROUSELL_URL,
  DEFAULT_OG_IMAGE,
  INSTAGRAM_URL,
  ORGANIZATION_ID,
  SITE_DESCRIPTION,
  SITE_LOGO_URL,
  SITE_ORIGIN,
  THREADS_URL,
  type JsonLd,
} from "./site-seo.js";

export function organizationIdRef(): JsonLd {
  return { "@id": ORGANIZATION_ID };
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
    hasMerchantReturnPolicy: merchantReturnPolicyRef(),
  };
}
