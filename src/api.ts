const debugApi =
  import.meta.env.DEV ||
  import.meta.env.VITE_DEBUG_API === "1" ||
  import.meta.env.VITE_DEBUG_API === "true";

function logApi(method: string, url: string) {
  if (debugApi) console.debug(`[api] ${method}`, url);
}

function apiPath(path: string) {
  const prefix = (import.meta.env.VITE_API_URL ?? "").replace(/\/$/, "");
  // When set, always use it (local dev can hit the deployed worker; prod Pages build must set this).
  if (prefix) return `${prefix}${path}`;
  // Dev without VITE_API_URL: same-origin /api → Vite proxy (see vite.config.ts).
  return path;
}

/** Sends session cookies for Google SSO and cart claim (`credentials: include`). */
function fetchApi(url: string, init?: RequestInit): Promise<Response> {
  return fetch(url, { credentials: "include", ...init });
}

export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export function isApiError(e: unknown): e is ApiError {
  return e instanceof ApiError;
}

/** Mirrors store-worker `buildCatalogListItem` / catalog JSON. */
export type CatalogListItem = {
  productId: string;
  /** ISO timestamp; used by `/api/catalog` cursor pagination. */
  createdAt: string;
  slug: string;
  title: string;
  description: string | null;
  listPrice: number;
  /** Optional “was” price; storefront shows strikethrough when higher than `listPrice`. */
  compareAtPrice?: number | null;
  /** Mirrors store-worker: not purchasable (listed after in-stock items). */
  soldOut: boolean;
  /** Hide price and block add-to-cart; WhatsApp inquiry instead. */
  askForPrice?: boolean;
  hideQuantity: boolean;
  /** Omitted when `hideQuantity` is true. */
  availableQuantity?: number;
  productType: string;
  condition: string | null;
  psaId: string | null;
  imageUrls: string[] | null;
  card: {
    id: number;
    name: string;
    collection: string | null;
    image: string | null;
    largeImage: string | null;
    rare: string | null;
  } | null;
  pool: {
    poolSize: number;
    soldNumbers: number[];
  } | null;
  /**
   * ISO scheduled release for `card_pool` (`metadata.releaseAt`), else null/omitted.
   * Purchase blocked until this time; UI may show a countdown.
   */
  releaseAt?: string | null;
  /**
   * From `metadata.hideInList`. List/search omit these; detail may still return true.
   */
  hideInList?: boolean;
};

/** Cart line payload mirrors `GET /api/carts/:id` catalog entries. */
export type CartCatalogItem = CatalogListItem;

export type CartLine = {
  lineId: string;
  quantity: number;
  poolNumber: number | null;
  catalog: CartCatalogItem;
};

/** Mirrors store-worker GET `/api/carts/:cartId` `pricing` field. */
export type CartPricing = {
  merchandiseSubtotal: number;
  discountTotal: number;
  totalDue: number;
  couponCode: string | null;
  couponCapExhausted?: boolean;
};

export type CartResponse = {
  cartId: string;
  items: CartLine[];
  pricing: CartPricing;
};

export async function readApiErrorMessage(res: Response): Promise<string> {
  try {
    const j: unknown = await res.json();
    if (j && typeof j === "object") {
      if ("error" in j) {
        const err = (j as { error: unknown }).error;
        if (typeof err === "string") return err;
        if (err && typeof err === "object") return JSON.stringify(err);
      }
      if ("message" in j) {
        const msg = (j as { message: unknown }).message;
        if (typeof msg === "string" && msg.trim()) return msg;
      }
    }
  } catch {
    /* ignore */
  }
  return `request failed (${res.status})`;
}

async function throwIfNotOk(res: Response): Promise<void> {
  if (res.ok) return;
  throw new ApiError(await readApiErrorMessage(res), res.status);
}

export function isNotFoundError(e: unknown): boolean {
  return isApiError(e) && e.status === 404;
}

export type CatalogResponse = {
  items: CatalogListItem[];
  nextCursor: string | null;
};

export async function fetchCatalog(params: {
  limit?: number;
  cursor?: string;
  /** When set, passed as `productType` (store-worker may filter server-side). */
  productType?: string;
  /** `date_asc` | `date_desc` | `price_asc` | `price_desc` */
  sort?: string;
  /** `in_stock` → store-worker `availability=in_stock` (purchasable only). */
  availability?: "all" | "in_stock";
  highlight?: boolean; // get items by each productType
}): Promise<CatalogResponse> {
  const u = new URL("/api/catalog", window.location.origin);
  if (params.limit) u.searchParams.set("limit", String(params.limit));
  if (params.cursor) u.searchParams.set("cursor", params.cursor);
  if (params.productType)
    u.searchParams.set("productType", params.productType);
  if (params.sort) u.searchParams.set("sort", params.sort);
  if (params.availability === "in_stock")
    u.searchParams.set("availability", "in_stock");
  if (params.highlight) u.searchParams.set("highlight", "true");
  const url = apiPath(u.pathname + u.search);
  logApi("GET", url);
  const res = await fetchApi(url);
  await throwIfNotOk(res);
  return res.json() as Promise<CatalogResponse>;
}

/** Keyword search; mirrors `GET /api/catalog/search` (store-worker). */
export async function fetchCatalogSearch(params: {
  q: string;
  limit?: number;
  cursor?: string;
  availability?: "all" | "in_stock";
}): Promise<CatalogResponse> {
  const u = new URL("/api/catalog/search", window.location.origin);
  u.searchParams.set("q", params.q);
  if (params.limit) u.searchParams.set("limit", String(params.limit));
  if (params.cursor) u.searchParams.set("cursor", params.cursor);
  if (params.availability === "in_stock")
    u.searchParams.set("availability", "in_stock");
  const url = apiPath(u.pathname + u.search);
  logApi("GET", url);
  const res = await fetchApi(url);
  await throwIfNotOk(res);
  return res.json() as Promise<CatalogResponse>;
}

/** Resolves by URL slug or legacy product UUID (`GET /api/catalog/item/:idOrSlug`). */
export async function fetchCatalogItem(slugOrId: string): Promise<CatalogListItem> {
  const path = `/api/catalog/item/${encodeURIComponent(slugOrId)}`;
  const url = apiPath(path);
  logApi("GET", url);
  const res = await fetchApi(url);
  await throwIfNotOk(res);
  return res.json() as Promise<CatalogListItem>;
}

export async function createCart(opts?: {
  buyNow?: boolean;
}): Promise<{ cartId: string }> {
  const path = "/api/carts";
  const url = apiPath(path);
  logApi("POST", url);
  const res = await fetchApi(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(opts?.buyNow ? { buyNow: true } : {}),
  });
  await throwIfNotOk(res);
  return res.json() as Promise<{ cartId: string }>;
}

export async function addCartItem(
  cartId: string,
  body: { productId: string; quantity?: number; poolNumber?: number },
): Promise<void> {
  const path = `/api/carts/${cartId}/items`;
  const url = apiPath(path);
  logApi("POST", url);
  const res = await fetchApi(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  await throwIfNotOk(res);
}

export async function fetchCart(cartId: string): Promise<CartResponse> {
  const path = `/api/carts/${encodeURIComponent(cartId)}`;
  const url = apiPath(path);
  logApi("GET", url);
  const res = await fetchApi(url);
  await throwIfNotOk(res);
  const raw = (await res.json()) as Partial<CartResponse>;
  const items = raw.items ?? [];
  const ms = items.reduce(
    (s, line) => s + line.quantity * line.catalog.listPrice,
    0,
  );
  const pricing: CartPricing =
    raw.pricing ??
    ({
      merchandiseSubtotal: ms,
      discountTotal: 0,
      totalDue: ms,
      couponCode: null,
    } satisfies CartPricing);
  return { cartId: raw.cartId!, items, pricing };
}

export async function applyCartCoupon(
  cartId: string,
  body: { code: string },
): Promise<CartResponse> {
  const path = `/api/carts/${encodeURIComponent(cartId)}/coupon`;
  const url = apiPath(path);
  logApi("POST", url);
  const res = await fetchApi(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  await throwIfNotOk(res);
  const raw = (await res.json()) as Partial<CartResponse>;
  const items = raw.items ?? [];
  const ms = items.reduce(
    (s, line) => s + line.quantity * line.catalog.listPrice,
    0,
  );
  const pricing: CartPricing =
    raw.pricing ??
    ({
      merchandiseSubtotal: ms,
      discountTotal: 0,
      totalDue: ms,
      couponCode: null,
    } satisfies CartPricing);
  return { cartId: raw.cartId!, items, pricing };
}

export async function removeCartCoupon(cartId: string): Promise<CartResponse> {
  const path = `/api/carts/${encodeURIComponent(cartId)}/coupon`;
  const url = apiPath(path);
  logApi("DELETE", url);
  const res = await fetchApi(url, { method: "DELETE" });
  await throwIfNotOk(res);
  const raw = (await res.json()) as Partial<CartResponse>;
  const items = raw.items ?? [];
  const ms = items.reduce(
    (s, line) => s + line.quantity * line.catalog.listPrice,
    0,
  );
  const pricing: CartPricing =
    raw.pricing ??
    ({
      merchandiseSubtotal: ms,
      discountTotal: 0,
      totalDue: ms,
      couponCode: null,
    } satisfies CartPricing);
  return { cartId: raw.cartId!, items, pricing };
}

export async function patchCartLineQuantity(
  cartId: string,
  lineId: string,
  quantity: number,
): Promise<void> {
  const path = `/api/carts/${encodeURIComponent(cartId)}/items/${encodeURIComponent(lineId)}`;
  const url = apiPath(path);
  logApi("PATCH", url);
  const res = await fetchApi(url, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ quantity }),
  });
  await throwIfNotOk(res);
}

export async function deleteCartLine(
  cartId: string,
  lineId: string,
): Promise<void> {
  const path = `/api/carts/${encodeURIComponent(cartId)}/items/${encodeURIComponent(lineId)}`;
  const url = apiPath(path);
  logApi("DELETE", url);
  const res = await fetchApi(url, { method: "DELETE" });
  await throwIfNotOk(res);
}

export type PlaceOrderBody = {
  cartId: string;
  email?: string;
  shipRecipientName?: string;
  shipPhone: string;
  shipAddressLine1?: string;
  shipAddressLine2?: string;
  shipCity?: string;
  shipRegion?: string;
  shipPostalCode?: string;
  shipCountry?: string;
};

export type PlaceOrderResponse = {
  orderId: string;
  status: string;
  reservationExpiresAt: string;
};

export async function placeOrder(body: PlaceOrderBody): Promise<PlaceOrderResponse> {
  const path = "/api/orders";
  const url = apiPath(path);
  logApi("POST", url);
  const res = await fetchApi(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  await throwIfNotOk(res);
  return res.json() as Promise<PlaceOrderResponse>;
}

export type OrderLineItem = {
  productId: string;
  slug: string;
  title: string;
  quantity: number;
  unitPrice: number;
  poolNumber?: number | null;
};

export type OrderDetailResponse = {
  orderId: string;
  status: string;
  email: string | null;
  shipRecipientName: string | null;
  shipPhone: string | null;
  shipAddressLine1: string | null;
  shipAddressLine2: string | null;
  shipCity: string | null;
  shipRegion: string | null;
  shipPostalCode: string | null;
  shipCountry: string | null;
  /** Set when staff records carrier (e.g. SF Express). */
  shipCarrier: string | null;
  /** Waybill / tracking number when shipped. */
  shipTrackingNumber: string | null;
  createdAt: string;
  reservationExpiresAt: string | null;
  merchandiseSubtotal?: number;
  discountTotal?: number;
  totalDue?: number;
  couponCode?: string | null;
  items: OrderLineItem[];
};

export async function fetchOrder(orderId: string): Promise<OrderDetailResponse> {
  const path = `/api/orders/${encodeURIComponent(orderId)}`;
  const url = apiPath(path);
  logApi("GET", url);
  const res = await fetchApi(url);
  await throwIfNotOk(res);
  return res.json() as Promise<OrderDetailResponse>;
}

export type LookupOrdersByEmailResponse = {
  ok: true;
  message: string;
};

/** POST `/api/orders/lookup-by-email` — sends matching order ids to the email (worker). */
export async function lookupOrdersByEmail(
  email: string,
): Promise<LookupOrdersByEmailResponse> {
  const path = "/api/orders/lookup-by-email";
  const url = apiPath(path);
  logApi("POST", url);
  const res = await fetchApi(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email }),
  });
  await throwIfNotOk(res);
  return res.json() as Promise<LookupOrdersByEmailResponse>;
}

export type PaymentSubmittedResponse = {
  orderId: string;
  status: string;
  reservationExpiresAt: string | null;
};

export async function submitPaymentSubmitted(
  orderId: string,
): Promise<PaymentSubmittedResponse> {
  const path = `/api/orders/${encodeURIComponent(orderId)}/payment-submitted`;
  const url = apiPath(path);
  logApi("POST", url);
  const res = await fetchApi(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{}",
  });
  await throwIfNotOk(res);
  return res.json() as Promise<PaymentSubmittedResponse>;
}

export type SessionUser = {
  id: string;
  email: string;
  name: string | null;
  avatarUrl: string | null;
  defaultShipRecipientName: string | null;
  defaultShipPhone: string | null;
  defaultShipAddressLine1: string | null;
  defaultShipAddressLine2: string | null;
  defaultShipCity: string | null;
  defaultShipRegion: string | null;
  defaultShipPostalCode: string | null;
  defaultShipCountry: string | null;
};

export type DefaultShippingPatch = {
  defaultShipRecipientName: string;
  defaultShipPhone: string;
  defaultShipAddressLine1: string;
  defaultShipAddressLine2?: string | null;
  defaultShipCity: string;
  defaultShipRegion: string;
  defaultShipPostalCode?: string | null;
  defaultShipCountry: string;
};

/** GET `/api/me` — 200 with `null` when not signed in (legacy workers may still 401). */
export async function fetchSessionUser(): Promise<SessionUser | null> {
  const url = apiPath("/api/me");
  logApi("GET", url);
  const res = await fetchApi(url);
  if (res.status === 401) return null;
  await throwIfNotOk(res);
  const data = (await res.json()) as SessionUser | null;
  return data ?? null;
}

/** PATCH `/api/me/default-shipping` — returns updated profile. */
export async function patchDefaultShippingAddress(
  body: DefaultShippingPatch,
): Promise<SessionUser> {
  const url = apiPath("/api/me/default-shipping");
  logApi("PATCH", url);
  const res = await fetchApi(url, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  await throwIfNotOk(res);
  return res.json() as Promise<SessionUser>;
}

export async function logoutSession(): Promise<void> {
  const url = apiPath("/api/auth/logout");
  logApi("POST", url);
  const res = await fetchApi(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{}",
  });
  await throwIfNotOk(res);
}

/** Browser navigates to worker OAuth start (full page redirect). */
export function getGoogleAuthStartUrl(nextPath?: string): string {
  const path =
    nextPath != null && nextPath.startsWith("/")
      ? `/api/auth/google?next=${encodeURIComponent(nextPath)}`
      : "/api/auth/google";
  return apiPath(path);
}

export type MyOrderSummary = {
  orderId: string;
  status: string;
  email: string | null;
  createdAt: string;
  totalDue: number | null;
  merchandiseSubtotal: number | null;
  discountTotal: number | null;
};

export type MyOrdersResponse = {
  orders: MyOrderSummary[];
};

export async function fetchMyOrders(): Promise<MyOrdersResponse> {
  const url = apiPath("/api/orders/mine");
  logApi("GET", url);
  const res = await fetchApi(url);
  await throwIfNotOk(res);
  return res.json() as Promise<MyOrdersResponse>;
}

export async function claimCart(cartId: string): Promise<{ cartId: string }> {
  const url = apiPath(`/api/carts/${encodeURIComponent(cartId)}/claim`);
  logApi("POST", url);
  const res = await fetchApi(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{}",
  });
  await throwIfNotOk(res);
  return res.json() as Promise<{ cartId: string }>;
}

/** Guest grading lookup (`sf_grading_session` cookie). */
export type GradingSessionUser = {
  name: string;
};

export type GradingPublicCard = {
  id: number;
  description: string | null;
  status: string;
  grade: string | null;
  certNumber: string | null;
  sortOrder: number;
};

export type GradingPublicSubmission = {
  id: number;
  createdAt: string;
  paymentStatus: string;
  expectedCardCount: number | null;
  cardCount: number;
  /** Per-card basic grading fee (HKD); from submission or batch initial cost. */
  gradingCost: number | null;
  /** True when every card has a non-null price. */
  pricingComplete: boolean;
  /** Sum of card prices (HKD) when pricingComplete; otherwise null. */
  amountDue: number | null;
  /** Last 4 digits of registered phone — use as FPS/PayMe remark. */
  paymentMemoLast4: string | null;
  orderLabel: string | null;
  batchStatus: string | null;
  cards?: GradingPublicCard[];
};

export async function fetchGradingMe(): Promise<GradingSessionUser | null> {
  const url = apiPath("/api/grading/me");
  logApi("GET", url);
  const res = await fetchApi(url);
  await throwIfNotOk(res);
  const data = (await res.json()) as { user: GradingSessionUser | null };
  return data.user ?? null;
}

export async function loginGradingSession(body: {
  phone: string;
  password: string;
}): Promise<GradingSessionUser> {
  const url = apiPath("/api/grading/login");
  logApi("POST", url);
  const res = await fetchApi(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  await throwIfNotOk(res);
  return res.json() as Promise<GradingSessionUser>;
}

export async function logoutGradingSession(): Promise<void> {
  const url = apiPath("/api/grading/logout");
  logApi("POST", url);
  const res = await fetchApi(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{}",
  });
  await throwIfNotOk(res);
}

export async function fetchGradingSubmissions(): Promise<{
  submissions: GradingPublicSubmission[];
}> {
  const url = apiPath("/api/grading/submissions");
  logApi("GET", url);
  const res = await fetchApi(url);
  await throwIfNotOk(res);
  return res.json() as Promise<{ submissions: GradingPublicSubmission[] }>;
}

export async function fetchGradingSubmission(
  id: number,
): Promise<{ submission: GradingPublicSubmission }> {
  const url = apiPath(`/api/grading/submissions/${encodeURIComponent(String(id))}`);
  logApi("GET", url);
  const res = await fetchApi(url);
  await throwIfNotOk(res);
  return res.json() as Promise<{ submission: GradingPublicSubmission }>;
}

export async function submitGradingPaymentSubmitted(
  id: number,
): Promise<{ submission: GradingPublicSubmission }> {
  const url = apiPath(
    `/api/grading/submissions/${encodeURIComponent(String(id))}/payment-submitted`,
  );
  logApi("POST", url);
  const res = await fetchApi(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{}",
  });
  await throwIfNotOk(res);
  return res.json() as Promise<{ submission: GradingPublicSubmission }>;
}

export async function checkGradingPayment(
  id: number,
): Promise<{ submission: GradingPublicSubmission }> {
  const url = apiPath(
    `/api/grading/submissions/${encodeURIComponent(String(id))}/payment-check`,
  );
  logApi("POST", url);
  const res = await fetchApi(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{}",
  });
  await throwIfNotOk(res);
  return res.json() as Promise<{ submission: GradingPublicSubmission }>;
}
