import { Link } from "wouter";
import { useDocumentMeta } from "../document-meta.js";
import { zhHant } from "../locale/zh-Hant.js";
import OurService from "../components/OurService.js";
import { PAGE_META } from "../page-meta.js";

export function OtherServicesPage() {
  useDocumentMeta(PAGE_META.services);
  return (
    <div>
      <h1 className="m-0 mb-5 text-[2rem] font-medium tracking-[0.03em] md:text-[2.35rem]">{zhHant.otherServicesTitle}</h1>
      <p className="m-0 mb-5 max-w-[42rem] leading-[1.6] text-[var(--muted)]">
        <Link
          href="/card-repair"
          className="font-semibold text-[var(--accent)] no-underline hover:underline"
        >
          {zhHant.cardRepairTitle}
        </Link>
        （{zhHant.cardRepairTitleEn}）— {zhHant.cardRepairPriceFrom}，
        {zhHant.cardRepairPricePeriod}
      </p>
      <OurService />
      <section className="mt-4 mb-7 max-w-[42rem]">
        <h2 className="m-0 mb-[0.65rem] text-[1.1rem] font-semibold text-[var(--fg)]">
          {zhHant.otherServicesHowTitle}
        </h2>
        <p className="m-0 leading-[1.55] text-[var(--muted)]">{zhHant.otherServicesHowP1}</p>
      </section>
    </div>
  );
}
