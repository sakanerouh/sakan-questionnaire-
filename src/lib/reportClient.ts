"use client";

import { isGeneratedReport, type ReportContent } from "@/lib/generatedReport";
import { isReportV2 } from "@/lib/generatedReportV2";
import type { SakanResult } from "@/lib/schemas";

/** A report as /api/report/[id] returns it. */
export type LoadedReport = {
  content: ReportContent | null;
  contentSource: string;
  generationError?: string | null;
  generationStatus: string;
  paymentStatus: string;
  result: SakanResult;
};

export const isUnlocked = (report: Pick<LoadedReport, "paymentStatus">) =>
  ["paid", "demo_unlocked"].includes(report.paymentStatus);

/** True once the written report (v1 or v2) is saved, so it can be read and downloaded. */
export const hasReportContent = (report: LoadedReport) =>
  report.contentSource !== "fallback" && (isGeneratedReport(report.content) || isReportV2(report.content));

/**
 * Downloads the report as a PDF. v2 reports are rendered on the server from the stored
 * report; older (v1) reports are rendered from the content the page already has.
 */
export async function downloadReportPdf({ id, locale, report }: { id: string; locale: string; report: LoadedReport }) {
  const response = isReportV2(report.content)
    ? await fetch(`/api/report/${encodeURIComponent(id)}/pdf?locale=${locale}`, { cache: "no-store" })
    : await fetch(`/api/report/${encodeURIComponent(id)}/pdf`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: report.content, result: report.result, locale }),
      });
  if (!response.ok) throw new Error(`PDF request failed (${response.status})`);

  const blob = await response.blob();
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `sakanbody-report-${id}.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}
