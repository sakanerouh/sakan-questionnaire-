"use client";

import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { SakanFooter, SakanStatus, SakanTop, withBdi } from "@/components/sakan/Brand";
import { BookingCard, MainRoleCard, RoleBars } from "@/components/sakan/ReportReady";
import { ReportWritingScreen } from "@/components/sakan/ReportWritingScreen";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import {
  isGeneratedReport,
  type GeneratedReport,
  type ReportContent,
} from "@/lib/generatedReport";
import { isReportV2, type GeneratedReportV2 } from "@/lib/generatedReportV2";
import { normalizeProtectiveRoleCopy } from "@/lib/protectiveRoleCopy";
import type { SakanResult } from "@/lib/schemas";
import { PracticeCard } from "./PracticeCard";
import { ReportSection } from "./ReportSection";
import { ReportV2View } from "./ReportV2View";

type LoadedReport = {
  content: ReportContent | null;
  contentSource: string;
  generationError?: string | null;
  generationStatus: string;
  paymentStatus: string;
  result: SakanResult;
};

type ReportApiResponse = {
  report?: LoadedReport;
};

export function ReportPageClient({ id, bookingUrl }: { id: string; bookingUrl?: string }) {
  const locale = useLocale() as AppLocale;
  const t = useTranslations("reportUi");
  const roles = useTranslations("archetypes");
  const v2 = useTranslations("reportV2");
  const ready = useTranslations("reportReady");
  const mountedRef = useRef(true);
  const [report, setReport] = useState<LoadedReport | null>(null);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [generationAttempted, setGenerationAttempted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    const checkoutId = new URLSearchParams(window.location.search).get("checkout_session_id");
    if (!checkoutId) return;
    let cancelled = false;
    void (async () => {
      // Legacy returns also reconcile with Stripe if their webhook is delayed.
      const response = await fetch(`/api/report/${encodeURIComponent(id)}?locale=${locale}`, { cache: "no-store" });
      if (!response.ok) return;
      const data = await response.json();
      if (cancelled || !data.report?.result?.sessionId) return;
      const verified = await fetch("/api/checkout/verify", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId: data.report.result.sessionId, checkoutId }) });
      if (!cancelled && verified.ok) window.location.replace(window.location.pathname);
    })().catch(() => undefined);
    return () => { cancelled = true; };
  }, [id, locale]);

  const fetchReport = useCallback(
    async ({ quiet = false }: { quiet?: boolean } = {}) => {
      if (!quiet) {
        setLoading(true);
        setLoadFailed(false);
      }

      try {
        const response = await fetch(`/api/report/${encodeURIComponent(id)}?locale=${locale}`, {
          cache: "no-store",
          signal: AbortSignal.timeout(20_000),
        });

        if (!response.ok) {
          if (mountedRef.current && !quiet) {
            setLoadFailed(response.status !== 404);
          }
          return null;
        }

        const data = (await response.json()) as ReportApiResponse;

        if (!data.report) {
          throw new Error("Report response is missing.");
        }

        if (mountedRef.current && data.report) {
          setReport(data.report);
        }

        return data.report ?? null;
      } catch {
        if (mountedRef.current && !quiet) {
          setReport(null);
          setLoadFailed(true);
        }

        return null;
      } finally {
        if (mountedRef.current && !quiet) {
          setLoading(false);
        }
      }
    },
    [id, locale],
  );

  const generateReport = useCallback(async () => {
    setGenerating(true);
    setReport((current) =>
      current
        ? {
            ...current,
            generationError: null,
            generationStatus: "generating",
          }
        : current,
    );

    try {
      const response = await fetch(`/api/report/${encodeURIComponent(id)}/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ locale }),
      });
      const data = (await response.json()) as {
        content?: GeneratedReport | GeneratedReportV2;
        error?: string;
      };

      if (!response.ok || !data.content) {
        throw new Error(data.error || t("generationError"));
      }

      const content = data.content;

      setReport((current) =>
        current
          ? {
              ...current,
              content,
              contentSource: "ai",
              generationError: null,
              generationStatus: "ready",
            }
          : current,
      );
    } catch (error) {
      const latest = await fetchReport({ quiet: true });

      if (
        latest &&
        latest.contentSource !== "fallback" &&
        (isGeneratedReport(latest.content) || isReportV2(latest.content))
      ) {
        return;
      }

      const message = error instanceof Error ? error.message : t("generationError");

      setReport((current) =>
        current
          ? {
              ...current,
              generationError: message,
              generationStatus: "failed",
            }
          : current,
      );
    } finally {
      setGenerating(false);
      setGenerationAttempted(true);
      void fetchReport({ quiet: true });
    }
  }, [fetchReport, id, locale, t]);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      void fetchReport();
    });

    return () => window.cancelAnimationFrame(frame);
  }, [fetchReport]);

  const generatedContent = useMemo(
    () =>
      report && report.contentSource !== "fallback" && isGeneratedReport(report.content)
        ? report.content
        : null,
    [report],
  );
  const v2Content = useMemo(
    () =>
      report && report.contentSource !== "fallback" && isReportV2(report.content)
        ? report.content
        : null,
    [report],
  );
  const hasContent = Boolean(generatedContent || v2Content);
  const unlocked = report
    ? ["paid", "demo_unlocked"].includes(report.paymentStatus)
    : false;

  useEffect(() => {
    if (!report || hasContent || !unlocked || generating || generationAttempted) {
      return;
    }

    if (report.generationStatus === "failed") {
      return;
    }

    const frame = window.requestAnimationFrame(() => {
      void generateReport();
    });

    return () => window.cancelAnimationFrame(frame);
  }, [
    generateReport,
    hasContent,
    generating,
    generationAttempted,
    report,
    unlocked,
  ]);

  useEffect(() => {
    if (!report || hasContent || !unlocked || report.generationStatus === "failed") {
      return;
    }

    const shouldPoll =
      generating ||
      generationAttempted ||
      report.generationStatus === "generating" ||
      report.generationStatus === "ready";

    if (!shouldPoll) {
      return;
    }

    const interval = window.setInterval(() => {
      void fetchReport({ quiet: true });
    }, 2500);

    return () => window.clearInterval(interval);
  }, [
    fetchReport,
    hasContent,
    generating,
    generationAttempted,
    report,
    unlocked,
  ]);

  if (loading || !report) {
    return (
      <SakanStatus
        title={loading ? t("openingReport") : loadFailed ? t("loadErrorTitle") : t("notFound")}
        body={loading ? t("checking") : loadFailed ? t("loadErrorBody") : t("notFoundBody")}
        busy={loading}
      >
        {!loading && (
          loadFailed ? (
            <button type="button" onClick={() => void fetchReport()} className="sb-btn">
              {t("retryLoading")}
            </button>
          ) : (
            <Link href="/questionnaire/start" className="sb-btn">
              {t("begin")}
            </Link>
          )
        )}
      </SakanStatus>
    );
  }

  const generationFailed = report.generationStatus === "failed";

  if (!hasContent && unlocked && !generationFailed) {
    return <ReportWritingScreen />;
  }

  const dominantName = roles(`${report.result.dominant}.name`);
  const secondaryName = roles(`${report.result.secondary}.name`);
  const pdfAvailable = hasContent;
  const downloadPdf = async () => {
    if (!pdfAvailable || downloadingPdf) return;

    setDownloadingPdf(true);
    setPdfError(null);

    try {
      // v2 PDFs are rendered on the server from the stored report.
      const response = v2Content
        ? await fetch(`/api/report/${encodeURIComponent(id)}/pdf?locale=${locale}`, { cache: "no-store" })
        : await fetch(`/api/report/${encodeURIComponent(id)}/pdf`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              content: report.content,
              result: report.result,
              locale,
            }),
          });

      if (!response.ok) {
        throw new Error(t("pdfError"));
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `sakanbody-report-${id}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      setPdfError(error instanceof Error ? error.message : t("pdfError"));
    } finally {
      setDownloadingPdf(false);
    }
  };

  const title = generatedContent
    ? normalizeProtectiveRoleCopy(generatedContent.reportTitle)
    : v2Content
      ? <>{v2("hello")} <em>{v2(`areaIn.${v2Content.focusArea}`)}</em></>
      : dominantName;
  const subtitle = generatedContent
    ? normalizeProtectiveRoleCopy(generatedContent.reportSubtitle)
    : v2Content
      ? null
      : t("fallbackSubtitle", { dominant: roles(`${report.result.dominant}.short`), secondary: secondaryName });
  const sectionLabel = "text-[.78rem] font-medium tracking-[.2em] text-sb-accent uppercase rtl:tracking-normal rtl:normal-case";

  return (
    <main className="sb-page">
      <SakanTop>
        <LanguageSwitcher theme="sakan" className="shrink-0" />
      </SakanTop>
      <div className="sb-wrap sb-fade-in flex flex-col gap-[18px]">
        <Link href="/questionnaire/result" className="sb-btn sb-btn--text -my-2 self-start">
          {t("back")}
        </Link>
        {v2Content && <span className="sb-chip self-start">{v2(`area.${v2Content.focusArea}`)}</span>}
        <p className="sb-eyebrow">{withBdi(ready("eyebrow"))}</p>
        <h1 className="sb-h1">{title}</h1>
        {subtitle && <p className="sb-lead">{subtitle}</p>}
        <MainRoleCard role={report.result.dominant} />

        {pdfAvailable && (
          <>
            <button type="button" onClick={downloadPdf} disabled={downloadingPdf} className="sb-btn w-full">
              {downloadingPdf ? t("preparingPdf") : t("downloadPdf")}
            </button>
            {pdfError && <p role="alert" className="m-0 text-sm text-sb-accent">{pdfError}</p>}
          </>
        )}
        {hasContent && unlocked && <BookingCard bookingUrl={bookingUrl} />}

        {!hasContent && unlocked && generationFailed && (
          <section className="sb-card flex flex-col items-start gap-3 p-6" role="alert">
            <h2 className="font-sb-serif text-[1.6rem] leading-tight font-normal">{t("generationError")}</h2>
            {report.generationError && <p className="sb-lead">{report.generationError}</p>}
            <button type="button" onClick={generateReport} disabled={generating} className="sb-btn">
              {t("retry")}
            </button>
          </section>
        )}

        {!hasContent && !unlocked && report.paymentStatus !== "local" && (
          <section className="sb-card flex flex-col gap-3 p-6">
            <h2 className="font-sb-serif text-[1.6rem] leading-tight font-normal">{t("lockedTitle")}</h2>
            <p className="sb-lead">{t("lockedBody")}</p>
          </section>
        )}

        {!v2Content && (
          <section className="sb-card sb-card--line p-6">
            <RoleBars scores={report.result.scores} dominant={report.result.dominant} secondary={report.result.secondary} />
          </section>
        )}

        {hasContent && <div className="sb-divider my-3" aria-hidden />}

        {v2Content && <ReportV2View content={v2Content} result={report.result} bookingUrl={bookingUrl} />}

        {generatedContent && (
          <div className="flex flex-col gap-5">
            <ReportSection
              block={{
                title: t("openingLetter"),
                body: normalizeProtectiveRoleCopy(generatedContent.openingLetter),
              }}
            />
            {generatedContent.blocks.map((block) => (
              <section key={block.title} className="sb-card flex flex-col gap-4 p-6 sm:p-8">
                <h2 className="font-sb-serif text-[1.7rem] leading-tight font-normal">
                  {normalizeProtectiveRoleCopy(block.title)}
                </h2>
                <p className="m-0">{normalizeProtectiveRoleCopy(block.body)}</p>
                <div className="grid gap-4 lg:grid-cols-2">
                  <div>
                    <h3 className={sectionLabel}>{t("reflection")}</h3>
                    <ul className="m-0 mt-3 grid list-none gap-3 p-0">
                      {block.reflectionPrompts.map((prompt) => (
                        <li key={prompt} className="rounded-2xl bg-sb-white p-4 text-sm leading-6 text-sb-ink-soft">
                          {normalizeProtectiveRoleCopy(prompt)}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h3 className={sectionLabel}>{t("practices")}</h3>
                    <div className="mt-3 grid gap-3">
                      {block.practices.map((practice) => (
                        <PracticeCard key={practice} practice={normalizeProtectiveRoleCopy(practice)} />
                      ))}
                    </div>
                  </div>
                </div>
              </section>
            ))}
            <section className="sb-card sb-card--line flex flex-col gap-5 p-6 sm:p-8">
              <h2 className="font-sb-serif text-[1.7rem] leading-tight font-normal">{t("sevenDayPlan")}</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {generatedContent.sevenDayPlan.map((item) => (
                  <div key={`${item.day}-${item.title}`} className="flex flex-col gap-3 rounded-2xl bg-sb-blush p-5">
                    <p className="m-0 text-sm font-medium text-sb-accent">
                      {t("day", { day: item.day })}: {normalizeProtectiveRoleCopy(item.title)}
                    </p>
                    <p className="m-0 leading-7">{normalizeProtectiveRoleCopy(item.practice)}</p>
                    <p className="m-0 text-sm leading-6 text-sb-ink-soft">{normalizeProtectiveRoleCopy(item.reflection)}</p>
                  </div>
                ))}
              </div>
              <p className="m-0 text-sm leading-6 text-sb-ink-soft">
                {normalizeProtectiveRoleCopy(generatedContent.disclaimer)}
              </p>
            </section>
          </div>
        )}

        {!v2Content && <SakanFooter quote={ready("brandQuote")} />}
      </div>
    </main>
  );
}
