const BUY_NOW_CART_KEY = "sf_buy_now_cart_id";
const BUY_NOW_RETURN_KEY = "sf_buy_now_return_path";

export type BuyNowCheckoutSession = {
  cartId: string;
  returnPath: string;
};

export function isBuyNowSearch(search: string): boolean {
  const q = search.startsWith("?") ? search.slice(1) : search;
  return new URLSearchParams(q).get("buyNow") === "1";
}

export function startBuyNowCheckout(cartId: string, returnPath: string): void {
  sessionStorage.setItem(BUY_NOW_CART_KEY, cartId);
  sessionStorage.setItem(BUY_NOW_RETURN_KEY, returnPath);
}

export function readBuyNowCheckout(): BuyNowCheckoutSession | null {
  const cartId = sessionStorage.getItem(BUY_NOW_CART_KEY)?.trim() ?? "";
  if (!cartId) return null;
  const returnPath = sessionStorage.getItem(BUY_NOW_RETURN_KEY)?.trim() || "/";
  return { cartId, returnPath };
}

export function clearBuyNowCheckout(): void {
  sessionStorage.removeItem(BUY_NOW_CART_KEY);
  sessionStorage.removeItem(BUY_NOW_RETURN_KEY);
}
