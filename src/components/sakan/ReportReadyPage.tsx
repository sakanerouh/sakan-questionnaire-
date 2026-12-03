"use client";

import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { SakanLogo } from "@/components/sakan/Brand";
import { richTags } from "@/components/sakan/rich";
import { Link } from "@/i18n/navigation";
import type { FocusArea } from "@/lib/generatedReportV2";
import { downloadReportPdf, hasReportContent, type LoadedReport } from "@/lib/reportClient";
import type { SakanResult } from "@/lib/schemas";
import styles from "./ReportReadyPage.module.css";

// Step 4, "Your report is ready" (design/sakanbody-audit-ui-handoff/reference/html/audit-step4-ready-*.html):
// the chosen area, the PDF download and the booking card for the 45-minute conversation.

export function ReportReadyPage({ result, area, bookingUrl, initialReport }: {
  result: SakanResult;
  area: FocusArea | null;
  /** TidyCal link for this language (TIDYCAL_URL_EN / TIDYCAL_URL_AR); without one, /next-steps. */
  bookingUrl?: string;
  initialReport: LoadedReport;
}) {
  const t = useTranslations("readyPage");
  const ui = useTranslations("reportUi");
  const v2 = useTranslations("reportV2");
  const locale = useLocale();
  const ar = locale === "ar";
  const id = result.id;
  const [report, setReport] = useState(initialReport);
  const [writing, setWriting] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [pdfError, setPdfError] = useState(false);
  const started = useRef(false);
  const ready = hasReportContent(report);
  const failed = !ready && !writing && report.generationStatus === "failed";
  const tags = richTags({ accent: styles.accent, bold: styles.bold });
  const areaLabel = area ? v2(`area.${area}`) : null;

  const refresh = useCallback(async () => {
    try {
      const response = await fetch(`/api/report/${encodeURIComponent(id)}?locale=${locale}`, { cache: "no-store" });
      if (!response.ok) return;
      const data = (await response.json()) as { report?: LoadedReport };
      if (data.report) setReport(data.report);
    } catch { /* checked again on the next round */ }
  }, [id, locale]);

  // The report is written the first time it is needed, as on the full report page.
  const write = useCallback(async () => {
    setWriting(true);
    try {
      await fetch(`/api/report/${encodeURIComponent(id)}/generate`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ locale }),
      });
    } catch { /* the saved status below says whether it worked */ }
    finally { setWriting(false); await refresh(); }
  }, [id, locale, refresh]);

  useEffect(() => {
    if (ready || started.current || report.generationStatus === "failed") return;
    // Marked inside the frame, so a cancelled frame (React's double run in development) doesn't skip it.
    const frame = window.requestAnimationFrame(() => {
      if (started.current) return;
      started.current = true;
      void write();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [ready, report.generationStatus, write]);

  useEffect(() => {
    if (ready || failed) return;
    const timer = window.setInterval(() => void refresh(), 2500);
    return () => window.clearInterval(timer);
  }, [ready, failed, refresh]);

  const download = async () => {
    if (!ready || downloading) return;
    setDownloading(true); setPdfError(false);
    try { await downloadReportPdf({ id, locale, report }); }
    catch { setPdfError(true); }
    finally { setDownloading(false); }
  };

  return (
    <main className={`sb-page ${styles.page} ${ar ? styles.ar : ""}`}>
      <header className={styles.header}>
        <div className={styles.brand}>
          <SakanLogo height={54} priority />
          <span className={styles.brandName}>{ar ? "سكن الروح" : "Sakan eRouh"}</span>
        </div>
        <LanguageSwitcher variant="toggle" className="sb-lang" />
      </header>

      <div className={styles.content}>
        <section className={styles.intro} aria-labelledby="ready-title">
          <p className={styles.eyebrow}>{t("eyebrow")}</p>
          <h1 id="ready-title" className={styles.h1}>{t.rich("title", tags)}</h1>
          <p className={styles.lead}>{t("intro")}</p>
          {areaLabel && <span className={styles.chip}><span className={`sb-syn ${styles.chipDot}`} aria-hidden="true" />{areaLabel}</span>}
        </section>

        <div className={styles.cards}>
          <section className={styles.reportCard} aria-labelledby="ready-report-title">
            <div className={styles.reportHead}>
              <ReportIcon />
              <div className={styles.reportHeadText}>
                <h2 id="ready-report-title" className={styles.reportTitle}>{t.rich("reportTitle", tags)}</h2>
                <span className={styles.meta}>{t("reportMeta", { area: areaLabel ?? "" }).replace(/^\s*·\s*/, "")}</span>
              </div>
            </div>

            {failed ? (
              <div className={styles.problem} role="alert">
                <p>{ui("generationError")}</p>
                <button type="button" className={styles.download} onClick={() => void write()}>{ui("retry")}</button>
              </div>
            ) : (
              <>
                <button type="button" className={styles.download} onClick={download} disabled={!ready || downloading} aria-describedby={ready ? undefined : "ready-writing"}>
                  {ready && <DownloadIcon />}
                  {!ready ? ui.rich("writingHeadline", { em: (chunks) => chunks }) : downloading ? ui("preparingPdf") : t("download")}
                </button>
                {!ready && <p id="ready-writing" className={styles.writing} role="status">{ui("writingLine")}</p>}
                {pdfError && <p className={styles.writing} role="alert">{ui("pdfError")}</p>}
              </>
            )}

            <div className={styles.howTo}>
              <b className={styles.bold}>{t("howTitle")}</b>
              <span className={styles.howText}>{t.rich("how", tags)}</span>
            </div>
          </section>

          <section className={styles.callCard} aria-labelledby="ready-call-title">
            <div className={styles.callHead}>
              <span className={styles.avatar}><Image src="/images/imane-avatar.jpg" alt={t("avatarAlt")} width={56} height={56} /></span>
              <h2 id="ready-call-title" className={styles.callTitle}>{t("callTitle")}</h2>
            </div>
            <p>{areaLabel ? t.rich("callBody", { ...tags, area: ar ? areaLabel : areaLabel.toLowerCase() }) : t("callBodyNoArea")}</p>
            <div className={styles.questions}>
              <b className={styles.bold}>{t("questionsTitle")}</b>
              <ol className={styles.questionList}>
                {(t.raw("questions") as string[]).map((question) => <li key={question}>{question}</li>)}
              </ol>
            </div>
            {bookingUrl ? (
              <a href={bookingUrl} target="_blank" rel="noopener noreferrer" className={styles.book}>{t("book")}</a>
            ) : (
              <Link href="/next-steps" className={styles.book}>{t("book")}</Link>
            )}
            <p className={styles.note}>{t("note")}</p>
          </section>
        </div>

        <footer className={styles.footer}>
          <p className={styles.quote}>{t("quote")}</p>
          <p className={styles.disclaimer}>{t.rich("disclaimer", tags)}</p>
        </footer>
      </div>
    </main>
  );
}

function ReportIcon() {
  return (
    <svg width="56" height="68" viewBox="0 0 56 68" aria-hidden="true" fill="none" stroke="var(--sb-accent)" strokeWidth="1.3" strokeLinejoin="round" className={styles.reportIcon}>
      <path d="M6 4 H36 L50 18 V64 H6 Z" fill="var(--sb-white)" />
      <path d="M36 4 V18 H50" />
      <path d="M28 58 V30 M28 46 C24 43 21 40 19 38 M28 46 C32 43 35 40 37 38 M28 37 C26 35 25 33 24 31 M28 37 C30 35 31 33 32 31" stroke="var(--sb-dot)" strokeLinecap="round" />
      <circle cx="28" cy="30" r="1.8" fill="var(--sb-dot)" stroke="none" />
    </svg>
  );
}

function DownloadIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 2 V12 M4.5 7.5 L9 12 L13.5 7.5 M3 16 H15" />
    </svg>
  );
}
