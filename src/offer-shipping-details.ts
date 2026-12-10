import { SITE_ORIGIN, type JsonLd } from "./site-seo.js";

/** Matches `/shipping` — used as `@id` for cross-page policy references. */
export const OFFER_SHIPPING_DETAILS_ID = `${SITE_ORIGIN}/shipping#shipping-policy`;

const SHIPPING_POLICY_URL = `${SITE_ORIGIN}/shipping`;

/**
 * Store-wide HK shipping for Product/Offer JSON-LD.
 * Aligned with /shipping: SF Express, 1–3 business-day handling, freight collect (到付).
 * `maxValue` reflects typical local SF Express rates paid on delivery.
 *
 * Nest {@link buildOfferShippingDetailsForOffer} under each Offer (no `@id`) so
 * Merchant listings see `shippingDetails` directly. A separate graph node from
 * {@link buildOfferShippingDetails} may keep `@id` for Organization linking —
 * do not put the same `@id` on Offer-nested copies or Google merges them into
 * duplicate `shippingRate` / `deliveryTime`.
 */
export function buildOfferShippingDetails(): JsonLd {
  return {
    "@type": "OfferShippingDetails",
    "@id": OFFER_SHIPPING_DETAILS_ID,
    ...offerShippingDetailsFields(),
  };
}

/** Full shipping details for Offer.shippingDetails (no `@id`, avoids graph merge). */
export function buildOfferShippingDetailsForOffer(): JsonLd {
  return {
    "@type": "OfferShippingDetails",
    ...offerShippingDetailsFields(),
  };
}

function offerShippingDetailsFields(): JsonLd {
  return {
    url: SHIPPING_POLICY_URL,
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

/** `@id` pointer — only for non-Offer references to the graph policy node. */
export function offerShippingDetailsRef(): JsonLd {
  return { "@id": OFFER_SHIPPING_DETAILS_ID };
}
