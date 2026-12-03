"use client";

import { useTranslations } from "next-intl";
import { SakanFooter } from "@/components/sakan/Brand";
import { RoleBars } from "@/components/sakan/ReportReady";
import type { SakanResult } from "@/lib/schemas";
import { LockedPreviewCard } from "./LockedPreviewCard";
import { PaymentWall } from "./PaymentWall";

/** Older flow: the result summary before the report is paid for. Paid audits see ReportReadyPage instead. */
export function ResultTeaser({ result }: { result: SakanResult }) {
  const t = useTranslations("resultUi");
  const ready = useTranslations("reportReady");
  const roles = useTranslations("archetypes");
  const lockedSections = t.raw("lockedSections") as string[];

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
