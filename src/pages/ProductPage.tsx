import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { faDice } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import useEmblaCarousel from "embla-carousel-react";
import { Link, useLocation, useParams } from "wouter";
import {
  addCartItem,
  createCart,
  fetchCatalogItem,
  isApiError,
} from "../api.js";
import { useCart } from "../cart-context.js";
import {
  catalogMaxPurchaseQty,
  collectProductImageUrls,
  displayTitle,
  isCatalogItemReleased,
  showProductQtySelector,
} from "../catalog-helpers.js";
import { cn } from "../cn.js";
import {
  displayProductType,
  normalizeCatalogTypeFilter,
  zhHant,
} from "../locale/zh-Hant.js";
import { useDocumentMeta } from "../document-meta.js";
import { PAGE_META, productMeta } from "../page-meta.js";
import { ProductJsonLd } from "../product-schema.js";
import { PageLoadingSkeleton } from "../components/PageLoadingSkeleton.js";
import { AskForPriceWhatsAppButton } from "../components/AskForPriceWhatsAppButton.js";
import {
  availablePoolNumbers,
  PoolRandomPickDialog,
} from "../components/PoolRandomPickDialog.js";
import { ProductDescription } from "../components/ProductDescription.js";
import { ProductPrice } from "../components/ProductPrice.js";
import { ReleaseCountdown } from "../components/ReleaseCountdown.js";
import { startBuyNowCheckout } from "../buy-now-checkout.js";
import { tryToastBadRequest } from "../notify-bad-request.js";
import { TOAST_DURATION_SHORT_MS, useToast } from "../toast-context.js";
import { isCardPoolEnabled } from "../store-config.js";
import { useCountdown } from "../use-countdown.js";

function isProductSlugParam(raw: string | undefined): raw is string {
  return typeof raw === "string" && raw.trim().length > 0;
}

function ProductImageGallery({
  urls,
  soldOut,
  imageAlt,
  type,
}: {
  urls: string[];
  soldOut: boolean;
  imageAlt: string;
  type?: string;
}) {
  const [active, setActive] = useState(0);
  const [emblaRef, emblaApi] = useEmblaCarousel({
    align: "start",
    containScroll: "trimSnaps",
    dragFree: true,
  });

  const scrollThumbIntoView = useCallback(
    (i: number) => {
      if (!emblaApi) return;
      emblaApi.scrollTo(i);
    },
    [emblaApi],
  );

  useEffect(() => {
    if (!emblaApi) return;
    const onSelect = () => setActive(emblaApi.selectedScrollSnap());
    emblaApi.on("select", onSelect);
    return () => {
      emblaApi.off("select", onSelect);
    };
  }, [emblaApi]);

  useEffect(() => {
    scrollThumbIntoView(active);
  }, [active, scrollThumbIntoView]);

  const n = urls.length;
  const safeIndex = Math.min(Math.max(active, 0), Math.max(n - 1, 0));
  const src = urls[safeIndex];

  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);
  const lightboxCloseRef = useRef<HTMLButtonElement>(null);

  const openLightbox = useCallback(
    (atIndex?: number) => {
      if (n === 0) return;
      const i =
        typeof atIndex === "number"
          ? Math.min(Math.max(atIndex, 0), n - 1)
          : safeIndex;
      setLightboxIndex(i);
      setLightboxOpen(true);
    },
    [n, safeIndex],
  );

  const closeLightbox = useCallback(() => {
    setLightboxOpen(false);
  }, []);

  const lightboxGo = useCallback(
    (delta: number) => {
      if (n <= 1) return;
      setLightboxIndex((i) => (i + delta + n) % n);
    },
    [n],
  );

  useEffect(() => {
    if (!lightboxOpen) return;
    const t = window.setTimeout(() => lightboxCloseRef.current?.focus(), 0);
    return () => clearTimeout(t);
  }, [lightboxOpen]);

  useEffect(() => {
    if (!lightboxOpen) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        closeLightbox();
      } else if (e.key === "ArrowLeft" && n > 1) {
        e.preventDefault();
        lightboxGo(-1);
      } else if (e.key === "ArrowRight" && n > 1) {
        e.preventDefault();
        lightboxGo(1);
      }
    }
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [closeLightbox, lightboxGo, lightboxOpen, n]);

  function go(delta: number) {
    if (n <= 1) return;
    setActive((i) => (i + delta + n) % n);
  }

  const lightboxSrc = urls[lightboxIndex] ?? src;

  if (n === 0) {
    return (
      <div className="aspect-[3/4] max-h-[500px] w-full rounded-lg border border-dashed border-[var(--border)] bg-[var(--card)]" />
    );
  }

  return (
    <div
      className="flex flex-col gap-2"
      aria-label={zhHant.productImageGalleryAria}
    >
      <div className="relative overflow-hidden border border-[var(--border)] bg-[var(--media-bg)] max-md:-mx-5 max-md:w-[calc(100%+2.5rem)] max-md:rounded-none max-md:border-x-0 md:rounded-lg">
        <button
          type="button"
          className={cn(
            "relative block w-full cursor-zoom-in border-0 bg-transparent p-0 text-left outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--card)]",
            soldOut && "[&_img]:opacity-72 [&_img]:grayscale-[25%]",
          )}
          aria-label={zhHant.productImageOpenLightboxAria}
          onClick={() => openLightbox()}
        >
          <div
            className={cn(
              "relative isolate flex items-center justify-center md:min-h-[320px]",
              type === "card_pool" ? "max-md:min-h-0" : "min-h-[280px]",
            )}
          >
            {type === "booster_box" ? (
              <img
                src={src}
                alt={imageAlt}
                draggable={false}
                className="mx-auto block max-h-[350px] min-h-[260px] w-full max-w-full select-none object-contain md:max-h-[500px] md:min-h-[300px] scale-[1.33]"
              />
            ) : (
              <img
                src={src}
                alt={imageAlt}
                draggable={false}
                className={cn(
                  "mx-auto block w-full max-w-full select-none object-contain md:max-h-[500px] md:min-h-[300px]",
                  type === "card_pool"
                    ? "max-md:h-auto max-md:max-h-none max-md:min-h-0"
                    : "max-h-[350px] min-h-[260px]",
                )}
              />
            )}
          </div>
        </button>

        {n > 1 && (
          <>
            <button
              type="button"
              className="absolute left-1 top-1/2 z-[1] flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg border border-[var(--border)] bg-[color-mix(in_srgb,var(--card)_92%,transparent)] text-[var(--accent)] shadow-sm backdrop-blur-[2px] hover:bg-[color-mix(in_srgb,var(--accent)_12%,var(--card))] max-[480px]:h-8 max-[480px]:w-8"
              aria-label={zhHant.productImagePrev}
              onClick={(e) => {
                e.stopPropagation();
                go(-1);
              }}
            >
              <span aria-hidden className="text-lg leading-none">
                ‹
              </span>
            </button>
            <button
              type="button"
              className="absolute right-1 top-1/2 z-[1] flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg border border-[var(--border)] bg-[color-mix(in_srgb,var(--card)_92%,transparent)] text-[var(--accent)] shadow-sm backdrop-blur-[2px] hover:bg-[color-mix(in_srgb,var(--accent)_12%,var(--card))] max-[480px]:h-8 max-[480px]:w-8"
              aria-label={zhHant.productImageNext}
              onClick={(e) => {
                e.stopPropagation();
                go(1);
              }}
            >
              <span aria-hidden className="text-lg leading-none">
                ›
              </span>
            </button>
          </>
        )}
      </div>
      {n > 1 && (
        <div ref={emblaRef} className="overflow-hidden">
          <div className="flex touch-pan-y gap-2">
            {urls.map((u, i) => (
              <button
                key={u}
                type="button"
                className={cn(
                  "relative min-h-0 w-[4.5rem] shrink-0 cursor-pointer overflow-hidden rounded-lg border bg-[var(--card)] p-0 transition-[box-shadow,opacity] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]",
                  i === safeIndex
                    ? "border-[var(--accent)] ring-1 ring-[var(--accent)]"
                    : "border-[var(--border)] opacity-85 hover:opacity-100",
                  soldOut && "[&>img]:opacity-72 [&>img]:grayscale-[25%]",
                )}
                aria-label={zhHant.productImageThumbAria(i + 1, n)}
                aria-current={i === safeIndex ? "true" : undefined}
                onClick={() => setActive(i)}
              >
                <img
                  className="aspect-[3/4] h-16 w-full object-cover"
                  src={u}
                  alt=""
                />
              </button>
            ))}
          </div>
        </div>
      )}

      {lightboxOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/88 p-3 md:p-8"
            role="dialog"
            aria-modal="true"
            aria-label={zhHant.productImageLightboxTitle}
            onClick={closeLightbox}
          >
            <div
              className="relative flex max-h-[100dvh] max-w-[min(100vw,1600px)] flex-col items-center justify-center"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="rounded-lg bg-[#F3EEE4] p-2 shadow-lg md:p-4">
                <img
                  src={lightboxSrc}
                  alt={imageAlt}
                  className="max-h-[85dvh] w-auto max-w-full object-contain"
                  draggable={false}
                />
              </div>
              {n > 1 && (
                <p className="mt-3 text-center text-sm text-white/80">
                  {lightboxIndex + 1} / {n}
                </p>
              )}
            </div>

            <button
              ref={lightboxCloseRef}
              type="button"
              className="absolute right-3 top-3 z-[1] flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-white/35 bg-black/45 text-2xl leading-none text-white backdrop-blur-sm hover:bg-black/60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              aria-label={zhHant.productImageCloseLightbox}
              onClick={closeLightbox}
            >
              <span aria-hidden>×</span>
            </button>

            {n > 1 && (
              <>
                <button
                  type="button"
                  className="absolute left-2 top-1/2 z-[1] flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-white/35 bg-black/45 text-xl text-white backdrop-blur-sm hover:bg-black/60 max-[480px]:left-1 max-[480px]:h-10 max-[480px]:w-10"
                  aria-label={zhHant.productImagePrev}
                  onClick={(e) => {
                    e.stopPropagation();
                    lightboxGo(-1);
                  }}
                >
                  <span aria-hidden>‹</span>
                </button>
                <button
                  type="button"
                  className="absolute right-2 top-1/2 z-[1] flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-white/35 bg-black/45 text-xl text-white backdrop-blur-sm hover:bg-black/60 max-[480px]:right-1 max-[480px]:h-10 max-[480px]:w-10"
                  aria-label={zhHant.productImageNext}
                  onClick={(e) => {
                    e.stopPropagation();
                    lightboxGo(1);
                  }}
                >
                  <span aria-hidden>›</span>
                </button>
              </>
            )}
          </div>,
          document.body,
        )}
    </div>
  );
}

function digitsOnly(raw: string): string {
  return raw.replace(/\D/g, "");
}

function ProductQtySelector({
  value,
  max,
  disabled,
  onChange,
}: {
  value: number;
  max: number;
  disabled?: boolean;
  onChange: (next: number) => void;
}) {
  const [draft, setDraft] = useState(() => String(value));
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) {
      setDraft(String(value));
    }
  }, [value, focused]);

  function commitDraft(raw: string) {
    const digits = digitsOnly(raw);
    if (digits === "") {
      setDraft(String(value));
      return;
    }
    const parsed = Number.parseInt(digits, 10);
    if (!Number.isFinite(parsed)) {
      setDraft(String(value));
      return;
    }
    const q = Math.min(max, Math.max(1, parsed));
    onChange(q);
    setDraft(String(q));
  }

  return (
    <div
      className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-2"
      data-testid="product-qty-selector"
    >
      <span className="text-sm font-semibold">{zhHant.catalogAddQtyLabel}</span>
      <div className="flex items-center gap-2">
        <button
          type="button"
          className="h-8 w-8 cursor-pointer rounded-md border border-[var(--border)] bg-[var(--card)] p-0 text-base font-semibold leading-none text-[var(--fg)] hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-40"
          disabled={disabled || value <= 1}
          aria-label={zhHant.cartDecreaseAria}
          onClick={() => onChange(Math.max(1, value - 1))}
        >
          −
        </button>
        <input
          type="text"
          inputMode="numeric"
          autoComplete="off"
          aria-label={zhHant.cartQtyAria}
          disabled={disabled}
          value={draft}
          onFocus={() => setFocused(true)}
          onBlur={(e) => {
            setFocused(false);
            commitDraft(e.currentTarget.value);
          }}
          onChange={(e) => {
            let next = digitsOnly(e.target.value);
            if (next.length > 2) next = next.slice(0, 2);
            setDraft(next);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") (e.currentTarget as HTMLInputElement).blur();
          }}
          className="qty-input h-8 w-10 rounded-md border border-[var(--border)] bg-[var(--card)] px-0.5 text-center text-base font-semibold tabular-nums text-[var(--fg)] outline-none select-text [-webkit-user-select:text] caret-auto focus:border-[var(--accent)] focus:ring-1 focus:ring-[color-mix(in_srgb,var(--accent)_45%,transparent)] disabled:cursor-not-allowed disabled:opacity-40"
        />
        <button
          type="button"
          className="h-8 w-8 cursor-pointer rounded-md border border-[var(--border)] bg-[var(--card)] p-0 text-base font-semibold leading-none text-[var(--fg)] hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-40"
          disabled={disabled || value >= max}
          aria-label={zhHant.cartIncreaseAria}
          onClick={() => onChange(Math.min(max, value + 1))}
        >
          +
        </button>
      </div>
    </div>
  );
}

export function ProductPage() {
  const { showToast } = useToast();
  const params = useParams();
  const slug = params.slug;
  const [data, setData] = useState<Awaited<
    ReturnType<typeof fetchCatalogItem>
  > | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [, setLocation] = useLocation();
  const [adding, setAdding] = useState(false);
  const [buying, setBuying] = useState(false);
  /** Sorted unique pool numbers (multi-select). */
  const [selectedPoolNumbers, setSelectedPoolNumbers] = useState<number[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [cartId, setCartId] = useState<string | null>(() =>
    localStorage.getItem("sf_cart_id"),
  );
  const { refreshCart, lines } = useCart();

  const documentMeta = useMemo(
    () => (data ? productMeta(data) : PAGE_META.productLoading),
    [data],
  );
  useDocumentMeta(documentMeta);

  const poolNumbersInCart = useMemo(() => {
    if (!data || data.productType !== "card_pool" || !data.pool) {
      return new Set<number>();
    }
    const pid = data.productId;
    const nums = new Set<number>();
    for (const line of lines) {
      if (line.catalog.productId === pid && line.poolNumber != null) {
        nums.add(line.poolNumber);
      }
    }
    return nums;
  }, [data, lines]);

  useEffect(() => {
    if (!isProductSlugParam(slug)) {
      setErr(zhHant.productInvalid);
      setLoading(false);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const row = await fetchCatalogItem(slug.trim());
        if (!cancelled) {
          setData(row);
          setSelectedPoolNumbers([]);
          setQuantity(1);
          setErr(null);
        }
      } catch (e) {
        if (!cancelled) {
          if (!tryToastBadRequest(e, showToast)) {
            setErr(zhHant.productNotFound);
          }
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [slug, showToast]);

  async function ensureCart() {
    if (cartId) return cartId;
    const { cartId: newId } = await createCart();
    localStorage.setItem("sf_cart_id", newId);
    setCartId(newId);
    return newId;
  }

  function togglePoolNumber(n: number) {
    setSelectedPoolNumbers((prev) => {
      const set = new Set(prev);
      if (set.has(n)) set.delete(n);
      else set.add(n);
      return Array.from(set).sort((a, b) => a - b);
    });
  }

  async function addLinesToCart(
    cid: string,
    opts?: { poolNumbers?: number[] },
  ): Promise<{ ok: boolean; added: number[] }> {
    if (!data) return { ok: false, added: [] };
    const isCardPool = data.productType === "card_pool" && data.pool != null;
    const poolSelection = opts?.poolNumbers ?? selectedPoolNumbers;
    if (!isCardPool) {
      const qty = showProductQtySelector(data) ? quantity : 1;
      await addCartItem(cid, {
        productId: data.productId,
        quantity: qty,
      });
      return { ok: true, added: [] };
    }

    const toAdd = [...poolSelection];
    const added: number[] = [];
    let stoppedOnConflict = false;
    for (const poolNumber of toAdd) {
      try {
        await addCartItem(cid, {
          productId: data.productId,
          quantity: 1,
          poolNumber,
        });
        added.push(poolNumber);
      } catch (e) {
        if (isApiError(e) && (e.status === 409 || e.status === 400)) {
          stoppedOnConflict = true;
          if (!tryToastBadRequest(e, showToast)) {
            showToast(e.message, TOAST_DURATION_SHORT_MS);
          }
          break;
        }
        throw e;
      }
    }

    if (added.length === toAdd.length) {
      return { ok: true, added };
    }
    if (added.length > 0) {
      showToast(
        zhHant.productPoolAddPartialSuccess(added.length, toAdd.length),
        TOAST_DURATION_SHORT_MS,
      );
      setSelectedPoolNumbers((prev) => prev.filter((n) => !added.includes(n)));
    }
    if (stoppedOnConflict || added.length < toAdd.length) {
      const seg = (slug && slug.trim()) || data.slug || data.productId;
      try {
        const row = await fetchCatalogItem(seg);
        setData(row);
      } catch {
        /* ignore refresh failure */
      }
    }
    return { ok: false, added };
  }

  function canPurchaseSelection(opts?: { poolNumbers?: number[] }): boolean {
    if (!data) return false;
    if (data.askForPrice) return false;
    if (!isCatalogItemReleased(data)) {
      showToast(zhHant.apiErrorItemNotYetReleased, TOAST_DURATION_SHORT_MS);
      return false;
    }
    const isCardPool = data.productType === "card_pool" && data.pool != null;
    const poolSelection = opts?.poolNumbers ?? selectedPoolNumbers;
    if (isCardPool && poolSelection.length === 0) {
      showToast(zhHant.productPoolSelectRequired, TOAST_DURATION_SHORT_MS);
      return false;
    }
    return true;
  }

  async function addToCart(opts?: { poolNumbers?: number[] }): Promise<boolean> {
    if (!canPurchaseSelection(opts) || !data) return false;
    const isCardPool = data.productType === "card_pool" && data.pool != null;
    try {
      setAdding(true);
      const cid = await ensureCart();
      const result = await addLinesToCart(cid, opts);
      await refreshCart();
      if (!result.ok) return false;
      if (!isCardPool) {
        showToast(zhHant.addToCartSuccess, TOAST_DURATION_SHORT_MS);
        return true;
      }
      showToast(
        result.added.length > 1
          ? zhHant.productPoolAddMultiSuccess(result.added.length)
          : zhHant.addToCartSuccess,
        TOAST_DURATION_SHORT_MS,
      );
      setSelectedPoolNumbers((prev) =>
        opts?.poolNumbers ? prev.filter((n) => !result.added.includes(n)) : [],
      );
      return true;
    } catch (e) {
      if (!tryToastBadRequest(e, showToast)) {
        setErr(e instanceof Error ? e.message : zhHant.errAddFailed);
      }
      return false;
    } finally {
      setAdding(false);
    }
  }

  async function buyNow(opts?: { poolNumbers?: number[] }): Promise<boolean> {
    if (!canPurchaseSelection(opts) || !data) return false;
    try {
      setBuying(true);
      const { cartId: buyNowCartId } = await createCart({ buyNow: true });
      const result = await addLinesToCart(buyNowCartId, opts);
      if (!result.ok) {
        await refreshCart();
        return false;
      }
      const returnPath =
        slug && slug.trim()
          ? `/item/${encodeURIComponent(slug.trim())}`
          : `/item/${encodeURIComponent(data.slug || data.productId)}`;
      startBuyNowCheckout(buyNowCartId, returnPath);
      setLocation("/checkout?buyNow=1");
      return true;
    } catch (e) {
      if (!tryToastBadRequest(e, showToast)) {
        setErr(e instanceof Error ? e.message : zhHant.errBuyNowFailed);
      }
      return false;
    } finally {
      setBuying(false);
    }
  }

  const catalogListHref = useMemo(() => {
    if (!data) return "/catalog";
    const code = normalizeCatalogTypeFilter(data.productType);
    return code ? `/catalog/${code}` : "/catalog";
  }, [data]);

  if (loading) return <PageLoadingSkeleton variant="product" />;
  if (err || !data) {
    return (
      <div>
        <p className="text-[var(--err)]">{err ?? zhHant.productNotFound}</p>
        <Link
          href="/"
          className="mb-4 inline-block cursor-pointer select-none text-[var(--muted)] no-underline caret-transparent"
        >
          ← {zhHant.productBack}
        </Link>
      </div>
    );
  }

  if (data.productType === "card_pool" && !isCardPoolEnabled) {
    return (
      <div>
        <p className="text-[var(--err)]">{zhHant.productNotFound}</p>
        <Link
          href="/"
          className="mb-4 inline-block cursor-pointer select-none text-[var(--muted)] no-underline caret-transparent"
        >
          ← {zhHant.productBack}
        </Link>
      </div>
    );
  }

  const subtitle = [
    data.card?.collection,
    data.card?.rare,
    data.condition && `${data.condition}`,
    data.productType !== "card_pool"
      ? displayProductType(data.productType)
      : null,
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <ProductPageBody
      data={data}
      catalogListHref={catalogListHref}
      subtitle={subtitle}
      adding={adding}
      buying={buying}
      quantity={quantity}
      setQuantity={setQuantity}
      selectedPoolNumbers={selectedPoolNumbers}
      poolNumbersInCart={poolNumbersInCart}
      togglePoolNumber={togglePoolNumber}
      addToCart={addToCart}
      buyNow={buyNow}
      showToast={showToast}
    />
  );
}

/** Official PSA cert page. Only digit strings of 8 or more. */
function psaCertUrl(raw: string): string | null {
  const digits = raw.trim().replace(/[\s\-_]/g, "");
  if (!/^\d{8,}$/.test(digits)) return null;
  return `https://www.psacard.com/cert/${digits}`;
}

function CardSpecStrip({
  data,
}: {
  data: NonNullable<Awaited<ReturnType<typeof fetchCatalogItem>>>;
}) {
  const facts: {
    label: string;
    value: string;
    href?: string;
    emphasize?: boolean;
  }[] = [];
  const collection = data.card?.collection?.trim();
  const rare = data.card?.rare?.trim();
  const condition = data.condition?.trim();
  const psaId = data.psaId?.trim();
  if (collection) facts.push({ label: zhHant.productSpecCollection, value: collection });
  if (rare) facts.push({ label: zhHant.productSpecRare, value: rare });
  if (condition) facts.push({ label: zhHant.productSpecCondition, value: condition });
  if (psaId) {
    const href = psaCertUrl(psaId);
    facts.push({
      label: zhHant.productPsaId,
      value: psaId,
      href: href ?? undefined,
      emphasize: true,
    });
  }
  if (facts.length === 0) return null;

  return (
    <dl className="m-0 mb-4 mt-3 flex flex-wrap gap-2">
      {facts.map((fact) => (
        <div
          key={fact.label}
          className={cn(
            "min-w-[6.75rem] flex-1 rounded-md border border-[rgba(197,164,109,0.32)] bg-[var(--card)] px-3 py-2",
            fact.label === zhHant.productSpecCollection && "min-w-[min(100%,14rem)] flex-[1_1_14rem]",
          )}
        >
          <dt className="m-0 text-[0.65rem] font-medium tracking-[0.14em] text-[var(--accent)]">
            {fact.label}
          </dt>
          <dd
            className={cn(
              "m-0 mt-1 select-text text-sm font-semibold leading-snug text-[var(--fg)] [-webkit-user-select:text]",
              fact.emphasize && "font-mono tracking-[0.04em] text-[1rem]",
            )}
          >
            {fact.href ? (
              <a
                href={fact.href}
                target="_blank"
                rel="noopener noreferrer"
                className="cursor-pointer text-[var(--accent)] underline decoration-[rgba(197,164,109,0.55)] underline-offset-[3px] hover:decoration-[var(--accent)]"
              >
                {fact.value}
              </a>
            ) : (
              fact.value
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function ProductPageBody({
  data,
  catalogListHref,
  subtitle,
  adding,
  buying,
  quantity,
  setQuantity,
  selectedPoolNumbers,
  poolNumbersInCart,
  togglePoolNumber,
  addToCart,
  buyNow,
  showToast,
}: {
  data: NonNullable<Awaited<ReturnType<typeof fetchCatalogItem>>>;
  catalogListHref: string;
  subtitle: string;
  adding: boolean;
  buying: boolean;
  quantity: number;
  setQuantity: (n: number) => void;
  selectedPoolNumbers: number[];
  poolNumbersInCart: Set<number>;
  togglePoolNumber: (n: number) => void;
  addToCart: (opts?: { poolNumbers?: number[] }) => Promise<boolean>;
  buyNow: (opts?: { poolNumbers?: number[] }) => Promise<boolean>;
  showToast: (message: string, durationMs?: number) => void;
}) {
  const [randomPickOpen, setRandomPickOpen] = useState(false);
  const isCardPool = data.productType === "card_pool" && data.pool != null;
  const releaseAt =
    isCardPool && typeof data.releaseAt === "string" && data.releaseAt.length > 0
      ? data.releaseAt
      : null;
  const releaseCountdown = useCountdown(releaseAt);
  const notYetReleased = releaseAt != null && !releaseCountdown.done;
  const showQtySelector = showProductQtySelector(data);
  const psaHref = data.psaId ? psaCertUrl(data.psaId) : null;
  const maxPurchaseQty = catalogMaxPurchaseQty(data, quantity);
  const purchaseBusy = adding || buying;
  const soldNumbers = new Set(data.pool?.soldNumbers ?? []);
  const allNumbers = isCardPool
    ? Array.from({ length: data.pool!.poolSize }, (_, i) => i + 1)
    : [];
  const randomAvailableCount = isCardPool
    ? availablePoolNumbers(
        data.pool!.poolSize,
        soldNumbers,
        poolNumbersInCart,
      ).length
    : 0;

  return (
    <article className="select-none [-webkit-user-select:none]">
      <ProductJsonLd data={data} catalogListHref={catalogListHref} />
      <Link
        href={catalogListHref}
        className="mb-4 inline-block cursor-pointer select-none text-[var(--muted)] no-underline caret-transparent max-md:hidden"
      >
        ← {zhHant.productBackCatalog}
      </Link>
      <div className="grid select-none gap-4 caret-transparent [-webkit-user-select:none] max-[720px]:grid-cols-1 md:grid-cols-3 [&_.product-description]:select-text [&_code]:select-text [&_h1]:select-text [&_p]:select-text">
        <div className="relative md:col-span-1">
          {data.soldOut && (
            <span
              className="pointer-events-none absolute right-[0.65rem] top-[0.65rem] z-[2] rounded-md bg-[color-mix(in_srgb,var(--err)_88%,transparent)] px-2 py-1 text-[0.8125rem] font-bold leading-snug text-[#F5F1E9]"
              aria-hidden
            >
              {zhHant.soldOutBadge}
            </span>
          )}
          <ProductImageGallery
            type={data.productType}
            urls={collectProductImageUrls(data)}
            soldOut={data.soldOut}
            imageAlt={displayTitle(data)}
          />
        </div>
        <div className="md:col-span-2">
          <h1 className="m-0 mb-2 font-sans text-[1.25rem] font-semibold leading-tight tracking-normal text-[var(--fg)] md:text-[1.5rem]">{displayTitle(data)}</h1>
          {data.productType === "card" ? (
            <CardSpecStrip data={data} />
          ) : (
            subtitle && <p className="text-[var(--muted)]">{subtitle}</p>
          )}
          {data.description && <ProductDescription text={data.description} />}
          {data.productType !== "card" && data.psaId && (
            <p className="text-sm text-[var(--muted)]">
              {zhHant.productPsaId}：
              {psaHref ? (
                <a
                  href={psaHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="cursor-pointer font-mono text-[var(--accent)] underline decoration-[rgba(197,164,109,0.55)] underline-offset-[3px] hover:decoration-[var(--accent)]"
                >
                  {data.psaId}
                </a>
              ) : (
                <code className="rounded bg-[var(--media-bg)] px-[0.35em] py-[0.1em] text-[0.9em]">
                  {data.psaId}
                </code>
              )}
            </p>
          )}
          {isCardPool && data.pool != null ? (
            <div className="relative my-4 overflow-hidden rounded-lg border border-[rgba(197,164,109,0.4)] bg-[#F3EEE4] p-3.5 shadow-[0_18px_40px_rgba(0,0,0,0.28)] sm:p-4">
              <div
                aria-hidden
                className="pointer-events-none absolute inset-x-6 top-0 h-px bg-[linear-gradient(90deg,transparent,rgba(176,141,87,0.55),transparent)]"
              />
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-x-3 gap-y-3 md:flex md:justify-between md:gap-4">
                <div className="min-w-0">
                  {!data.askForPrice ? (
                    <p className="m-0 text-[0.68rem] font-semibold tracking-[0.2em] text-[#6f675c]">
                      {zhHant.productPoolPriceLabel}
                    </p>
                  ) : null}
                  <div className="mt-1.5 flex flex-wrap items-baseline gap-x-2 gap-y-1">
                    <ProductPrice
                      size="lg"
                      className={
                        "[&>span:first-child]:text-[1.65rem] [&>span:first-child]:font-bold [&>span:first-child]:leading-none [&>span:first-child]:tracking-[-0.03em] [&>span:first-child]:text-[#222222] sm:[&>span:first-child]:text-[1.9rem] md:[&>span:first-child]:text-[2.25rem] [&>span:nth-child(2)]:text-[#6f675c]"
                      }
                      listPrice={data.listPrice}
                      compareAtPrice={data.compareAtPrice}
                      askForPrice={data.askForPrice === true}
                    />
                  </div>
                </div>

                <div className="contents md:flex md:items-stretch md:gap-2.5">
                  <div className="rounded-lg border border-[rgba(197,164,109,0.35)] bg-white/60 px-3 py-2 text-right md:min-w-[5.5rem] md:self-end md:text-center">
                    <p className="m-0 text-[0.62rem] font-semibold tracking-[0.18em] text-[#6f675c]">
                      {zhHant.productPoolTotalLabel}
                    </p>
                    <p className="m-0 mt-1 select-text text-[1.35rem] font-bold leading-none tabular-nums tracking-tight text-[#222222] [-webkit-user-select:text] sm:text-[1.55rem] md:text-[1.75rem]">
                      {String(data.pool.poolSize).padStart(2, "0")}
                      <span className="ml-1 text-sm font-medium text-[#6f675c]">
                        口
                      </span>
                    </p>
                  </div>

                  {!data.askForPrice && !notYetReleased ? (
                    <button
                      type="button"
                      data-testid="pool-random-pick"
                      disabled={data.soldOut || randomAvailableCount === 0}
                      title={
                        randomAvailableCount === 0
                          ? zhHant.productPoolRandomUnavailable
                          : undefined
                      }
                      className="col-span-2 inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[var(--accent)] bg-[var(--accent)] px-3.5 py-2.5 text-sm font-semibold tracking-[0.12em] text-[#222222] hover:bg-[#d4b57d] disabled:cursor-not-allowed disabled:opacity-45 md:w-auto md:px-4 md:py-2 md:text-xs"
                      onClick={() => {
                        if (randomAvailableCount === 0) {
                          showToast(
                            zhHant.productPoolRandomUnavailable,
                            TOAST_DURATION_SHORT_MS,
                          );
                          return;
                        }
                        setRandomPickOpen(true);
                      }}
                    >
                      <FontAwesomeIcon icon={faDice} className="h-3.5 w-3.5" />
                      {zhHant.productPoolRandomPick}
                    </button>
                  ) : null}
                </div>
              </div>
            </div>
          ) : (
            <div className="my-4 flex flex-wrap items-center gap-x-3 gap-y-2">
              <ProductPrice
                size="lg"
                listPrice={data.listPrice}
                compareAtPrice={data.compareAtPrice}
                askForPrice={data.askForPrice === true}
              />
            </div>
          )}
          {releaseAt ? (
            <ReleaseCountdown releaseAt={releaseAt} variant="prominent" />
          ) : null}
          {isCardPool && !data.askForPrice && !notYetReleased && (
            <section
              data-testid="card-pool"
              className="mb-4 rounded-lg border border-[var(--border)] bg-[var(--card)] p-4 shadow-[0_10px_28px_rgba(28,24,21,0.06)]"
            >
              <p className="m-0 mb-3 text-xs text-[var(--muted)]">
                {zhHant.productPoolPickHint(data.pool!.poolSize)}
              </p>
              <div className="grid grid-cols-5 gap-2 max-[520px]:grid-cols-4">
                {allNumbers.map((n) => {
                  const sold = soldNumbers.has(n);
                  const inCart = poolNumbersInCart.has(n);
                  const selected = selectedPoolNumbers.includes(n);
                  return (
                    <button
                      key={n}
                      type="button"
                      disabled={sold}
                      title={
                        sold
                          ? undefined
                          : inCart
                            ? zhHant.productPoolNumberInCart
                            : undefined
                      }
                      onClick={() => togglePoolNumber(n)}
                      className={cn(
                        "group relative flex min-h-11 cursor-pointer items-center justify-center overflow-hidden rounded-lg border px-2 py-2.5 text-base font-semibold transition-[background-color,border-color,box-shadow] duration-200 ease-out hover:-translate-y-[1px] hover:shadow-[0_12px_26px_rgba(28,24,21,0.10)] md:min-h-9 md:py-1.5 md:text-sm motion-reduce:transition-none motion-reduce:hover:translate-y-0",
                        sold
                          ? "cursor-not-allowed border-[var(--border)] bg-[color-mix(in_srgb,var(--muted)_15%,var(--card))] text-[var(--muted)] line-through opacity-70"
                          : inCart
                            ? "border-[var(--accent)] bg-[color-mix(in_srgb,var(--accent)_22%,var(--card))] text-[var(--accent)] ring-2 ring-[color-mix(in_srgb,var(--accent)_45%,transparent)]"
                            : selected
                              ? "animate-[pool-pick-pop_0.34s_cubic-bezier(0.34,1.4,0.64,1)] border-[var(--accent)] bg-[var(--accent)] text-[#222222] shadow-[0_8px_20px_rgba(197,164,109,0.35)] motion-reduce:animate-none"
                              : "border-[var(--border)] bg-transparent text-[var(--fg)] hover:border-[var(--accent)]",
                      )}
                    >
                      {selected && !sold && !inCart ? (
                        <span
                          aria-hidden
                          className="pointer-events-none absolute inset-0 rounded-[inherit] animate-[pool-pick-ring_0.45s_ease-out] motion-reduce:animate-none"
                        />
                      ) : null}
                      <span
                        className={cn(
                          "pointer-events-none relative inline-flex flex-col items-center leading-none tabular-nums transition-transform duration-200 motion-reduce:transition-none",
                          selected && !sold && !inCart && "scale-105 motion-reduce:scale-100",
                        )}
                      >
                        <span>{String(n).padStart(2, "0")}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
              {selectedPoolNumbers.length > 0 && (
                <p className="m-0 mt-3 text-sm text-[var(--accent)]">
                  {selectedPoolNumbers.length === 1
                    ? zhHant.productPoolSelected(selectedPoolNumbers[0]!)
                    : zhHant.productPoolSelectedMany(selectedPoolNumbers)}
                </p>
              )}
            </section>
          )}
          {data.soldOut && !data.askForPrice && !notYetReleased && (
            <p className="mt-2 text-[var(--muted)]">{zhHant.productSoldOut}</p>
          )}
          {showQtySelector && !data.askForPrice && !notYetReleased && (
            <ProductQtySelector
              value={quantity}
              max={maxPurchaseQty}
              disabled={purchaseBusy}
              onChange={setQuantity}
            />
          )}
          {data.askForPrice ? (
            <AskForPriceWhatsAppButton
              title={displayTitle(data)}
              slug={data.slug}
              className="mb-4 mt-3"
            />
          ) : notYetReleased ? null : (
          <div className="mb-4 mt-3 flex w-full flex-col gap-2 md:w-auto md:flex-row">
            <button
              type="button"
              className="inline-flex w-full cursor-pointer items-center justify-center rounded-lg border border-[var(--accent)] bg-[var(--accent)] px-4 py-3.5 text-base font-semibold tracking-[0.14em] text-[#222222] hover:bg-[#d4b57d] disabled:cursor-not-allowed disabled:opacity-50 md:w-auto md:min-w-[12rem]"
              disabled={
                purchaseBusy ||
                data.soldOut ||
                (isCardPool && selectedPoolNumbers.length === 0)
              }
              title={data.soldOut ? zhHant.soldOutAddDisabled : undefined}
              onClick={() => {
                void buyNow();
              }}
            >
              {buying
                ? zhHant.buyingNow
                : data.soldOut
                  ? zhHant.soldOutBadge
                  : isCardPool && selectedPoolNumbers.length > 1
                    ? zhHant.productPoolBuyNowMany(selectedPoolNumbers.length)
                    : zhHant.buyNow}
            </button>
            <button
              type="button"
              className="inline-flex w-full cursor-pointer items-center justify-center rounded-lg border border-[var(--accent)] bg-transparent px-4 py-3.5 text-base font-semibold tracking-[0.14em] text-[var(--accent)] hover:bg-[color-mix(in_srgb,var(--accent)_16%,transparent)] disabled:cursor-not-allowed disabled:opacity-50 md:w-auto md:min-w-[12rem]"
              disabled={
                purchaseBusy ||
                data.soldOut ||
                (isCardPool && selectedPoolNumbers.length === 0)
              }
              title={data.soldOut ? zhHant.soldOutAddDisabled : undefined}
              onClick={() => {
                void addToCart();
              }}
            >
              {adding
                ? zhHant.adding
                : data.soldOut
                  ? zhHant.soldOutBadge
                  : isCardPool && selectedPoolNumbers.length > 1
                    ? zhHant.productPoolAddToCartMany(selectedPoolNumbers.length)
                    : zhHant.addToCart}
            </button>
          </div>
          )}
        </div>
      </div>

      {isCardPool && data.pool != null ? (
        <PoolRandomPickDialog
          open={randomPickOpen}
          poolSize={data.pool.poolSize}
          soldNumbers={soldNumbers}
          inCartNumbers={poolNumbersInCart}
          adding={purchaseBusy}
          onClose={() => setRandomPickOpen(false)}
          onAddToCart={async (poolNumber) => {
            const ok = await addToCart({ poolNumbers: [poolNumber] });
            if (ok) setRandomPickOpen(false);
          }}
          onBuyNow={async (poolNumber) => {
            const ok = await buyNow({ poolNumbers: [poolNumber] });
            if (ok) setRandomPickOpen(false);
          }}
        />
      ) : null}
    </article>
  );
}
