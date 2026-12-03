"use client";

import { useTranslations } from "next-intl";
import { SakanFooter, withBdi } from "@/components/sakan/Brand";
import { BookingCard, MainRoleCard, RoleBars } from "@/components/sakan/ReportReady";
import type { FocusArea } from "@/lib/generatedReportV2";
import type { SakanResult } from "@/lib/schemas";
import { LockedPreviewCard } from "./LockedPreviewCard";
import { PaymentWall } from "./PaymentWall";
import { Link } from "@/i18n/navigation";

export function ResultTeaser({
  result,
  unlocked = false,
  area,
  bookingUrl,
}: {
  result: SakanResult;
  unlocked?: boolean;
  area: FocusArea | null;
  bookingUrl?: string;
}) {
  const t = useTranslations("resultUi");
  const checkout = useTranslations("auditCheckout");
  const ready = useTranslations("reportReady");
  const v2 = useTranslations("reportV2");
  const roles = useTranslations("archetypes");
  const lockedSections = t.raw("lockedSections") as string[];

  if (unlocked) {
    return (
      <>
        <div className="sb-wrap sb-fade-in flex flex-col gap-[18px]">
          {area && <span className="sb-chip self-start">{v2(`area.${area}`)}</span>}
          <p className="sb-eyebrow">{withBdi(ready("eyebrow"))}</p>
          <h1 className="sb-h1">{ready.rich("thanks", { em: (chunks) => <em>{chunks}</em> })}</h1>
          <MainRoleCard role={result.dominant} />
          <Link href={`/report/${result.id}`} className="sb-btn w-full">
            {checkout("openReport")}
          </Link>
          <BookingCard bookingUrl={bookingUrl} />
        </div>
        <SakanFooter quote={ready("brandQuote")} />
      </>
    );
  }

  // Older flow: the report is paid for after the questionnaire.
  const dominantName = roles(`${result.dominant}.name`);
  const secondaryName = roles(`${result.secondary}.name`);

  return (
    <>
      <div className="sb-wrap sb-fade-in flex flex-col gap-[18px]">
        <p className="sb-eyebrow">{t("identified")}</p>
        <h1 className="sb-h1">{dominantName}</h1>
        <p className="sb-lead">{roles(`${result.dominant}.short`)}</p>
        <div className="sb-card flex flex-col gap-5 p-6">
          <RoleBars scores={result.scores} dominant={result.dominant} secondary={result.secondary} />
          <p className="sb-lead text-[.98rem]">
            {t("opening", { dominant: dominantName, secondary: secondaryName })}
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {lockedSections.map((title) => (
            <LockedPreviewCard key={title} title={title} />
          ))}
        </div>
        <PaymentWall reportId={result.id} />
      </div>
      <SakanFooter quote={ready("brandQuote")} />
    </>
  );
}
