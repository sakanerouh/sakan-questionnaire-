"use client";

import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { SakanStatus, SakanTop } from "@/components/sakan/Brand";
import { ReportReadyPage } from "@/components/sakan/ReportReadyPage";
import { Link, useRouter } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { useQuestionnaireStore } from "@/lib/questionnaireStore";
import type { SakanResult } from "@/lib/schemas";
import { focusAreaFromAnswers } from "@/lib/generatedReportV2";
import { isUnlocked, type LoadedReport } from "@/lib/reportClient";
import { ResultTeaser } from "./ResultTeaser";

export function ResultPageClient({ bookingUrl }: { bookingUrl?: string }) {
  const router = useRouter();
  const locale = useLocale() as AppLocale;
  const t = useTranslations("resultUi");
  const [mounted, setMounted] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [report, setReport] = useState<LoadedReport | null>(null);
  const [accessError, setAccessError] = useState(false);
  const [accessAttempt, setAccessAttempt] = useState(0);
  const checkout = useTranslations("auditCheckout");
  const { sessionId, email, answers, result, setResult } = useQuestionnaireStore();

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setMounted(true));

    return () => window.cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (!mounted) return;

    if (!Object.keys(answers).length) {
      router.replace("/questionnaire/start");
      return;
    }

    if (result) return;

    let cancelled = false;

    const analyze = async () => {
      try {
        const response = await fetch("/api/questionnaire/session", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sessionId, email, answers, locale, completed: true }),
        });
        const data = (await response.json()) as { result?: SakanResult; error?: string };

        if (!response.ok || !data.result) {
          throw new Error(data.error || t("preparing"));
        }

        if (!cancelled) {
          setResult(data.result);
        }
      } catch (error) {
        if (!cancelled) {
          setAnalysisError(
            error instanceof Error ? error.message : t("preparing"),
          );
        }
      }
    };

    void analyze();

    return () => {
      cancelled = true;
    };
  }, [answers, email, locale, mounted, result, router, sessionId, setResult, t]);

  useEffect(() => {
    if (!mounted || !result) return;
    const controller = new AbortController();
    fetch(`/api/report/${encodeURIComponent(result.id)}?locale=${locale}`, { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("Report access could not be checked.");
        const data = (await response.json()) as { report: LoadedReport };
        if (!controller.signal.aborted) {
          setReport(data.report);
          setAccessError(false);
        }
      }).catch(() => { if (!controller.signal.aborted) setAccessError(true); });
    return () => controller.abort();
  }, [mounted, result, locale, accessAttempt]);

  if (!mounted || !result || !report) {
    return (
      <SakanStatus
        body={accessError ? checkout("accessError") : analysisError ?? t("preparing")}
        busy={!accessError && !analysisError}
      >
        {accessError && (
          <button className="sb-btn" type="button" onClick={() => { setAccessError(false); setAccessAttempt((value) => value + 1); }}>
            {checkout("retry")}
          </button>
        )}
      </SakanStatus>
    );
  }

  // Paid audits: step 4, "Your report is ready".
  if (isUnlocked(report)) {
    return <ReportReadyPage result={result} area={focusAreaFromAnswers(answers)} bookingUrl={bookingUrl} initialReport={report} />;
  }

  // Older audits that pay after the questions.
  return (
    <main className="sb-page">
      <SakanTop>
        <LanguageSwitcher theme="sakan" className="shrink-0" />
      </SakanTop>
      <div className="sb-wrap">
        <Link href="/questionnaire/start" className="sb-btn sb-btn--text mb-1">
          {t("returnToAnswers")}
        </Link>
      </div>
      <ResultTeaser result={result} />
    </main>
  );
}
