/**
 * Edge Worker injects `#edge-seo` + JSON-LD into the HTML shell for crawlers.
 * When that marker is present, skip client-side JSON-LD so Googlebot (which
 * executes JS) does not merge two Product / OfferShippingDetails nodes with
 * the same `@id` — that surfaces as Search Console "Duplicate field 'brand'"
 * and duplicate `shippingRate` / `deliveryTime`.
 */
export function edgeSeoAlreadyPresent(): boolean {
  if (typeof document === "undefined") return false;
  return document.getElementById("edge-seo") != null;
}
