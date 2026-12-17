import { zhHant } from "../locale/zh-Hant.js";
import { cn } from "../cn.js";

export type PageLoadingSkeletonVariant =
  | "home"
  | "catalog"
  | "product"
  | "order"
  | "cart"
  | "checkout"
  | "gradingStatus";

function SkeletonLine({ className }: { className?: string }) {
  return (
    <div
      className={cn("max-w-full animate-pulse rounded-md bg-[var(--media-bg)]", className)}
      aria-hidden
    />
  );
}

export function HomeCatalogSkeleton() {
  return (
    <>
      {[0, 1].map((i) => (
        <section key={i} className="mb-8" aria-hidden>
          <div className="mb-3 flex items-baseline justify-between gap-4">
            <SkeletonLine className="h-[1.2rem] w-28" />
            <SkeletonLine className="h-[1rem] w-16" />
          </div>
          <div className="-mx-6 overflow-hidden px-6">
            <ul className="m-0 flex w-max list-none gap-[0.85rem] p-0 pb-2">
              {Array.from({ length: 5 }, (_, j) => (
                <li
                  key={j}
                  className="flex w-[min(42vw,11rem)] max-w-[11rem] shrink-0 flex-col overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--card)]"
                >
                  <div className="aspect-[3/5] animate-pulse bg-[var(--media-bg)]" />
                  <div className="px-3 pb-2 pt-[0.65rem]">
                    <SkeletonLine className="h-[1.65rem] w-[85%]" />
                    <SkeletonLine className="mt-[0.35rem] h-3 w-14" />
                  </div>
                  <span className="mx-[0.65rem] mb-[0.65rem] mt-0 h-[1.85rem] animate-pulse rounded-lg bg-[var(--media-bg)]" />
                </li>
              ))}
            </ul>
          </div>
        </section>
      ))}
    </>
  );
}

function HomeSkeleton() {
  return (
    <div className="-mt-1">
      <div className="mb-6 box-border w-screen max-w-[100vw] [margin-left:calc(50%-50vw)]" aria-hidden>
        <div className="aspect-video w-full animate-pulse rounded-none border border-[var(--border)] bg-[var(--media-bg)] md:h-[350px] md:rounded-lg" />
      </div>
      <HomeCatalogSkeleton />
    </div>
  );
}

function CatalogSkeleton() {
  return (
    <ul
      className="catalog-grid m-0 grid list-none gap-5 p-0"
      aria-hidden
    >
      {Array.from({ length: 8 }, (_, i) => (
        <li
          key={i}
          className="flex flex-col overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--card)]"
        >
          <div className="aspect-[3/5] animate-pulse bg-[#F3EEE4]" />
          <div className="px-3 pb-[0.35rem] pt-[0.65rem]">
            <div className="mb-1 min-h-[36px]">
              <SkeletonLine className="h-[0.8125rem] w-[92%]" />
              <SkeletonLine className="mt-1 h-[0.8125rem] w-[64%]" />
            </div>
            <SkeletonLine className="h-[0.9rem] w-16" />
          </div>
          <span className="mx-4 mb-4 mt-3 h-8 animate-pulse rounded-md bg-[var(--media-bg)]" />
        </li>
      ))}
    </ul>
  );
}

function ProductSkeleton() {
  return (
    <article className="select-none" aria-hidden>
      <SkeletonLine className="mb-4 hidden h-[0.85rem] w-20 md:block" />
      <div className="grid gap-8 max-[720px]:grid-cols-1 md:grid-cols-2">
        <div>
          <div className="aspect-[3/4] max-h-[350px] animate-pulse border border-[var(--border)] bg-[var(--media-bg)] max-md:-mx-5 max-md:w-[calc(100%+2.5rem)] max-md:rounded-none max-md:border-x-0 md:max-h-[500px] md:rounded-lg" />
        </div>
        <div className="flex flex-col gap-2">
          <SkeletonLine className="h-6 w-[min(100%,16rem)]" />
          <SkeletonLine className="h-3 w-[min(100%,14rem)]" />
          <SkeletonLine className="h-3 w-[min(100%,10rem)]" />
          <SkeletonLine className="mt-2 h-5 w-20" />
          <span className="mt-3 h-[2.35rem] w-32 animate-pulse rounded-lg bg-[var(--media-bg)]" />
        </div>
      </div>
    </article>
  );
}

function OrderSkeleton() {
  return (
    <div className="max-w-[48rem]" aria-hidden>
      <SkeletonLine className="mb-2 h-8 w-24" />
      <SkeletonLine className="mb-4 h-4 w-[min(100%,18rem)]" />
      <SkeletonLine className="mb-2 h-4 w-20" />
      <ul className="m-0 list-none border-t border-[var(--border)] p-0">
        {Array.from({ length: 3 }, (_, i) => (
          <li key={i} className="flex items-center justify-between gap-4 border-b border-[var(--border)] py-3">
            <div className="min-w-0 flex-1">
              <SkeletonLine className="h-4 w-[min(100%,14rem)]" />
              <SkeletonLine className="mt-2 h-3 w-40" />
            </div>
            <SkeletonLine className="h-4 w-14" />
          </li>
        ))}
      </ul>
      <div className="mt-4 flex justify-between border-t border-[var(--border)] pt-4">
        <SkeletonLine className="h-4 w-20" />
        <SkeletonLine className="h-5 w-16" />
      </div>
      <div className="mt-6 h-40 animate-pulse rounded-lg border border-[var(--border)] bg-[var(--media-bg)]" />
    </div>
  );
}

function CheckoutSkeleton() {
  return (
    <div className="max-w-[68rem]" aria-hidden>
      <SkeletonLine className="mb-2 h-8 w-40" />
      <SkeletonLine className="mb-6 h-4 w-[min(100%,28rem)]" />
      <div className="grid gap-6 min-[880px]:grid-cols-[1fr_22rem]">
        <div className="grid max-w-[28rem] gap-4">
          {Array.from({ length: 5 }, (_, i) => (
            <div key={i}>
              <SkeletonLine className="mb-2 h-3 w-24" />
              <span className="block h-9 w-full animate-pulse rounded-lg bg-[var(--media-bg)]" />
            </div>
          ))}
          <SkeletonLine className="h-3 w-[min(100%,22rem)]" />
        </div>
        <aside>
          <div className="rounded-lg border border-[var(--border)] bg-[var(--card)] p-4">
            <SkeletonLine className="mb-2 h-3 w-32" />
            <ul className="m-0 mt-2 list-none p-0">
              {Array.from({ length: 2 }, (_, i) => (
                <li key={i} className="flex justify-between gap-3 border-b border-[var(--border)] py-2 last:border-0">
                  <SkeletonLine className="h-3 flex-1" />
                  <SkeletonLine className="h-3 w-20" />
                </li>
              ))}
            </ul>
            <div className="mt-4 flex justify-between border-t border-[var(--border)] pt-3">
              <SkeletonLine className="h-3 w-16" />
              <SkeletonLine className="h-4 w-14" />
            </div>
            <span className="mt-4 block h-10 w-full animate-pulse rounded-lg bg-[var(--media-bg)]" />
          </div>
        </aside>
      </div>
    </div>
  );
}

function CartSkeleton() {
  return (
    <div className="max-w-[48rem]" aria-hidden>
      <SkeletonLine className="mb-2 h-8 w-32" />
      <SkeletonLine className="mb-4 h-4 w-40" />
      <ul className="m-0 mt-4 list-none p-0">
        {Array.from({ length: 2 }, (_, i) => (
          <li key={i} className="flex flex-wrap gap-4 border-b border-[var(--border)] py-4">
            <span className="block h-24 w-[4.5rem] shrink-0 animate-pulse rounded-lg bg-[var(--media-bg)]" />
            <div className="min-w-[min(100%,12rem)] flex-1">
              <SkeletonLine className="h-4 w-[min(100%,14rem)]" />
              <SkeletonLine className="mt-2 h-3 w-28" />
              <div className="mt-3 flex gap-2">
                <span className="h-8 w-8 animate-pulse rounded-md bg-[var(--media-bg)]" />
                <span className="h-8 w-8 animate-pulse rounded-md bg-[var(--media-bg)]" />
                <span className="h-8 w-8 animate-pulse rounded-md bg-[var(--media-bg)]" />
              </div>
            </div>
            <SkeletonLine className="h-5 w-16 max-[520px]:ml-auto" />
          </li>
        ))}
      </ul>
      <div className="mt-6 flex justify-end gap-4 border-t border-[var(--border)] pt-5">
        <SkeletonLine className="h-4 w-20" />
        <SkeletonLine className="h-6 w-16" />
      </div>
    </div>
  );
}

/** Mirrors `/grading-status` login: banner+intro side-by-side, then lookup form. */
function GradingStatusSkeleton() {
  return (
    <div aria-hidden>
      <header className="mb-8">
        <div className="grid items-start gap-5 md:grid-cols-[minmax(0,60%)_minmax(0,1fr)] md:gap-8">
          <div className="aspect-[21/9] w-full animate-pulse rounded-lg border border-[var(--border)] bg-[var(--media-bg)]" />
          <div className="flex max-w-[36rem] flex-col gap-4">
            <div>
              <SkeletonLine className="mb-2 h-4 w-full" />
              <SkeletonLine className="mb-2 h-4 w-[92%]" />
              <SkeletonLine className="h-4 w-[78%]" />
            </div>
            <div className="border-t border-[var(--border)] pt-4">
              <span className="inline-flex h-9 w-[8.5rem] animate-pulse rounded-lg bg-[#25d366]/70" />
              <SkeletonLine className="mt-2 h-3 w-40" />
            </div>
          </div>
        </div>
      </header>
      <section className="max-w-[28rem] border-t border-[var(--border)] pt-6">
        <SkeletonLine className="mb-2 h-[2rem] w-[min(100%,16rem)] md:h-[2.35rem]" />
        <SkeletonLine className="mb-2 h-4 w-full" />
        <SkeletonLine className="mb-5 h-4 w-[88%]" />
        <div className="grid gap-4">
          <div>
            <SkeletonLine className="mb-[0.35rem] h-4 w-20" />
            <span className="block h-10 w-full animate-pulse rounded-lg border border-[var(--border)] bg-[var(--card)]" />
          </div>
          <div>
            <SkeletonLine className="mb-[0.35rem] h-4 w-14" />
            <span className="block h-10 w-full animate-pulse rounded-lg border border-[var(--border)] bg-[var(--card)]" />
          </div>
          <span className="mt-2 block h-10 w-full animate-pulse rounded-lg border border-[var(--accent)] bg-transparent" />
        </div>
      </section>
    </div>
  );
}

/** Mirrors logged-in submission cards while the list loads. */
export function GradingSubmissionsSkeleton({ count = 3 }: { count?: number }) {
  return (
    <ul className="m-0 list-none space-y-4 p-0" aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <li
          key={i}
          className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-4 py-3"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <SkeletonLine className="h-5 w-[min(100%,16rem)] md:h-6" />
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5">
                <div className="flex items-center gap-1.5">
                  <SkeletonLine className="h-3 w-14" />
                  <span className="inline-flex h-5 w-[5.5rem] animate-pulse rounded-md border border-[var(--border)] bg-[var(--media-bg)]" />
                </div>
                <div className="flex items-center gap-1.5">
                  <SkeletonLine className="h-3 w-14" />
                  <span className="inline-flex h-5 w-16 animate-pulse rounded-md border border-[var(--border)] bg-[var(--media-bg)]" />
                </div>
              </div>
              <SkeletonLine className="mt-2 h-4 w-36" />
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1">
              <SkeletonLine className="h-3 w-8" />
              <SkeletonLine className="h-7 w-10" />
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}

export function PageLoadingSkeleton({
  variant,
  className,
}: {
  variant: PageLoadingSkeletonVariant;
  className?: string;
}) {
  return (
    <div
      className={cn("w-full min-w-0", className)}
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <span className="sr-only">{zhHant.loadingPage}</span>
      {variant === "home" && <HomeSkeleton />}
      {variant === "catalog" && <CatalogSkeleton />}
      {variant === "product" && <ProductSkeleton />}
      {variant === "order" && <OrderSkeleton />}
      {variant === "cart" && <CartSkeleton />}
      {variant === "checkout" && <CheckoutSkeleton />}
      {variant === "gradingStatus" && <GradingStatusSkeleton />}
    </div>
  );
}
