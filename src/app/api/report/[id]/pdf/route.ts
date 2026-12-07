import { NextResponse } from "next/server";
import { requireReportAccess } from "@/lib/audit/access";
import { auditErrorResponse } from "@/lib/audit/http";
import PDFDocument from "pdfkit/js/pdfkit.standalone";
import { readFileSync } from "node:fs";
import path from "node:path";
import { z } from "zod";
import { archetypeOrder, archetypes } from "@/lib/archetypes";
import {
  generatedReportSchema,
  legacyReportBlockSchema,
  reportContentSchema,
  type GeneratedReport,
  type LegacyReportBlock,
  type ReportContent,
} from "@/lib/generatedReport";
import { normalizeProtectiveRoleCopy, roleScoreValue } from "@/lib/protectiveRoleCopy";
import { writePdfText } from "@/lib/pdfText";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import { getDictionary, localizedArchetype } from "@/lib/localizedQuestionnaire";
import { localeSchema, type SupportedLocale } from "@/lib/schemas";
import { isReportV2, type GeneratedReportV2 } from "@/lib/generatedReportV2";
import { renderReportHtml } from "@/lib/reportHtml";
import { htmlToPdf } from "@/lib/reportPdf";
import { tidyCalUrl } from "@/lib/booking";

export const runtime = "nodejs";
// v2 PDFs are printed by headless Chromium.
export const maxDuration = 60;

const unlockedStatuses = new Set(["paid", "demo_unlocked"]);

const resultRowSchema = z.object({
  dominant: z.enum(["anticipator", "performer", "harmonizer", "quiter"]),
  secondary: z.enum(["anticipator", "performer", "harmonizer", "quiter"]),
  scores: z.record(z.string(), z.number()).default({}),
  distribution: z.record(z.string(), z.number()),
});

type PdfResult = z.infer<typeof resultRowSchema>;

const pdfPayloadSchema = z.object({
  content: reportContentSchema,
  result: resultRowSchema,
  locale: localeSchema.catch("en").default("en"),
});

type PdfBlock = {
  title: string;
  body: string;
  reflectionPrompts: string[];
  practices: string[];
};

type PdfContent = {
  reportTitle: string;
  reportSubtitle: string;
  openingLetter: string;
  blocks: PdfBlock[];
  sevenDayPlan: GeneratedReport["sevenDayPlan"];
  disclaimer: string;
};

const pdfLabels = {
  en: {
    scores: "Protective Role Scores",
    dominant: "Dominant protective role",
    secondary: "Secondary protective role",
    day: "Day",
  },
  fr: {
    scores: "Scores des rôles protecteurs",
    dominant: "Rôle protecteur dominant",
    secondary: "Rôle protecteur secondaire",
    day: "Jour",
  },
  ar: {
    scores: "درجات أدوار الحماية",
    dominant: "دور الحماية الأساسي",
    secondary: "دور الحماية الثانوي",
    day: "اليوم",
  },
} as const;

const pdfFont = (locale: SupportedLocale, bold = false) =>
  locale === "ar" ? (bold ? "Arabic-Bold" : "Arabic") : bold ? "Helvetica-Bold" : "Helvetica";

const legacyToPdfContent = (
  blocks: LegacyReportBlock[],
  result: PdfResult,
  locale: SupportedLocale,
): PdfContent => {
  const dominant = localizedArchetype(locale, result.dominant);
  const secondary = localizedArchetype(locale, result.secondary);
  const [opening, ...rest] = blocks;

  return {
    reportTitle: dominant.name,
    reportSubtitle:
      locale === "ar"
        ? `${dominant.short} دور الحماية الثانوي لديك هو ${secondary.name}.`
        : locale === "fr"
          ? `${dominant.short} Votre rôle protecteur secondaire est ${secondary.name}.`
          : `${dominant.short} Your secondary protective role is ${secondary.name}.`,
    openingLetter: opening?.body ?? "Your answers have been gathered into this SakanBody Audit report.",
    blocks: rest.map((block) => ({
      title: normalizeProtectiveRoleCopy(block.title),
      body: normalizeProtectiveRoleCopy(block.body),
      reflectionPrompts: [],
      practices: (block.bullets ?? []).map(normalizeProtectiveRoleCopy),
    })),
    sevenDayPlan: [],
    disclaimer:
      locale === "ar"
        ? "هذا التقرير أداة للتأمل الذاتي، وليس نصيحة طبية أو تشخيصية أو علاجية."
        : locale === "fr"
          ? "Ce rapport est un outil d’introspection. Il ne constitue pas un avis médical, diagnostique ou thérapeutique."
          : "This report is a self-reflection tool. It is not medical, diagnostic, or therapeutic advice.",
  };
};

const toPdfContent = (content: ReportContent, result: PdfResult, locale: SupportedLocale): PdfContent =>
  generatedReportSchema.safeParse(content).success
    ? (content as GeneratedReport)
    : legacyToPdfContent(z.array(legacyReportBlockSchema).parse(content), result, locale);

const collectPdf = (doc: PDFKit.PDFDocument) =>
  new Promise<Buffer>((resolve, reject) => {
    const chunks: Buffer[] = [];

    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
  });

const writeHeading = (doc: PDFKit.PDFDocument, text: string, locale: SupportedLocale) => {
  doc.moveDown(0.8);
  doc.fillColor("#7c3c60").font(pdfFont(locale, true)).fontSize(20);
  writePdfText(doc, normalizeProtectiveRoleCopy(text), locale, { lineGap: 3 });
  doc.moveDown(0.35);
};

const writeBody = (doc: PDFKit.PDFDocument, text: string, locale: SupportedLocale, options: PDFKit.Mixins.TextOptions = {}) => {
  doc.fillColor("#352317").font(pdfFont(locale)).fontSize(11.5);
  writePdfText(doc, normalizeProtectiveRoleCopy(text), locale, { lineGap: 4, ...options });
};

const ensureSpace = (doc: PDFKit.PDFDocument, height = 120) => {
  if (doc.y + height > doc.page.height - doc.page.margins.bottom) {
    doc.addPage();
  }
};

const writeList = (doc: PDFKit.PDFDocument, items: string[], locale: SupportedLocale) => {
  for (const item of items) {
    ensureSpace(doc, 42);
    doc.fillColor("#6c4b37").font(pdfFont(locale)).fontSize(10.5);
    writePdfText(doc, `• ${normalizeProtectiveRoleCopy(item)}`, locale, {
      indent: 10,
      lineGap: 3,
    });
    doc.moveDown(0.25);
  }
};

const writeScoreRows = (doc: PDFKit.PDFDocument, result: PdfResult, locale: SupportedLocale) => {
  writeHeading(doc, pdfLabels[locale].scores, locale);

  for (const id of archetypeOrder) {
    const meta = archetypes[id];
    const score = roleScoreValue(result.scores[id] ?? result.distribution[id]);
    const x = doc.page.margins.left;
    const y = doc.y + 4;
    const width = doc.page.width - doc.page.margins.left - doc.page.margins.right;
    const barY = y + 22;

    ensureSpace(doc, 54);
    doc.fillColor("#352317").font(pdfFont(locale, true)).fontSize(10.5);
    if (locale === "ar") {
      writePdfText(doc, localizedArchetype(locale, id).name, locale, { width: width - 100 }, { x: x + 100, y });
      doc.font("Helvetica-Bold").text(`${score}/100`, x, y, { align: "left", width: 90 });
    } else {
      doc.text(localizedArchetype(locale, id).name, x, y, { continued: true });
      doc.text(`${score}/100`, { align: "right" });
    }
    doc.roundedRect(x, barY, width, 8, 4).fill("#eadbc5");
    doc.roundedRect(x, barY, (width * score) / 100, 8, 4).fill(meta.color);
    doc.y = barY + 22;
  }
};

const buildPdf = async (content: PdfContent, result: PdfResult, locale: SupportedLocale) => {
  const doc = new PDFDocument({
    autoFirstPage: false,
    margin: 54,
    size: "A4",
  });
  const dominant = localizedArchetype(locale, result.dominant);
  const secondary = localizedArchetype(locale, result.secondary);
  const reportUi = getDictionary(locale).reportUi;
  const pdf = collectPdf(doc);

  if (locale === "ar") {
    const arabicFont = readFileSync(path.join(process.cwd(), "public", "fonts", "NotoSansArabic.ttf"));
    doc.registerFont("Arabic", arabicFont);
    doc.registerFont("Arabic-Bold", arabicFont);
  }

  doc.addPage({ margin: 0 });
  doc.rect(0, 0, doc.page.width, doc.page.height).fill("#7c3c60");
  doc.fillColor("#f8d7ea").font(pdfFont(locale, true)).fontSize(11);
  writePdfText(
    doc,
    locale === "ar" ? "تقرير تقييم سكن بادي" : reportUi.reportEyebrow.toUpperCase(),
    locale,
    { characterSpacing: locale === "ar" ? 0 : 2, width: doc.page.width - 108 },
    { x: 54, y: 76 },
  );
  doc.fillColor("#fffaf2").font(pdfFont(locale, true)).fontSize(42);
  writePdfText(doc, normalizeProtectiveRoleCopy(content.reportTitle), locale, {
    lineGap: 8,
    width: doc.page.width - 108,
  }, { x: 54, y: 142 });
  doc.fillColor("#f8ead7").font(pdfFont(locale)).fontSize(16);
  writePdfText(doc, normalizeProtectiveRoleCopy(content.reportSubtitle), locale, {
    lineGap: 7,
    width: doc.page.width - 108,
  }, { x: 54, y: 300 });
  doc.fillColor("#f8ead7").font(pdfFont(locale)).fontSize(13);
  writePdfText(doc, `${pdfLabels[locale].dominant}: ${dominant.name}`, locale, { width: doc.page.width - 108 }, { x: 54, y: 706 });
  writePdfText(doc, `${pdfLabels[locale].secondary}: ${secondary.name}`, locale, { width: doc.page.width - 108 }, { x: 54, y: 728 });

  doc.addPage();
  writeHeading(doc, reportUi.openingLetter, locale);
  writeBody(doc, content.openingLetter, locale);
  writeScoreRows(doc, result, locale);

  for (const block of content.blocks) {
    ensureSpace(doc, 180);
    writeHeading(doc, block.title, locale);
    writeBody(doc, block.body, locale);

    if (block.reflectionPrompts.length) {
      writeHeading(doc, reportUi.reflection, locale);
      writeList(doc, block.reflectionPrompts, locale);
    }

    if (block.practices.length) {
      writeHeading(doc, reportUi.practices, locale);
      writeList(doc, block.practices, locale);
    }
  }

  if (content.sevenDayPlan.length) {
    doc.addPage();
    writeHeading(doc, reportUi.sevenDayPlan, locale);

    for (const item of content.sevenDayPlan) {
      ensureSpace(doc, 78);
      doc.fillColor("#7c3c60").font(pdfFont(locale, true)).fontSize(12);
      writePdfText(doc, `${pdfLabels[locale].day} ${item.day}: ${normalizeProtectiveRoleCopy(item.title)}`, locale);
      writeBody(doc, item.practice, locale);
      doc.fillColor("#6c4b37").font(locale === "ar" ? pdfFont(locale) : "Helvetica-Oblique").fontSize(10.5);
      writePdfText(doc, normalizeProtectiveRoleCopy(item.reflection), locale, { lineGap: 3 });
      doc.moveDown(0.7);
    }
  }

  ensureSpace(doc, 80);
  doc.moveDown();
  doc.fillColor("#6c4b37").font(pdfFont(locale)).fontSize(9.5);
  writePdfText(doc, normalizeProtectiveRoleCopy(content.disclaimer), locale, { lineGap: 3 });
  doc.end();

  return pdf;
};

const bookingUrl = (locale: SupportedLocale) => {
  const configured = tidyCalUrl(locale);
  if (configured) return configured;
  // Without a TidyCal link, point to the next-steps page (WhatsApp booking).
  const site = (process.env.NEXT_PUBLIC_SITE_URL?.trim() || "http://localhost:3000").replace(/\/$/, "");
  return `${site}/${locale === "ar" ? "ar" : "en"}/next-steps`;
};

const buildV2Pdf = (content: GeneratedReportV2, result: PdfResult, locale: SupportedLocale, firstName: string | null) =>
  htmlToPdf(
    renderReportHtml({
      content,
      locale,
      dominant: result.dominant,
      secondary: result.secondary,
      scores: Object.fromEntries(
        archetypeOrder.map((id) => [id, result.scores[id] ?? result.distribution[id] ?? 0]),
      ) as Record<(typeof archetypeOrder)[number], number>,
      roleNames: Object.fromEntries(
        archetypeOrder.map((id) => [id, localizedArchetype(locale, id).name]),
      ) as Record<(typeof archetypeOrder)[number], string>,
      rolePromises: Object.fromEntries(
        archetypeOrder.map((id) => [id, localizedArchetype(locale, id).promise]),
      ) as Record<(typeof archetypeOrder)[number], string>,
      firstName,
      bookingUrl: bookingUrl(locale),
    }),
  );

const pdfResponse = (pdf: Buffer, id: string) =>
  new Response(new Uint8Array(pdf), {
    headers: {
      "Cache-Control": "no-store",
      "Content-Disposition": `attachment; filename="sakanbody-report-${id}.pdf"`,
      "Content-Type": "application/pdf",
    },
  });

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const supabase = getSupabaseAdmin();

  if (!supabase) {
    return NextResponse.json(
      { ok: false, error: "Supabase is not configured." },
      { status: 503 },
    );
  }

  const { id } = await params;
  const locale = localeSchema.catch("en").parse(new URL(request.url).searchParams.get("locale") ?? undefined);
  const { data: report, error: reportError } = await supabase
    .from("reports")
    .select("id, session_id, result_id, payment_status, content, localized_content, result_locale, content_source, generation_status")
    .eq("id", id)
    .maybeSingle();

  if (reportError || !report) {
    return NextResponse.json(
      { ok: false, error: reportError ? "Could not read report." : "Report not found." },
      { status: reportError ? 500 : 404 },
    );
  }

  try { await requireReportAccess(request, report.session_id, report.payment_status); }
  catch (error) { return auditErrorResponse(error); }
  if (!unlockedStatuses.has(report.payment_status)) {
    return NextResponse.json(
      { ok: false, error: "Report is locked." },
      { status: 402 },
    );
  }

  if (report.content_source === "ai" && report.generation_status !== "ready") {
    return NextResponse.json(
      { ok: false, error: "AI report is not ready yet." },
      { status: 409 },
    );
  }

  const localizedContent = (report.localized_content && typeof report.localized_content === "object")
    ? report.localized_content as Record<string, unknown>
    : {};
  const content = reportContentSchema.parse(localizedContent[locale] ?? (report.result_locale === locale ? report.content : undefined));
  const { data: resultRow, error: resultError } = await supabase
    .from("archetype_results")
    .select("dominant, secondary, scores, distribution")
    .eq("id", report.result_id ?? report.id)
    .maybeSingle();

  if (resultError || !resultRow) {
    return NextResponse.json(
      { ok: false, error: resultError ? "Could not read result." : "Result not found." },
      { status: resultError ? 500 : 404 },
    );
  }

  const result = resultRowSchema.parse(resultRow);
  let pdf: Buffer;
  if (isReportV2(content)) {
    // The first name from the "Before we begin" page (older audits have none).
    const { data: sessionRow } = await supabase
      .from("anonymous_sessions")
      .select("first_name")
      .eq("id", report.session_id)
      .maybeSingle();
    const firstName = typeof sessionRow?.first_name === "string" ? sessionRow.first_name.trim() || null : null;
    pdf = await buildV2Pdf(content, result, locale, firstName);
  } else {
    pdf = await buildPdf(toPdfContent(content, result, locale), result, locale);
  }

  return pdfResponse(pdf, id);
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const parsed = pdfPayloadSchema.safeParse(await request.json());

  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "Invalid PDF payload." },
      { status: 400 },
    );
  }

  const { content, result, locale } = parsed.data;
  // v2 PDFs are rendered from the stored report only (GET), never from a posted payload.
  if (isReportV2(content)) {
    return NextResponse.json(
      { ok: false, error: "Download this report with GET." },
      { status: 400 },
    );
  }
  const pdf = await buildPdf(toPdfContent(content, result, locale), result, locale);

  return pdfResponse(pdf, id);
}
