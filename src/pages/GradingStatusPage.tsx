import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { createPortal } from "react-dom";
import {
  checkGradingPayment,
  fetchGradingMe,
  fetchGradingSubmission,
  fetchGradingSubmissions,
  isApiError,
  loginGradingSession,
  logoutGradingSession,
  submitGradingPaymentSubmitted,
  type GradingPublicSubmission,
  type GradingSessionUser,
} from "../api.js";
import {
  GradingSubmissionsSkeleton,
  PageLoadingSkeleton,
} from "../components/PageLoadingSkeleton.js";
import {
  buildGradingInquiryWhatsAppUrl,
  buildGradingPaymentCheckWhatsAppUrl,
} from "../components/WhatsAppFloat.js";
import { useDocumentMeta } from "../document-meta.js";
import { zhHant } from "../locale/zh-Hant.js";
import { PAGE_META } from "../page-meta.js";
import { useToast } from "../toast-context.js";

function displayBatchStatus(status: string | null): string {
  if (status == null) return zhHant.gradingStatusUnassignedBatch;
  switch (status) {
    case "draft":
      return zhHant.gradingBatchStatusDraft;
    case "submitted":
      return zhHant.gradingBatchStatusSubmitted;
    case "at_psa":
      return zhHant.gradingBatchStatusAtPsa;
    case "returned":
      return zhHant.gradingBatchStatusReturned;
    case "completed":
      return zhHant.gradingBatchStatusCompleted;
    case "cancelled":
      return zhHant.gradingBatchStatusCancelled;
    default:
      return status;
  }
}

function displayPaymentStatus(
  status: string,
  pricingComplete: boolean,
): string {
  switch (status) {
    case "paid":
      return zhHant.gradingPaymentStatusPaid;
    case "cancelled":
      return zhHant.gradingPaymentStatusCancelled;
    case "awaiting_confirmation":
      return zhHant.gradingPaymentStatusAwaitingConfirmation;
    case "submitted":
      // Final fee is sum of card prices — don't say 待付款 until priced.
      return pricingComplete
        ? zhHant.gradingPaymentStatusSubmitted
        : zhHant.gradingStatusPricingCalculating;
    default:
      return status;
  }
}

type StatusFlagTone = "muted" | "accent" | "warn" | "ok" | "danger";

const STATUS_FLAG_TONE_CLASS: Record<StatusFlagTone, string> = {
  muted:
    "border-[var(--border)] bg-[color-mix(in_srgb,var(--muted)_18%,transparent)] text-[var(--muted)]",
  accent:
    "border-[color-mix(in_srgb,var(--accent)_55%,var(--border))] bg-[color-mix(in_srgb,var(--accent)_22%,transparent)] text-[var(--accent)]",
  warn: "border-[#c9a227]/55 bg-[#c9a227]/15 text-[#e6c85a]",
  ok: "border-[#5a9e6f]/55 bg-[#5a9e6f]/18 text-[#8fce9f]",
  danger:
    "border-[color-mix(in_srgb,var(--err)_55%,var(--border))] bg-[color-mix(in_srgb,var(--err)_18%,transparent)] text-[var(--err)]",
};

function StatusFlag({
  label,
  tone,
}: {
  label: string;
  tone: StatusFlagTone;
}) {
  return (
    <span
      className={`inline-flex max-w-full items-center rounded-md border px-2 py-0.5 text-xs font-semibold leading-snug tracking-wide ${STATUS_FLAG_TONE_CLASS[tone]}`}
    >
      <span className="truncate">{label}</span>
    </span>
  );
}

function batchStatusTone(status: string | null): StatusFlagTone {
  switch (status) {
    case "draft":
      return "muted";
    case "submitted":
      return "accent";
    case "at_psa":
      return "warn";
    case "returned":
      return "accent";
    case "completed":
      return "ok";
    case "cancelled":
      return "danger";
    default:
      return "muted";
  }
}

function paymentStatusTone(
  status: string,
  pricingComplete: boolean,
): StatusFlagTone {
  switch (status) {
    case "paid":
      return "ok";
    case "cancelled":
      return "danger";
    case "awaiting_confirmation":
      return "accent";
    case "submitted":
      return pricingComplete ? "warn" : "muted";
    default:
      return "muted";
  }
}

function formatHkd(amount: number): string {
  const rounded = Number.isInteger(amount) ? String(amount) : amount.toFixed(2);
  return `HKD $${rounded}`;
}

const PAYMENT_MATCH_TIMEOUT_MS = 60_000;
const PAYMENT_MATCH_FIRST_WAIT_MS = 3_000;
const PAYMENT_MATCH_RETRY_MS = 4_000;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

const GRADING_STATUS_BANNER_URL =
  "https://cdn.caracardline.com/assets/1794579573436-7ae3ddb9cfd055d9.webp";

const fpsQrSrc =
  (import.meta.env.VITE_FPS_QR_IMAGE_URL ?? "").trim() || "/fps-payment-qr.png";
const paymeQrSrc =
  (import.meta.env.VITE_PAYME_QR_IMAGE_URL ?? "").trim() ||
  "https://cdn.caracardline.com/assets/1778311662960-0a6947c21431598f-payme.webp";
const paymeCode = "https://payme.hsbc/caracardline";
const FPS_ID = "105679567";

/** PSA cert lookup; link when digit length ≥ 8 (same rule as admin). */
function psaCertUrl(certNumber: string | null | undefined): string | null {
  if (certNumber == null || !certNumber.trim()) return null;
  const digits = certNumber.replace(/\D/g, "");
  if (digits.length < 8) return null;
  return `https://www.psacard.com/cert/${digits}`;
}

/** Show ALL CAPS card names as Title Case; leave mixed case as stored. */
function displayCardName(description: string | null | undefined): string {
  const raw = description?.trim() ?? "";
  if (!raw) return zhHant.gradingStatusCardUntitled;
  const letters = raw.replace(/[^A-Za-z]/g, "");
  if (letters.length > 0 && letters === letters.toUpperCase()) {
    return raw
      .toLowerCase()
      .replace(/(^|[\s\-_/()])(\S)/g, (_, sep: string, ch: string) =>
        `${sep}${ch.toUpperCase()}`,
      );
  }
  return raw;
}

const fieldLabel = "mb-[0.35rem] block cursor-pointer text-sm font-semibold";
const fieldInput =
  "w-full rounded-lg border border-[var(--border)] bg-[var(--card)] px-[0.65rem] py-2 font-inherit text-base text-[var(--fg)]";
const outlineBtn =
  "cursor-pointer rounded-lg border border-[var(--accent)] bg-transparent px-[0.85rem] py-2 text-center font-semibold text-[var(--accent)] hover:bg-[color-mix(in_srgb,var(--accent)_16%,transparent)] disabled:cursor-not-allowed disabled:opacity-50";

function LockIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      aria-hidden
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="4.5" y="9" width="11" height="8" rx="1.5" />
      <path d="M7 9V6.5a3 3 0 0 1 6 0V9" />
    </svg>
  );
}

function LockedResultPreview() {
  return (
    <p
      className="m-0 mt-1.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 text-[var(--muted)]"
      aria-label={zhHant.gradingStatusResultLockedAria}
    >
      <span className="inline-flex min-w-0 items-center gap-2">
        <span className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[var(--border)] bg-[color-mix(in_srgb,var(--muted)_12%,transparent)] px-1.5 py-0.5 text-[0.7rem] font-semibold tracking-wide">
          <LockIcon className="h-3 w-3 shrink-0" />
          {zhHant.gradingStatusResultLockedPlaceholder}
        </span>
        <span className="min-w-0 truncate">
          {zhHant.gradingStatusCertLabel}{" "}
          <span
            className="inline-block select-none blur-[3.5px] tabular-nums tracking-wider"
            aria-hidden
          >
            {zhHant.gradingStatusCertLockedMask}
          </span>
        </span>
      </span>
      <span className="shrink-0 text-right">
        {zhHant.gradingStatusGradeLabel}{" "}
        <span
          className="inline-block select-none blur-[3.5px] tabular-nums tracking-wider"
          aria-hidden
        >
          {zhHant.gradingStatusGradeLockedMask}
        </span>
      </span>
    </p>
  );
}

function GradingStatusBanner({ showDescription }: { showDescription: boolean }) {
  return (
    <header className="mb-8">
      <div
        className={
          showDescription
            ? "grid items-start gap-5 md:grid-cols-[minmax(0,60%)_minmax(0,1fr)] md:gap-8"
            : undefined
        }
      >
        <img
          src={GRADING_STATUS_BANNER_URL}
          alt={zhHant.gradingStatusBannerAlt}
          className={
            showDescription
              ? "h-auto w-full rounded-lg border border-[var(--border)] object-cover"
              : "h-auto w-[60%] max-w-full rounded-lg border border-[var(--border)] object-cover"
          }
          decoding="async"
        />
        {showDescription ? (
          <div className="flex max-w-[36rem] flex-col gap-4">
            <p className="m-0 select-text text-[0.95rem] leading-[1.7] text-[var(--muted)] [-webkit-user-select:text] md:text-base">
              {zhHant.gradingStatusIntro}
            </p>
            <div className="flex flex-col items-start gap-2 border-t border-[var(--border)] pt-4">
              <a
                href={buildGradingInquiryWhatsAppUrl()}
                className="inline-flex cursor-pointer items-center justify-center rounded-lg border border-[var(--border)] bg-[#25d366] px-4 py-2 text-[0.95rem] font-semibold text-white no-underline hover:bg-[#25d366]/80"
                target="_blank"
                rel="noopener noreferrer"
              >
                {zhHant.gradingStatusCtaWhatsApp}
              </a>
              <span className="text-[0.85rem] text-[var(--muted)]">
                {zhHant.gradingStatusCtaHint}
              </span>
            </div>
          </div>
        ) : null}
      </div>
    </header>
  );
}

function GradingFeePaymentDialog({
  open,
  submission,
  customerName,
  onClose,
  onUpdated,
}: {
  open: boolean;
  submission: GradingPublicSubmission;
  customerName: string;
  onClose: () => void;
  onUpdated: (next: GradingPublicSubmission) => void;
}) {
  const { showToast } = useToast();
  const titleId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);
  const matchAbortRef = useRef(false);
  const [paymentMethod, setPaymentMethod] = useState<"fps" | "payme">("fps");
  const [paymentBusy, setPaymentBusy] = useState(false);
  const [matching, setMatching] = useState(false);

  const amount = submission.amountDue;
  const memo = submission.paymentMemoLast4;
  const awaiting = submission.paymentStatus === "awaiting_confirmation";
  const busy = paymentBusy || matching;
  const whatsappUrl = buildGradingPaymentCheckWhatsAppUrl({
    customerName,
    orderLabel: submission.orderLabel,
    submissionId: submission.id,
    amountDue: submission.amountDue,
    paymentMemoLast4: submission.paymentMemoLast4,
    cardCount: submission.expectedCardCount ?? submission.cardCount,
  });

  useEffect(() => {
    if (!open) {
      matchAbortRef.current = true;
      setMatching(false);
    }
  }, [open]);

  useEffect(() => {
    return () => {
      matchAbortRef.current = true;
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape" && !busy) onClose();
    }
    window.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose, busy]);

  async function copyText(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      showToast(zhHant.orderRefCopiedToast);
    } catch {
      showToast(zhHant.orderRefCopyFailedToast);
    }
  }

  async function runPaymentMatchLoop(submissionId: number) {
    matchAbortRef.current = false;
    setMatching(true);
    const startedAt = Date.now();
    try {
      await sleep(PAYMENT_MATCH_FIRST_WAIT_MS);
      while (!matchAbortRef.current) {
        try {
          const { submission: next } = await checkGradingPayment(submissionId);
          if (matchAbortRef.current) return;
          onUpdated(next);
          if (next.paymentStatus === "paid") {
            showToast(zhHant.gradingStatusPaymentConfirmedToast);
            onClose();
            return;
          }
        } catch {
          /* retry until timeout */
        }
        if (Date.now() - startedAt >= PAYMENT_MATCH_TIMEOUT_MS) break;
        const remaining = PAYMENT_MATCH_TIMEOUT_MS - (Date.now() - startedAt);
        await sleep(Math.min(PAYMENT_MATCH_RETRY_MS, remaining));
      }
    } finally {
      if (!matchAbortRef.current) setMatching(false);
    }
  }

  async function onPaymentSubmitted() {
    setPaymentBusy(true);
    try {
      const { submission: next } = await submitGradingPaymentSubmitted(
        submission.id,
      );
      onUpdated(next);
      showToast(zhHant.gradingStatusPaymentSubmittedToast);
      setMatching(true);
      setPaymentBusy(false);
      await runPaymentMatchLoop(submission.id);
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : zhHant.gradingStatusPaymentSubmitFailed,
      );
      setPaymentBusy(false);
    }
  }

  if (!open || typeof document === "undefined") return null;
  if (amount == null || !(amount > 0)) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[10000] flex items-center justify-center p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onClick={() => {
        if (!busy) onClose();
      }}
    >
      <div
        aria-hidden
        className="absolute inset-0 bg-[color-mix(in_srgb,var(--fg)_42%,transparent)] backdrop-blur-[2px]"
      />
      <div
        className="relative flex max-h-[calc(100dvh-1.5rem)] w-full max-w-[38rem] flex-col overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--card)] p-3.5 shadow-[0_24px_48px_rgba(28,24,21,0.22)] sm:max-h-[calc(100dvh-3rem)] sm:p-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-2 flex shrink-0 items-center justify-between gap-3">
          <h2
            id={titleId}
            className="m-0 text-base font-semibold text-[var(--fg)] sm:text-lg"
          >
            {zhHant.gradingStatusPaymentDialogTitle}
          </h2>
          <button
            ref={closeRef}
            type="button"
            className="shrink-0 cursor-pointer rounded-md border border-[var(--border)] px-2 py-0.5 text-sm font-semibold text-[var(--muted)] hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-50"
            disabled={busy}
            onClick={onClose}
            aria-label={zhHant.gradingStatusPaymentDialogClose}
          >
            {zhHant.gradingStatusPaymentDialogClose}
          </button>
        </div>

        <div className="mb-2.5 flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1.5">
          <span className="text-xs font-semibold text-[var(--muted)]">
            {zhHant.orderPaymentMethodTitle}
          </span>
          <label className="inline-flex cursor-pointer items-center gap-1.5 text-sm">
            <input
              type="radio"
              name={`grading-pay-dialog-${submission.id}`}
              value="fps"
              checked={paymentMethod === "fps"}
              onChange={() => setPaymentMethod("fps")}
            />
            <span>{zhHant.orderPaymentMethodFps}</span>
          </label>
          <label className="inline-flex cursor-pointer items-center gap-1.5 text-sm">
            <input
              type="radio"
              name={`grading-pay-dialog-${submission.id}`}
              value="payme"
              checked={paymentMethod === "payme"}
              onChange={() => setPaymentMethod("payme")}
            />
            <span>{zhHant.orderPaymentMethodPayme}</span>
          </label>
        </div>

        <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] items-stretch gap-3 sm:grid-cols-[13rem_minmax(0,1fr)] sm:gap-4">
          <div className="flex min-h-0 min-w-0 items-center justify-center">
            <img
              src={paymentMethod === "fps" ? fpsQrSrc : paymeQrSrc}
              alt={
                paymentMethod === "fps" ? zhHant.fpsQrAlt : zhHant.paymeQrAlt
              }
              className="block h-auto max-h-[min(42dvh,14rem)] w-full max-w-[14rem] rounded-md border border-[var(--border)] object-contain sm:max-h-none sm:max-w-none"
              decoding="async"
            />
          </div>
          <div className="flex min-h-0 min-w-0 flex-col justify-center">
            <p className="m-0 text-[0.75rem] leading-snug text-[var(--muted)] sm:text-[0.8125rem]">
              {paymentMethod === "fps"
                ? zhHant.gradingStatusFpsInstructions
                : zhHant.gradingStatusPaymeInstructions}
            </p>
            <p className="mb-0 mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-sm">
              <span className="text-[var(--muted)]">
                {paymentMethod === "fps" ? "FPS ID:" : zhHant.paymeCodeLabel}
              </span>
              {paymentMethod === "fps" ? (
                <>
                  <code className="font-semibold" translate="no">
                    {FPS_ID}
                  </code>
                  <button
                    type="button"
                    className="cursor-pointer rounded-md border border-[var(--border)] px-1.5 py-0.5 text-[0.75rem] font-semibold hover:text-[var(--accent)]"
                    onClick={() => void copyText(FPS_ID)}
                  >
                    {zhHant.orderRefCopy}
                  </button>
                </>
              ) : (
                <a
                  className="truncate font-semibold text-[var(--fg)] no-underline hover:underline"
                  href={paymeCode}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {paymeCode}
                </a>
              )}
            </p>

            <p className="mb-0 mt-2 rounded-md border border-[var(--border)] bg-[color-mix(in_srgb,var(--media-bg)_88%,var(--card))] px-2.5 py-1.5 text-sm">
              {zhHant.fpsPayExact}{" "}
              <strong className="tabular-nums">{formatHkd(amount)}</strong>
            </p>

            {memo ? (
              <p className="mb-0 mt-2 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-sm">
                <span className="text-[var(--muted)]">
                  {zhHant.gradingStatusPaymentMemoLabel}
                </span>
                <code className="font-semibold tabular-nums" translate="no">
                  {memo}
                </code>
                <button
                  type="button"
                  className="cursor-pointer rounded-md border border-[var(--border)] px-1.5 py-0.5 text-[0.75rem] font-semibold hover:text-[var(--accent)]"
                  onClick={() => void copyText(memo)}
                  aria-label={zhHant.gradingStatusPaymentMemoCopyAria}
                >
                  {zhHant.orderRefCopy}
                </button>
              </p>
            ) : null}

            {!awaiting ? (
              <button
                type="button"
                className={`mt-2.5 w-full ${outlineBtn}`}
                disabled={busy}
                onClick={() => void onPaymentSubmitted()}
              >
                {busy
                  ? matching
                    ? zhHant.gradingStatusPaymentMatching
                    : zhHant.gradingStatusPaymentSubmitting
                  : zhHant.gradingStatusMarkTransferred}
              </button>
            ) : matching ? (
              <p
                className="mb-0 mt-2.5 text-[0.8125rem] leading-snug text-[var(--muted)]"
                role="status"
                aria-live="polite"
              >
                {zhHant.gradingStatusPaymentMatching}
              </p>
            ) : (
              <div className="mt-2.5 flex flex-col gap-2">
                <p className="mb-0 text-[0.8125rem] leading-snug text-[var(--muted)]">
                  {zhHant.gradingStatusPaymentMatchTimeoutHint}
                </p>
                <a
                  href={whatsappUrl}
                  className="inline-flex w-full cursor-pointer items-center justify-center rounded-lg border border-[var(--border)] bg-[#25d366] px-3 py-2 text-center text-sm font-semibold text-white no-underline hover:bg-[#25d366]/80"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {zhHant.gradingStatusPaymentCheckWhatsApp}
                </a>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

function SubmissionCard({
  submission: s,
  customerName,
  onUpdated,
}: {
  submission: GradingPublicSubmission;
  customerName: string;
  onUpdated: (next: GradingPublicSubmission) => void;
}) {
  const [payOpen, setPayOpen] = useState(false);

  const batchReadyForResults =
    s.batchStatus !== "draft" &&
    s.batchStatus !== "submitted" &&
    s.batchStatus != null;
  const showCards = Boolean(s.cards?.length) && batchReadyForResults;
  const resultsUnlocked = s.paymentStatus === "paid" && s.pricingComplete;
  const showPayUi =
    batchReadyForResults &&
    s.pricingComplete &&
    (s.paymentStatus === "submitted" ||
      s.paymentStatus === "awaiting_confirmation") &&
    s.amountDue != null &&
    s.amountDue > 0;
  const awaiting = s.paymentStatus === "awaiting_confirmation";

  return (
    <li className="rounded-lg border border-[var(--border)] bg-[var(--card)] px-3 py-3">
      <p className="m-0 w-full text-base font-semibold text-[var(--fg)] md:text-lg">
        {zhHant.gradingStatusOrderLabel}：
        {s.orderLabel?.trim() || zhHant.gradingStatusUnassignedBatch}
      </p>
      <div className="mt-2 flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-col gap-1.5">
            <div className="flex min-w-0 items-center gap-1.5">
              <span className="shrink-0 text-xs font-medium text-[var(--muted)]">
                {zhHant.gradingStatusBatchStatus}
              </span>
              <StatusFlag
                label={displayBatchStatus(s.batchStatus)}
                tone={batchStatusTone(s.batchStatus)}
              />
            </div>
            {batchReadyForResults ? (
              <div className="flex min-w-0 items-center gap-1.5">
                <span className="shrink-0 text-xs font-medium text-[var(--muted)]">
                  {zhHant.gradingStatusPaymentStatus}
                </span>
                <StatusFlag
                  label={displayPaymentStatus(
                    s.paymentStatus,
                    s.pricingComplete,
                  )}
                  tone={paymentStatusTone(s.paymentStatus, s.pricingComplete)}
                />
              </div>
            ) : null}
          </div>
          {s.gradingCost != null ? (
            <p className="m-0 mt-1 text-sm text-[var(--fg)]">
              {zhHant.gradingStatusBasicCost}：
              {zhHant.gradingStatusBasicCostPerCard(s.gradingCost)}
            </p>
          ) : null}
          {batchReadyForResults &&
          s.pricingComplete &&
          s.amountDue != null ? (
            <p className="m-0 mt-1 text-sm text-[var(--fg)]">
              {zhHant.gradingStatusAmountDue}：{formatHkd(s.amountDue)}
            </p>
          ) : null}
        </div>
        <div className="flex shrink-0 flex-col items-end gap-2">
          <p className="m-0 text-right leading-none">
            <span className="block text-xs font-semibold text-[var(--muted)]">
              {zhHant.gradingStatusCardCount}
            </span>
            <span className="mt-1 block text-[1.75rem] font-bold tabular-nums tracking-tight text-[var(--accent)]">
              {s.expectedCardCount ?? s.cardCount}
            </span>
          </p>
          {showPayUi ? (
            <button
              type="button"
              className="inline-flex max-w-[9.5rem] cursor-pointer items-center justify-center gap-1 rounded-lg border border-[var(--accent)] bg-[var(--accent-fill)] px-2.5 py-1.5 text-center text-[0.75rem] font-semibold leading-snug text-[var(--on-accent-fill)] hover:opacity-90"
              onClick={() => setPayOpen(true)}
            >
              {!awaiting ? (
                <LockIcon className="h-3.5 w-3.5 shrink-0" />
              ) : null}
              {awaiting
                ? zhHant.gradingStatusViewPayment
                : zhHant.gradingStatusPayToReveal}
            </button>
          ) : null}
        </div>
      </div>

      {showPayUi ? (
        <GradingFeePaymentDialog
          open={payOpen}
          submission={s}
          customerName={customerName}
          onClose={() => setPayOpen(false)}
          onUpdated={(next) => {
            onUpdated(next);
            if (next.paymentStatus === "paid") {
              setPayOpen(false);
            }
          }}
        />
      ) : null}

      {showCards ? (
        <details className="group mt-3">
          <summary className="flex cursor-pointer list-none items-center gap-2 rounded-lg border border-[var(--border)] bg-[color-mix(in_srgb,var(--muted)_10%,transparent)] px-3 py-2.5 outline-none [&::-webkit-details-marker]:hidden">
            <span className="min-w-0 flex-1 text-sm font-semibold text-[var(--fg)]">
              {zhHant.gradingStatusCardsHeading}
              <span className="ml-1.5 font-normal text-[var(--muted)]">
                ({s.cards!.length})
              </span>
            </span>
            <svg
              viewBox="0 0 20 20"
              aria-hidden
              className="h-4 w-4 shrink-0 text-[var(--muted)] transition-transform duration-200 group-open:rotate-180"
            >
              <path
                d="M5 7.5 10 12.5 15 7.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </summary>

          {!s.pricingComplete ? (
            <p className="m-0 mt-3 text-sm text-[var(--muted)]">
              {zhHant.gradingStatusPricingCalculating}
            </p>
          ) : !resultsUnlocked ? (
            <div
              role="status"
              className="mt-3 flex items-start gap-2 rounded-lg border border-[#c9a227] bg-[#e6c85a] px-3 py-2.5 text-sm leading-snug text-[#1c1815]"
            >
              <LockIcon className="mt-0.5 h-4 w-4 shrink-0" />
              <p className="m-0 font-medium">
                {zhHant.gradingStatusResultsLockedUntilPaid}
              </p>
            </div>
          ) : null}

          <ul className="m-0 mt-3 list-none space-y-2 p-0 pb-1">
            {s.cards!.map((card) => {
              const certHref = psaCertUrl(card.certNumber);
              const showResult =
                resultsUnlocked &&
                (Boolean(card.grade?.trim()) ||
                  Boolean(card.certNumber?.trim()));
              const showLockedPreview =
                s.pricingComplete && !resultsUnlocked;
              return (
                <li
                  key={card.id}
                  className="rounded-md border border-[var(--border)] px-3 py-2 text-sm"
                >
                  <p className="m-0 text-xs font-medium text-[var(--fg)]">
                    {displayCardName(card.description)}
                  </p>
                  {showResult ? (
                    <p className="m-0 mt-1.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 text-[var(--muted)]">
                      {card.certNumber?.trim() ? (
                        <span className="min-w-0">
                          {zhHant.gradingStatusCertLabel}{" "}
                          {certHref ? (
                            <a
                              href={certHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="font-semibold text-[var(--accent)] no-underline hover:underline"
                            >
                              {card.certNumber}
                            </a>
                          ) : (
                            card.certNumber
                          )}
                        </span>
                      ) : (
                        <span />
                      )}
                      {card.grade?.trim() ? (
                        <span className="shrink-0 text-right">
                          {zhHant.gradingStatusGradeLabel} {card.grade}
                        </span>
                      ) : null}
                    </p>
                  ) : showLockedPreview ? (
                    <LockedResultPreview />
                  ) : null}
                </li>
              );
            })}
          </ul>
        </details>
      ) : null}
    </li>
  );
}

export function GradingStatusPage() {
  useDocumentMeta(PAGE_META.gradingStatus);

  const [authLoading, setAuthLoading] = useState(true);
  const [user, setUser] = useState<GradingSessionUser | null>(null);
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [loginErr, setLoginErr] = useState<string | null>(null);
  const [loginBusy, setLoginBusy] = useState(false);

  const [submissions, setSubmissions] = useState<
    GradingPublicSubmission[] | null
  >(null);
  const [listErr, setListErr] = useState<string | null>(null);

  const loadSubmissions = useCallback(async () => {
    setListErr(null);
    setSubmissions(null);
    try {
      const { submissions: list } = await fetchGradingSubmissions();
      const detailed = await Promise.all(
        list.map(async (row) => {
          try {
            const { submission } = await fetchGradingSubmission(row.id);
            return submission;
          } catch {
            return row;
          }
        }),
      );
      setSubmissions(detailed);
    } catch (err) {
      setListErr(
        err instanceof Error ? err.message : zhHant.gradingStatusLoadFailed,
      );
      setSubmissions([]);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const me = await fetchGradingMe();
        if (cancelled) return;
        setUser(me);
        if (me) await loadSubmissions();
      } catch {
        if (!cancelled) setUser(null);
      } finally {
        if (!cancelled) setAuthLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [loadSubmissions]);

  async function onLogin(e: FormEvent) {
    e.preventDefault();
    setLoginErr(null);
    const phoneTrim = phone.trim();
    const passTrim = password.trim();
    if (!phoneTrim) {
      setLoginErr(zhHant.gradingStatusPhoneRequired);
      return;
    }
    if (!passTrim) {
      setLoginErr(zhHant.gradingStatusPasswordRequired);
      return;
    }
    setLoginBusy(true);
    try {
      const next = await loginGradingSession({
        phone: phoneTrim,
        password: passTrim,
      });
      setUser(next);
      setPassword("");
      await loadSubmissions();
    } catch (err) {
      if (isApiError(err) && (err.status === 401 || err.status === 400)) {
        setLoginErr(err.message || zhHant.gradingStatusLoginFailed);
      } else {
        setLoginErr(
          err instanceof Error ? err.message : zhHant.gradingStatusLoginFailed,
        );
      }
    } finally {
      setLoginBusy(false);
    }
  }

  async function onLogout() {
    try {
      await logoutGradingSession();
    } catch {
      /* clear local state anyway */
    }
    setUser(null);
    setSubmissions(null);
    setListErr(null);
  }

  function onSubmissionUpdated(next: GradingPublicSubmission) {
    setSubmissions((prev) =>
      prev == null
        ? prev
        : prev.map((row) => (row.id === next.id ? next : row)),
    );
  }

  if (authLoading) {
    return <PageLoadingSkeleton variant="gradingStatus" />;
  }

  if (!user) {
    return (
      <div className="cursor-default select-none caret-transparent [-webkit-user-select:none] [&_.error]:select-text [&_a]:cursor-pointer [&_button]:cursor-pointer [&_input]:cursor-text [&_input]:select-text [&_input]:caret-auto [&_label]:cursor-pointer">
        <GradingStatusBanner showDescription />
        <section className="max-w-[28rem] border-t border-[var(--border)] pt-6">
          <h1 className="m-0 mb-2 select-text text-[2rem] font-medium tracking-[0.03em] [-webkit-user-select:text] md:text-[2.35rem]">
            {zhHant.gradingStatusTitle}
          </h1>
          <p className="m-0 mb-5 select-text leading-[1.65] text-[var(--muted)] [-webkit-user-select:text]">
            {zhHant.gradingStatusLede}
          </p>
          <form className="grid gap-4" onSubmit={onLogin}>
            <div className="min-w-0">
              <label className={fieldLabel} htmlFor="grading-phone">
                {zhHant.gradingStatusPhoneLabel}
              </label>
              <input
                className={fieldInput}
                id="grading-phone"
                name="phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                value={phone}
                onChange={(ev) => setPhone(ev.target.value)}
                maxLength={32}
                disabled={loginBusy}
                aria-invalid={Boolean(loginErr)}
              />
            </div>
            <div className="min-w-0">
              <label className={fieldLabel} htmlFor="grading-password">
                {zhHant.gradingStatusPasswordLabel}
              </label>
              <input
                className={fieldInput}
                id="grading-password"
                name="password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(ev) => setPassword(ev.target.value)}
                maxLength={64}
                disabled={loginBusy}
                aria-invalid={Boolean(loginErr)}
                aria-describedby={loginErr ? "grading-login-err" : undefined}
              />
            </div>
            {loginErr ? (
              <p
                className="error m-0 select-text text-[var(--err)] [-webkit-user-select:text]"
                id="grading-login-err"
                role="alert"
              >
                {loginErr}
              </p>
            ) : null}
            <button
              type="submit"
              className={`mt-2 w-full ${outlineBtn}`}
              disabled={loginBusy}
            >
              {loginBusy
                ? zhHant.gradingStatusSubmitting
                : zhHant.gradingStatusSubmit}
            </button>
          </form>
          <p className="m-0 mt-4 select-text text-sm text-[var(--muted)] [-webkit-user-select:text]">
            {zhHant.gradingStatusSupportHint}
          </p>
        </section>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl py-2">
      <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="m-0 text-[2rem] font-medium tracking-[0.03em] text-[var(--fg)]">
            {zhHant.gradingStatusTitle}
          </h1>
          <p className="m-0 mt-1 truncate text-sm text-[var(--muted)]">
            {zhHant.gradingStatusGreeting(user.name)}
          </p>
        </div>
        <button
          type="button"
          className={outlineBtn}
          onClick={() => void onLogout()}
        >
          {zhHant.gradingStatusLogout}
        </button>
      </div>

      <section aria-labelledby="grading-subs-heading">
        <h2
          id="grading-subs-heading"
          className="mb-4 text-lg font-semibold text-[var(--fg)]"
        >
          {zhHant.gradingStatusSubmissionHeading}
        </h2>
        {submissions === null ? (
          <div role="status" aria-live="polite" aria-busy="true">
            <span className="sr-only">{zhHant.gradingStatusLoading}</span>
            <GradingSubmissionsSkeleton />
          </div>
        ) : listErr ? (
          <p className="m-0 text-[var(--muted)]">{listErr}</p>
        ) : submissions.length === 0 ? (
          <p className="m-0 text-[var(--muted)]">{zhHant.gradingStatusEmpty}</p>
        ) : (
          <ul className="m-0 list-none space-y-4 p-0">
            {submissions.map((s) => (
              <SubmissionCard
                key={s.id}
                submission={s}
                customerName={user.name}
                onUpdated={onSubmissionUpdated}
              />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
