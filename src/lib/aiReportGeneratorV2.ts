import "server-only";

import { readFileSync } from "node:fs";
import path from "node:path";
import OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";
import { archetypeOrder } from "./archetypes";
import { generatedReportV2Schema, type FocusArea, type GeneratedReportV2 } from "./generatedReportV2";
import { localizedAnswersForReport, localizedArchetype } from "./localizedQuestionnaire";
import { bundledQuestionnaireSnapshot, type QuestionnaireSnapshot } from "./questionnaireSnapshot";
import { reportLanguageInstruction } from "./reportLocale";
import type { Answers, SakanResult, SupportedLocale } from "./schemas";

/**
 * Writes the v2 report. The system instructions are Imane's validated writing
 * instructions, read from sakanbody-report-instructions.md in the repo root (edit that
 * file to change how reports are written). Roles and scores come from calculateResult;
 * the model never picks them.
 */

type ReportV2Input = {
  answers: Answers;
  result: SakanResult;
  locale: SupportedLocale;
  focusArea: FocusArea; // answers["stuck-areas"] (single choice, last question)
  firstName?: string | null; // from step 2 (name + email)
  snapshot?: QuestionnaireSnapshot;
};

export const REPORT_INSTRUCTIONS_FILE = "sakanbody-report-instructions.md";

// The Arabic report is long. Reasoning tokens count towards this limit too, so it is set
// well above the longest report; OPENAI_REPORT_MAX_OUTPUT_TOKENS can raise it, never lower it.
export const MIN_REPORT_OUTPUT_TOKENS = 32000;

let instructionsCache: string | null = null;

/** The instructions file without section 8, which is a note for the developer, not the writer. */
export function reportInstructions(): string {
  instructionsCache ??= readFileSync(path.join(process.cwd(), REPORT_INSTRUCTIONS_FILE), "utf8")
    .replace(/\r\n/g, "\n")
    .split(/\n## 8\. /)[0]
    .replace(/\n-{3,}\s*$/, "")
    .trim();
  return instructionsCache;
}

export const reportMaxOutputTokens = () =>
  Math.max(MIN_REPORT_OUTPUT_TOKENS, Number(process.env.OPENAI_REPORT_MAX_OUTPUT_TOKENS) || 0);

// Where each part of section 6 goes in the JSON, plus what the input contains.
const appNotes = `## How to return the report

INPUT
- protectors: all four protectors, with their name (use it exactly), promise, score (0 to 100) and "driving" (true for the two highest; the first one listed is the strongest). Never rename or re-score them.
- Protector ids: anticipator = The Watcher, harmonizer = The Harmonizer, performer = The Striver, quiter = The Shield. Never write the ids, and never the old names The Anticipator, The Performer or The Quiter.
- focusArea: the area she chose. firstName: her first name, or null; when it is null, write the opening letter without a name.
- answers: her answers by question. Multiple-choice answers are the option labels she picked; text answers are her own words.
- themes: patterns the scoring noticed in her multiple-choice answers.
- Never recommend AI tools, chatbots, apps, or other coaches or therapists by name.

OUTPUT
Return only JSON that matches the schema. Each field holds one part of section 6:
- focusArea: the supplied focus area id.
- openingLetter: the Opening letter, one string per paragraph (2 or 3).
- protectorsInArea: 01. One line per protector, all four, on how it shows up in the chosen area. The page already shows each protector's name, score and promise beside the line, so don't repeat them.
- silentPromises: 02. The 3 to 5 promises, in the first person, in her words or close to them.
- promisesTogether: 02. The short paragraph that reads them together as one sentence, and why the chosen area asks her to break them.
- areaMoments: 03. Exactly 5 moments. moment = a short label (2 to 5 words); text = 2 or 3 sentences, naming the protector that is acting.
- fourProtectorsMoment: 03, "One moment, four protectors". moment = a short label for that single moment; scene = the short scene, with all four protectors named and acting.
- whyThisArea: 03, "Why [area], of all places".
- areaCosts: 03, "What it costs you". Exactly 3. cost = a short label; explanation = 2 or 3 sentences about her real life.
- areaQuestion: 03. The underlying question, as plain text (the page sets it in italics).
- firstShift: 04. name = 2 to 4 words; intro = one sentence on when she practises it; steps = 2 to 4 simple, bodily steps; whyItWorks; whatYouMayNotice; whenItFeelsHard; tracker = one short line on what she marks on each day of the 7-day tracker; eveningQuestion = the evening reflection question.
- ripple: 05. Exactly 3 other life areas, never the chosen one. area = a 1 to 3 word label; text = a short paragraph.
- callQuestions: 06. Exactly 3, in this order: what in the report touched her body; the practice (name it); what she wants to feel differently in the area.
- wholePattern: Part two. The 8 sections in the order given in section 6, fewer only where you merged one into its neighbour. label = a short name (the protector's name for the first two); title = 4 to 9 words; answersShow, livesInYou, gift, cost, lineToKeep and toSitWith are the five beats ("Gift and cost" is split into gift and cost).
- closingNote: the Closing note.
The page adds the headings, scores, promises, booking button and disclaimer itself; don't write them.`;

const focusAreaLabels: Record<"en" | "ar", Record<FocusArea, string>> = {
  en: {
    body: "her body",
    money: "money",
    family: "family",
    place: "a place (where she lives, home, country, city)",
    relationships: "relationships",
    dream: "her dream (something she longs to create, do or become)",
  },
  ar: {
    body: "جسدها",
    money: "المال",
    family: "العائلة",
    place: "المكان (البيت، المدينة، البلد الذي تعيش فيه)",
    relationships: "العلاقات",
    dream: "حلمها (ما تتوق إلى أن تصنعه أو تفعله أو تصبحه)",
  },
};

export async function generateAiReportV2({
  answers,
  result,
  locale,
  focusArea,
  firstName,
  snapshot = bundledQuestionnaireSnapshot,
}: ReportV2Input): Promise<GeneratedReportV2> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey?.trim()) throw new Error("OPENAI_API_KEY is not configured.");
  const openai = new OpenAI({ apiKey });

  const lang = locale === "ar" ? "ar" : "en";
  const driving = [result.dominant, result.secondary];
  const protectors = [...driving, ...archetypeOrder.filter((id) => !driving.includes(id))].map((id) => {
    const meta = localizedArchetype(locale, id);
    return {
      id,
      name: meta.name,
      promise: meta.promise,
      score: Math.round(result.scores[id] ?? 0),
      driving: driving.includes(id),
      coreProtection: meta.coreProtection,
      bodyStrategy: meta.bodyStrategy,
      coreFear: meta.coreFear,
    };
  });

  const languageRules =
    lang === "ar"
      ? `- ${reportLanguageInstruction(locale)}\n- Use these exact Arabic role names: المُراقِبة، الساعية، المُسالِمة، الدِّرع.\n- Keep the brand name "SakanBody" in Latin letters.\n- Keep her free-text words in the language she wrote them.`
      : `- ${reportLanguageInstruction(locale)}\n- Keep her free-text words in the language she wrote them.`;

  const maxOutputTokens = reportMaxOutputTokens();
  // Streamed so the connection never sits silent for minutes while the long report is
  // written (proxies and network gateways drop idle connections).
  const stream = await openai.responses.create({
    stream: true,
    model: process.env.OPENAI_REPORT_MODEL?.trim() || "gpt-5.5",
    input: [
      { role: "system", content: `${reportInstructions()}\n\n---\n\n${appNotes}\n\nLANGUAGE\n${languageRules}` },
      {
        role: "user",
        content: JSON.stringify({
          task:
            lang === "ar"
              ? "اكتبي تقرير SakanBody لهذه المرأة، مع التركيز في الجزء الأول على المجال الذي اختارته."
              : "Write this woman's SakanBody report, with Part one focused on the area she chose.",
          focusArea: { id: focusArea, meaning: focusAreaLabels[lang][focusArea] },
          firstName: firstName?.trim() || null,
          protectors,
          themes: {
            keyPatterns: result.keyPatterns,
            shadowThemes: result.shadowThemes,
            dreamSabotageThemes: result.dreamSabotageThemes,
            protectionThemes: result.protectionThemes,
          },
          answers: localizedAnswersForReport(answers, locale, snapshot),
        }),
      },
    ],
    max_output_tokens: maxOutputTokens,
    reasoning: { effort: "medium" },
    text: { format: zodTextFormat(generatedReportV2Schema, "sakanbody_report_v2") },
  });

  let response: OpenAI.Responses.Response | undefined;
  for await (const event of stream) {
    if (event.type === "response.completed" || event.type === "response.incomplete" || event.type === "response.failed") {
      response = event.response;
    } else if (event.type === "error") {
      throw new Error(`The report could not be written (${event.message}).`);
    }
  }
  if (!response || response.status === "failed") {
    throw new Error(`The report could not be written (${response?.error?.message ?? "the connection closed early"}).`);
  }
  // A report that hit the limit is unfinished JSON: fail loudly rather than save part of it.
  if (response.status === "incomplete") {
    throw new Error(`The report was cut off before it was finished (${response.incomplete_details?.reason ?? "unknown reason"}).`);
  }
  const usage = response.usage;
  if (usage) {
    console.info(`[report v2] ${lang}: ${usage.output_tokens} output tokens (${usage.output_tokens_details?.reasoning_tokens ?? 0} reasoning) of ${maxOutputTokens}`);
  }
  const text = response.output
    .flatMap((item) => (item.type === "message" ? item.content : []))
    .map((part) => (part.type === "output_text" ? part.text : ""))
    .join("");
  if (!text) throw new Error("The model did not return a structured v2 report.");
  const report = generatedReportV2Schema.parse(JSON.parse(text));
  return { ...report, focusArea }; // trust the stored answer, not the echo
}
