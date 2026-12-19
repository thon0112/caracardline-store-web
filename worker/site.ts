export const SITE_ORIGIN = "https://caracardline.com";
export const BRAND_NAME = "卡拉卡LINE";
export const SITE_TITLE = "卡拉卡LINE | PTCG香港專賣店";
export const SITE_DESCRIPTION =
  "卡拉卡LINE提供精選 PTCG 熱門卡牌販售，以及香港專業卡牌維修（Hong Kong card repair）與 PSA 代鑑代收服務";
export const DEFAULT_OG_IMAGE =
  "https://cdn.caracardline.com/assets/1777702272466-e6194867f588f029-og.webp";
export const SITE_LOGO_URL =
  "https://cdn.caracardline.com/assets/logo-with-text.webp";
export const WHATSAPP_CHAT_URL = "https://wa.me/85255053984";
export const INSTAGRAM_URL = "https://www.instagram.com/cara.cardline/";
export const THREADS_URL = "https://www.threads.com/@cara.cardline";
export const CAROUSELL_URL = "https://www.carousell.com.hk/u/cara.cardline";
export const BRAND_ALTERNATE_NAMES = ["cara.cardline", "Caracardline"];

export function formatPageTitle(pageTitle?: string): string {
  if (!pageTitle) return SITE_TITLE;
  return `${pageTitle.trim()} | ${BRAND_NAME}`;
}

export function pageCanonical(path: string): string {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `${SITE_ORIGIN}${normalized}`;
}

export function defaultApiOrigin(env: { STORE_API_ORIGIN?: string }): string {
  const raw = (env.STORE_API_ORIGIN || "https://api.caracardline.com").trim();
  return raw.replace(/\/$/, "");
}
