import { useEffect, useState, type FormEvent } from "react";
import { Link, useLocation, useSearch } from "wouter";
import { cn } from "../cn.js";
import {
  fetchCart,
  isApiError,
  isNotFoundError,
  placeOrder,
  type CartLine,
  type PlaceOrderBody,
} from "../api.js";
import {
  clearBuyNowCheckout,
  isBuyNowSearch,
  readBuyNowCheckout,
} from "../buy-now-checkout.js";
import { cartHasTakenPoolNumbers } from "../cart-pool-conflict.js";
import { displayTitle } from "../catalog-helpers.js";
import { useAuth } from "../auth-context.js";
import { useCart } from "../cart-context.js";
import {
  formatPriceUsd,
  toastTextForBadRequest,
  zhHant,
} from "../locale/zh-Hant.js";
import { useDocumentMeta } from "../document-meta.js";
import { PageLoadingSkeleton } from "../components/PageLoadingSkeleton.js";
import { PAGE_META } from "../page-meta.js";
import { SfOutletPicker } from "../components/SfOutletPicker.js";
import { tryToastBadRequest } from "../notify-bad-request.js";
import {
  rememberOrderPaymentMethod,
  type StorePaymentMethod,
} from "../payment-method.js";
import { sfOutletToShipAddress, type SfOutlet } from "../sf-outlet.js";
import { useToast } from "../toast-context.js";

/** Checkout only ships to Hong Kong; locality fields fixed until multi-region shipping. */
const SHIP_COUNTRY_HK = "HK" as const;
const SHIP_LOCALITY_HK = "香港";

type ShipMode = "sf" | "manual";

function checkoutToggleClass(selected: boolean) {
  return cn(
    "inline-flex min-w-[12rem] flex-1 cursor-pointer items-center justify-center gap-2 rounded-md border px-[0.65rem] py-[0.55rem] font-inherit text-[0.9375rem] font-semibold leading-snug transition-colors duration-150",
    selected
      ? "border-[var(--accent)] bg-[var(--accent)] text-[#222222] hover:bg-[#d4b57d] hover:text-[#222222]"
      : "border-[var(--border)] bg-[var(--card)] text-[var(--fg)] hover:border-[color-mix(in_srgb,var(--accent)_38%,var(--border))] hover:text-[var(--accent)]",
  );
}

export function CheckoutPage() {
  useDocumentMeta(PAGE_META.checkout);
  const { showToast } = useToast();
  const [, setLocation] = useLocation();
  const search = useSearch();
  const buyNowCheckout = isBuyNowSearch(search);
  const { user } = useAuth();
  const persistentCart = useCart();
  const [buyNowCartId, setBuyNowCartId] = useState<string | null>(null);
  const [buyNowReturnPath, setBuyNowReturnPath] = useState("/");
  const [buyNowLines, setBuyNowLines] = useState<CartLine[]>([]);
  const [buyNowSubtotal, setBuyNowSubtotal] = useState(0);
  const [buyNowDiscountTotal, setBuyNowDiscountTotal] = useState(0);
  const [buyNowTotalDue, setBuyNowTotalDue] = useState(0);
  const [buyNowCouponCapExhausted, setBuyNowCouponCapExhausted] = useState(false);
  const [buyNowLoading, setBuyNowLoading] = useState(buyNowCheckout);
  const [buyNowError, setBuyNowError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formErr, setFormErr] = useState<string | null>(null);

  const cartId = buyNowCheckout ? buyNowCartId : persistentCart.cartId;
  const lines = buyNowCheckout ? buyNowLines : persistentCart.lines;
  const subtotal = buyNowCheckout ? buyNowSubtotal : persistentCart.subtotal;
  const discountTotal = buyNowCheckout
    ? buyNowDiscountTotal
    : persistentCart.discountTotal;
  const totalDue = buyNowCheckout ? buyNowTotalDue : persistentCart.totalDue;
  const couponCapExhausted = buyNowCheckout
    ? buyNowCouponCapExhausted
    : persistentCart.couponCapExhausted;
  const loading = buyNowCheckout ? buyNowLoading : persistentCart.loading;
  const error = buyNowCheckout ? buyNowError : persistentCart.error;
  const checkoutExitHref = buyNowCheckout ? buyNowReturnPath : "/cart";

  async function refreshCheckoutCart(opts?: { silent?: boolean }) {
    if (!buyNowCheckout) {
      await persistentCart.refreshCart(opts);
      return;
    }
    const session = readBuyNowCheckout();
    if (!session) {
      setBuyNowCartId(null);
      setBuyNowLines([]);
      setBuyNowLoading(false);
      return;
    }
    setBuyNowCartId(session.cartId);
    setBuyNowReturnPath(session.returnPath);
    if (!opts?.silent) setBuyNowLoading(true);
    setBuyNowError(null);
    try {
      const data = await fetchCart(session.cartId);
      setBuyNowLines(data.items);
      setBuyNowSubtotal(data.pricing.merchandiseSubtotal);
      setBuyNowDiscountTotal(data.pricing.discountTotal);
      setBuyNowTotalDue(data.pricing.totalDue);
      setBuyNowCouponCapExhausted(data.pricing.couponCapExhausted ?? false);
    } catch (e) {
      if (isNotFoundError(e)) {
        clearBuyNowCheckout();
        setBuyNowCartId(null);
        setBuyNowLines([]);
        setBuyNowError(null);
      } else if (tryToastBadRequest(e, showToast)) {
        setBuyNowError(null);
      } else {
        setBuyNowError(
          e instanceof Error ? e.message : zhHant.errCartLoadFailed,
        );
      }
    } finally {
      if (!opts?.silent) setBuyNowLoading(false);
    }
  }

  const [email, setEmail] = useState("");
  const [shipRecipientName, setShipRecipientName] = useState("");
  const [shipPhone, setShipPhone] = useState("");
  const [shipAddressLine1, setShipAddressLine1] = useState("");
  const [shipAddressLine2, setShipAddressLine2] = useState("");
  const [shipMode, setShipMode] = useState<ShipMode>("sf");
  const [sfOutlet, setSfOutlet] = useState<SfOutlet | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<StorePaymentMethod>("fps");

  useEffect(() => {
    if (!buyNowCheckout) return;
    void refreshCheckoutCart();
    // Load the isolated buy-now cart when this checkout mode starts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [buyNowCheckout]);

  useEffect(() => {
    if (loading || error) return;
    if (!cartId || lines.length === 0) {
      setLocation(checkoutExitHref);
      return;
    }
    if (cartHasTakenPoolNumbers(lines)) {
      setLocation(checkoutExitHref);
    }
  }, [loading, error, cartId, lines, setLocation, checkoutExitHref]);

  useEffect(() => {
    if (user?.email && email === "") {
      setEmail(user.email);
    }
  }, [user?.email, email]);

  useEffect(() => {
    if (!user) return;
    setShipRecipientName((p) => p || user.defaultShipRecipientName?.trim() || "");
    setShipPhone((p) => p || user.defaultShipPhone?.trim() || "");
    setShipAddressLine1((p) => p || user.defaultShipAddressLine1?.trim() || "");
    setShipAddressLine2((p) => p || user.defaultShipAddressLine2?.trim() || "");
  }, [
    user?.id,
    user?.defaultShipRecipientName,
    user?.defaultShipPhone,
    user?.defaultShipAddressLine1,
    user?.defaultShipAddressLine2,
  ]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!cartId || lines.length === 0) return;
    if (lines.some((l) => l.catalog.soldOut)) {
      setFormErr(zhHant.checkoutSoldOutBlocked);
      return;
    }
    if (cartHasTakenPoolNumbers(lines)) {
      setFormErr(zhHant.checkoutPoolNumberTakenBlocked);
      void refreshCheckoutCart({ silent: true });
      return;
    }
    setFormErr(null);
    const trimmedName = shipRecipientName.trim();
    if (!trimmedName) {
      setFormErr(zhHant.checkoutNameRequired);
      return;
    }
    const trimmedPhone = shipPhone.trim();
    if (!trimmedPhone) {
      setFormErr(zhHant.checkoutPhoneRequired);
      return;
    }
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setFormErr(zhHant.checkoutEmailRequired);
      return;
    }
    let shipLine1: string;
    let shipLine2: string | undefined;
    if (shipMode === "sf") {
      if (!sfOutlet) {
        setFormErr(zhHant.checkoutSfOutletRequired);
        return;
      }
      const mapped = sfOutletToShipAddress(sfOutlet);
      shipLine1 = mapped.shipAddressLine1;
      shipLine2 = mapped.shipAddressLine2;
    } else {
      const trimmedLine1 = shipAddressLine1.trim();
      if (!trimmedLine1) {
        setFormErr(zhHant.checkoutAddressRequired);
        return;
      }
      shipLine1 = trimmedLine1;
      shipLine2 = shipAddressLine2.trim() || undefined;
    }
    setSubmitting(true);
    try {
      const body: PlaceOrderBody = {
        cartId,
        email: trimmedEmail,
        shipRecipientName: trimmedName,
        shipPhone: trimmedPhone,
        shipAddressLine1: shipLine1,
        shipAddressLine2: shipLine2,
        shipCity: SHIP_LOCALITY_HK,
        shipRegion: SHIP_LOCALITY_HK,
        shipCountry: SHIP_COUNTRY_HK,
      };
      const res = await placeOrder(body);
      if (buyNowCheckout) clearBuyNowCheckout();
      rememberOrderPaymentMethod(res.orderId, paymentMethod);
      await persistentCart.refreshCart();
      setLocation(
        `/order/${encodeURIComponent(res.orderId)}?pay=${paymentMethod}`,
      );
    } catch (err) {
      if (tryToastBadRequest(err, showToast)) {
        /* toast shown */
      } else if (
        isApiError(err) &&
        err.status === 404 &&
        err.message === "cart not found"
      ) {
        setFormErr(zhHant.apiErrorCartNotFound);
      } else if (isApiError(err) && err.status === 409) {
        /* Worker uses 409 for pool conflicts and coupon cap; map body like 400. */
        void refreshCheckoutCart({ silent: true });
        setFormErr(toastTextForBadRequest(err.message));
      } else if (isApiError(err) && err.status === 400) {
        setFormErr(toastTextForBadRequest(err.message));
      } else {
        setFormErr(
          err instanceof Error ? err.message : zhHant.checkoutPlaceFailed,
        );
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (error) {
    return (
      <div className="cursor-default select-none caret-transparent [-webkit-user-select:none] [&_.error]:select-text [&_a]:cursor-pointer [&_button]:cursor-pointer">
        <h1 className="m-0 mb-3 select-text text-[2rem] font-medium tracking-[0.03em] [-webkit-user-select:text] md:text-[2.35rem]">
          {zhHant.checkoutTitle}
        </h1>
        <p className="error select-text text-[var(--err)] [-webkit-user-select:text]">
          {error}
        </p>
        <Link
          href={checkoutExitHref}
          className="mb-4 mt-0 inline-block cursor-pointer select-text text-[var(--muted)] no-underline [-webkit-user-select:text]"
        >
          ← {buyNowCheckout ? zhHant.backToProduct : zhHant.navCart}
        </Link>
      </div>
    );
  }

  if (loading || !cartId || lines.length === 0) {
    return <PageLoadingSkeleton variant="checkout" />;
  }

  if (cartHasTakenPoolNumbers(lines)) {
    return <PageLoadingSkeleton variant="checkout" />;
  }

  const hasSoldOut = lines.some((l) => l.catalog.soldOut);

  const fieldLabel = "mb-[0.35rem] block cursor-pointer text-sm font-semibold";
  const fieldInput =
    "w-full rounded-lg border border-[var(--border)] bg-[var(--card)] px-[0.65rem] py-2 font-inherit text-base text-[var(--fg)] placeholder:text-[var(--muted)] read-only:cursor-default read-only:text-[var(--muted)]";

  return (
    <div className="cursor-default select-none caret-transparent [-webkit-user-select:none] [&_.error]:select-text [&_a]:cursor-pointer [&_button]:cursor-pointer [&_input]:cursor-text [&_input]:select-text [&_input]:caret-auto [&_label]:cursor-pointer [&_textarea]:cursor-text [&_textarea]:select-text [&_textarea]:caret-auto">
      <h1 className="m-0 mb-6 select-text text-[2rem] font-medium tracking-[0.03em] [-webkit-user-select:text] md:text-[2.35rem]">
        {zhHant.checkoutTitle}
      </h1>
      {user ? (
        <p className="-mt-2 mb-6 max-w-[42rem] text-sm text-[var(--muted)]">
          {zhHant.checkoutSavedAddressHint}
        </p>
      ) : null}

      <div className="grid items-start gap-x-8 gap-y-6 min-[880px]:grid-cols-[minmax(0,1fr)_minmax(20rem,26rem)]">
        <div className="min-w-0 min-[880px]:col-start-1 min-[880px]:row-start-1">
          {hasSoldOut && (
            <p
              className="mb-3 select-text text-[var(--err)] [-webkit-user-select:text]"
              role="alert"
            >
              {zhHant.checkoutSoldOutBlocked}{" "}
              <Link
                href={checkoutExitHref}
                className="font-semibold text-inherit underline"
              >
                {buyNowCheckout ? zhHant.backToProduct : zhHant.navCart}
              </Link>
            </p>
          )}
          {formErr && (
            <p className="select-text text-[var(--err)] [-webkit-user-select:text]">
              {formErr}
            </p>
          )}

          <form
            id="checkout-form"
            className="grid max-w-[28rem] gap-4"
            onSubmit={(e) => void onSubmit(e)}
          >
            <fieldset className="m-0 min-w-0 border-none p-0">
              <legend className="mb-[0.45rem] block p-0 text-sm font-semibold">
                {zhHant.checkoutPaymentMethod}
              </legend>
              <div
                className="flex flex-wrap gap-2"
                role="group"
                aria-label={zhHant.checkoutPaymentMethod}
              >
                <button
                  type="button"
                  className={checkoutToggleClass(paymentMethod === "fps")}
                  aria-pressed={paymentMethod === "fps"}
                  onClick={() => setPaymentMethod("fps")}
                >
                  <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-sm bg-white">
                    <img
                      src="/payment-fps.png"
                      alt=""
                      className="h-6 w-6 object-contain"
                    />
                  </span>
                  {zhHant.orderPaymentMethodFps}
                </button>
                <button
                  type="button"
                  className={checkoutToggleClass(paymentMethod === "payme")}
                  aria-pressed={paymentMethod === "payme"}
                  onClick={() => setPaymentMethod("payme")}
                >
                  <img
                    src="/payment-payme.png"
                    alt=""
                    className="h-7 w-7 shrink-0 rounded-sm object-cover"
                  />
                  {zhHant.orderPaymentMethodPayme}
                </button>
              </div>
            </fieldset>

            <div className="min-w-0">
              <label className={fieldLabel} htmlFor="co-name">
                {zhHant.checkoutShipName}
              </label>
              <input
                className={fieldInput}
                id="co-name"
                name="shipRecipientName"
                type="text"
                autoComplete="name"
                value={shipRecipientName}
                onChange={(e) => setShipRecipientName(e.target.value)}
                required
                maxLength={255}
              />
            </div>
            <div className="min-w-0">
              <label className={fieldLabel} htmlFor="co-phone">
                {zhHant.checkoutShipPhone}
              </label>
              <input
                className={fieldInput}
                id="co-phone"
                name="shipPhone"
                type="tel"
                autoComplete="tel"
                value={shipPhone}
                onChange={(e) => setShipPhone(e.target.value)}
                required
                maxLength={32}
              />
            </div>
            <div className="min-w-0">
              <label className={fieldLabel} htmlFor="co-email">
                {zhHant.checkoutEmail}
              </label>
              <input
                className={fieldInput}
                id="co-email"
                name="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onBlur={(e) => setEmail(e.target.value.trim())}
                required
                aria-required={true}
                maxLength={320}
              />
            </div>

            <fieldset className="m-0 min-w-0 border-none p-0">
              <legend className="mb-[0.45rem] block p-0 text-sm font-semibold">
                {zhHant.checkoutShipMethod}
              </legend>
              <div
                className="flex flex-wrap gap-2"
                role="group"
                aria-label={zhHant.checkoutShipMethod}
              >
                <button
                  type="button"
                  className={checkoutToggleClass(shipMode === "sf")}
                  aria-pressed={shipMode === "sf"}
                  onClick={() => {
                    setShipMode("sf");
                    setShipAddressLine1("");
                    setShipAddressLine2("");
                  }}
                >
                  {zhHant.checkoutShipModeSf}
                </button>
                <button
                  type="button"
                  className={checkoutToggleClass(shipMode === "manual")}
                  aria-pressed={shipMode === "manual"}
                  onClick={() => {
                    setShipMode("manual");
                    setSfOutlet(null);
                  }}
                >
                  {zhHant.checkoutShipModeManual}
                </button>
              </div>
              <p className="mt-[0.55rem] select-text text-sm leading-normal text-[var(--muted)] [-webkit-user-select:text]">
                {zhHant.checkoutShipModeHint}
              </p>
            </fieldset>

            {shipMode === "manual" && (
              <div className="min-w-0">
                <label className={fieldLabel} htmlFor="co-country">
                  {zhHant.checkoutShipCountry}
                </label>
                <input
                  className={fieldInput}
                  id="co-country"
                  name="shipCountry"
                  type="text"
                  readOnly
                  required
                  aria-readonly="true"
                  value={zhHant.checkoutShipCountryHongKongDisplay}
                />
              </div>
            )}

            {shipMode === "sf" ? (
              <SfOutletPicker value={sfOutlet} onChange={setSfOutlet} />
            ) : (
              <>
                <div className="min-w-0">
                  <label className={fieldLabel} htmlFor="co-line1">
                    {zhHant.checkoutShipLine1}
                  </label>
                  <input
                    className={fieldInput}
                    id="co-line1"
                    name="shipAddressLine1"
                    type="text"
                    autoComplete="street-address"
                    value={shipAddressLine1}
                    onChange={(e) => setShipAddressLine1(e.target.value)}
                    required
                    maxLength={255}
                  />
                </div>
                <div className="min-w-0">
                  <label className={fieldLabel} htmlFor="co-line2">
                    {zhHant.checkoutShipLine2}
                  </label>
                  <input
                    className={fieldInput}
                    id="co-line2"
                    name="shipAddressLine2"
                    type="text"
                    autoComplete="address-line2"
                    value={shipAddressLine2}
                    onChange={(e) => setShipAddressLine2(e.target.value)}
                    maxLength={255}
                  />
                </div>
              </>
            )}
          </form>
        </div>

        <aside
          className="min-w-0 min-[880px]:col-start-2 min-[880px]:row-span-2 min-[880px]:row-start-1"
          aria-label={zhHant.checkoutOrderPreview}
        >
          <div className="overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--card)] px-[1.15rem] py-4">
            <p className="m-0 mb-2 select-text text-sm text-[var(--muted)] [-webkit-user-select:text]">
              {zhHant.checkoutOrderPreview}
            </p>
            <ul className="m-0 mt-2 list-none p-0 text-[0.9375rem]">
              {lines.map((l) => (
                <li
                  key={l.lineId}
                  className="flex justify-between gap-3 border-b border-[var(--border)] py-[0.35rem] last:border-b-0"
                >
                  <span className="max-w-[60%] select-text [-webkit-user-select:text]">
                    <span className="block leading-snug">
                      {displayTitle(l.catalog)}
                    </span>
                    {l.poolNumber != null && (
                      <span className="mt-[0.25rem] block text-sm leading-snug text-[var(--accent)]">
                        {zhHant.productPoolSelected(l.poolNumber)}
                      </span>
                    )}
                  </span>
                  <span className="shrink-0 select-text text-[var(--muted)] [-webkit-user-select:text]">
                    ×{l.quantity} ·{" "}
                    {formatPriceUsd(l.quantity * l.catalog.listPrice)}
                  </span>
                </li>
              ))}
            </ul>
            {couponCapExhausted && (
              <p
                className="mb-2 mt-2 select-text text-sm text-[var(--err)] [-webkit-user-select:text]"
                role="status"
              >
                {zhHant.cartCouponCapExhausted}
              </p>
            )}
            <div className="mb-0 mt-[0.85rem] space-y-[0.35rem] border-t border-[var(--border)] pt-3">
              <p className="m-0 flex items-baseline justify-between font-semibold">
                <span className="select-text [-webkit-user-select:text]">
                  {zhHant.cartSubtotal}
                </span>
                <strong className="select-text [-webkit-user-select:text]">
                  {formatPriceUsd(subtotal)}
                </strong>
              </p>
              {discountTotal > 0 && (
                <p className="m-0 flex items-baseline justify-between text-[0.9375rem] font-semibold text-[var(--muted)]">
                  <span className="select-text [-webkit-user-select:text]">
                    {zhHant.cartDiscount}
                  </span>
                  <span className="select-text [-webkit-user-select:text]">
                    −{formatPriceUsd(discountTotal)}
                  </span>
                </p>
              )}
              <p className="m-0 flex items-baseline justify-between border-t border-[var(--border)] pt-[0.35rem] text-base font-semibold">
                <span className="select-text [-webkit-user-select:text]">
                  {zhHant.cartTotalDue}
                </span>
                <strong className="select-text text-[var(--accent)] [-webkit-user-select:text]">
                  {formatPriceUsd(totalDue)}
                </strong>
              </p>
            </div>
            <button
              type="submit"
              form="checkout-form"
              className="mt-4 w-full max-w-full cursor-pointer rounded-md border border-[var(--accent)] bg-[var(--accent)] px-[0.85rem] py-2.5 text-[0.8rem] font-semibold uppercase tracking-[0.14em] text-[#222222] transition-colors duration-200 hover:bg-[#d4b57d] disabled:cursor-not-allowed disabled:opacity-50"
              disabled={submitting || hasSoldOut}
              title={hasSoldOut ? zhHant.checkoutSoldOutBlocked : undefined}
            >
              {submitting ? zhHant.checkoutSubmitting : zhHant.checkoutSubmit}
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
