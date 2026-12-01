import "server-only";

import OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";
import { generatedReportV2Schema, type FocusArea, type GeneratedReportV2 } from "./generatedReportV2";
import { localizedAnswersForReport, localizedArchetype } from "./localizedQuestionnaire";
import { bundledQuestionnaireSnapshot, type QuestionnaireSnapshot } from "./questionnaireSnapshot";
import { reportLanguageInstruction } from "./reportLocale";
import type { Answers, SakanResult, SupportedLocale } from "./schemas";

/**
 * Drop-in replacement for generateAiReport (v2 format).
 * Roles and scores come from calculateResult (normalized) — the model never picks them.
 */

type ReportV2Input = {
  answers: Answers;
  result: SakanResult;
  locale: SupportedLocale;
  focusArea: FocusArea; // answers["stuck-areas"] (now single choice, last question)
  firstName?: string | null; // from step 2 (name + email)
  snapshot?: QuestionnaireSnapshot;
};

const focusAreaLabels: Record<"en" | "ar", Record<FocusArea, string>> = {
  en: {
    body: "her body",
    money: "money",
    family: "family",
    place: "a place (where she lives, home, country, city)",
    relationships: "relationships",
    dream: "her dream (business, creative project, calling)",
  },
  ar: {
    body: "جسدها",
    money: "المال",
    family: "العائلة",
    place: "المكان (البيت، المدينة، البلد الذي تعيش فيه)",
    relationships: "العلاقات",
    dream: "حلمها (مشروعها، عملها الإبداعي، رسالتها)",
  },
};

const systemPromptV2 = `You write SakanBody Audit reports for Sakan eRouh, the somatic practice of Imane.

CORE MESSAGE — BELONGING
- Every protective role is a way her body learned to keep its place, to belong.
- Every rule she carries is a "silent promise" she keeps in order to belong.
- The direction is always: belonging to herself. Her patterns kept her safe and kept her place; nothing is wrong with her.
- Signature idea: "You don't have problems, you have patterns."

STRUCTURE
- Part one is ONLY about her chosen focus area. Everything in Part one must happen inside that area.
- Part two is her whole pattern, for later reading.
- Part one should be readable in about 10 minutes. Short sentences. Plain words. No jargon. No filler.

RULES
- Use the supplied dominant and secondary roles and their names exactly. Never invent, rename or re-score roles. Never mention the old names The Anticipator, The Performer or The Quiter.
- Ground every line in her answers. Quote or closely paraphrase her own free-text words wherever you can, especially in silentPromises and areaMoments.
- Do not invent events, people, ages, places, diagnoses or details she did not share.
- Use gentle tentative framing for interpretations ("your answers suggest", "this may point to") without overusing it.
- Never blame. Name the cost with compassion.
- Do not diagnose, treat, or present this as therapy or medical advice.
- Never recommend AI tools, chatbots, apps, other coaches or therapists by name, and never suggest she uses AI to explore her report.
- Only one practice in the whole report: firstShift. Do not add practices or homework anywhere else.
- Return only JSON that matches the schema.

FIELDS
- focusArea: echo the supplied focus area id.
- openingLetter: 3–4 sentences. How she learned to keep her place (dominant + secondary role, in plain words), and how those promises now live inside her focus area. End with this idea: nothing here needs fixing, it needs seeing.
- dominantRole / secondaryRole: gift = one sentence on what this role gave her; burden = one sentence on what it costs her now.
- silentPromises: exactly 4 short first-person rules (max 12 words each), drawn from her answers (e.g. as-long-as, unspoken-rules, felt-cost, most-forbidden, dream-shield). Written as she would say them to herself.
- areaMoments: exactly 5 everyday moments inside her focus area. moment = 2–4 word label (e.g. "Naming a price"); text = 1–2 sentences, second person, showing the promise in action. Use her real details (her dream, her words) when relevant.
- areaCosts: exactly 3 short phrases (max 8 words each): what the pattern costs her in this area.
- areaQuestion: the one old question underneath, written as a quote (e.g. "Am I allowed to receive without repaying?").
- firstShift: one small, body-based practice for 7 days inside her focus area. name = 2–4 words; intro = one sentence starting like "Every time you … this week:"; steps = exactly 3 short steps (one must involve the body: breath, feet, hand on chest…); eveningQuestion = one line contrasting what her body expected with what actually happened.
- ripple: exactly 3 other areas of her life (never the focus area). area = 1–3 word label; text = one sentence on how she'll feel the change there.
- callQuestions: exactly 3 questions to bring to her 45-minute conversation with Imane. The second one asks what happened when she practised her first shift (name it).
- wholePattern: exactly 8 themes, in this order:
  1. her dominant role
  2. her secondary role
  3. where it began (only what she shared about her home and childhood)
  4. the body's language (how her body reacts under pressure)
  5. what she's not allowed to want (shadow, forbidden desire)
  6. her dream and being seen
  7. who she is when the old role isn't needed (her quiet, freer self)
  8. from grip to guidance (each of her protectors gets a new job)
  label = short name (for 1 and 2 use the role name); title = 4–9 words, evocative; body = one paragraph of 80–120 words; question = one reflection question in first person.`;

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
  const dominant = localizedArchetype(locale, result.dominant);
  const secondary = localizedArchetype(locale, result.secondary);
  const roleFor = (id: SakanResult["dominant"], meta: typeof dominant) => ({
    id,
    name: meta.name,
    short: meta.short,
    promise: meta.promise,
    coreProtection: meta.coreProtection,
    bodyStrategy: meta.bodyStrategy,
    coreFear: meta.coreFear,
  });

  const languageRules =
    lang === "ar"
      ? `- ${reportLanguageInstruction(locale)}\n- Use these exact Arabic role names: المُراقِبة، الساعية، المُسالِمة، الدِّرع.\n- Keep the brand name "SakanBody" in Latin letters.\n- Keep her free-text words in the language she wrote them.`
      : `- ${reportLanguageInstruction(locale)}\n- Keep her free-text words in the language she wrote them.`;

  const response = await openai.responses.parse({
    model: process.env.OPENAI_REPORT_MODEL?.trim() || "gpt-5.5",
    input: [
      { role: "system", content: `${systemPromptV2}\n\nLANGUAGE\n${languageRules}` },
      {
        role: "user",
        content: JSON.stringify({
          task:
            lang === "ar"
              ? "اكتبي تقرير SakanBody (الإصدار 2) لهذه المرأة، مع التركيز في الجزء الأول على المجال الذي اختارته."
              : "Write this woman's SakanBody report (version 2), with Part one focused on the area she chose.",
          focusArea: { id: focusArea, meaning: focusAreaLabels[lang][focusArea] },
          firstName: firstName?.trim() || null,
          roles: {
            dominant: roleFor(result.dominant, dominant),
            secondary: roleFor(result.secondary, secondary),
          },
          scores: result.scores,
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
    max_output_tokens: Number(process.env.OPENAI_REPORT_MAX_OUTPUT_TOKENS ?? 9000),
    reasoning: { effort: "medium" },
    text: { format: zodTextFormat(generatedReportV2Schema, "sakanbody_report_v2") },
  });

  if (!response.output_parsed) throw new Error("The model did not return a structured v2 report.");
  const report = generatedReportV2Schema.parse(response.output_parsed);
  return { ...report, focusArea }; // trust the stored answer, not the echo
}
