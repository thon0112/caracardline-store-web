export type StorePaymentMethod = "fps" | "payme";

const ORDER_PAYMENT_METHOD_PREFIX = "sf_order_pay_";

export function parsePaymentMethod(
  raw: string | null | undefined,
): StorePaymentMethod | null {
  const value = raw?.trim().toLowerCase() ?? "";
  if (value === "fps" || value === "payme") return value;
  return null;
}

export function rememberOrderPaymentMethod(
  orderId: string,
  method: StorePaymentMethod,
): void {
  const id = orderId.trim();
  if (!id) return;
  sessionStorage.setItem(`${ORDER_PAYMENT_METHOD_PREFIX}${id}`, method);
}

export function readRememberedOrderPaymentMethod(
  orderId: string,
): StorePaymentMethod | null {
  const id = orderId.trim();
  if (!id) return null;
  return parsePaymentMethod(
    sessionStorage.getItem(`${ORDER_PAYMENT_METHOD_PREFIX}${id}`),
  );
}

export function paymentMethodFromSearch(search: string): StorePaymentMethod | null {
  const q = search.startsWith("?") ? search.slice(1) : search;
  return parsePaymentMethod(new URLSearchParams(q).get("pay"));
}
