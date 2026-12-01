import "server-only";

import OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";
import { generatedReportSchema, type GeneratedReport } from "./generatedReport";
import { localizedAnswersForReport, localizedArchetype } from "./localizedQuestionnaire";
import { calculateResult } from "./scoring";
import { bundledQuestionnaireSnapshot, type QuestionnaireSnapshot } from "./questionnaireSnapshot";
import { reportLanguageInstruction } from "./reportLocale";
import type { Answers, SakanResult, SupportedLocale } from "./schemas";

type ResultGenerationInput = {
  sessionId: string;
  answers: Answers;
  locale: SupportedLocale;
  snapshot?: QuestionnaireSnapshot;
};

type ReportGenerationInput = {
  answers: Answers;
  result: SakanResult;
  locale: SupportedLocale;
  snapshot?: QuestionnaireSnapshot;
};

const systemPrompt = `You write premium SakanBody Audit reports.

Rules:
- Preserve the supplied dominant and secondary protective roles exactly. Do not invent a new role.
- Ground every insight in the supplied questionnaire answers and score data.
- Use direct, soulful, specific language. Be profound without becoming vague.
- Use phrases like "your answers suggest", "this may point to", and "one possible pattern is".
- Do not diagnose, treat, or claim to provide therapy or medical advice.
- Do not invent childhood events, trauma, identities, or facts not present in the answers.
- Use the supplied protective role names exactly. Do not use retired names like The Anticipator, The Performer, or The Quiter.
- If you mention numeric role strength, use only the supplied 0-100 intensity scores. Do not call them percentages, do not add percent signs, and do not mention distribution shares.
- Avoid generic filler. Make the report useful, concrete, and compassionate.
- Return only structured JSON that matches the schema.`;

const createOpenAIClient = () => {
  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey?.trim()) {
    throw new Error("OPENAI_API_KEY is not configured.");
  }

  return new OpenAI({ apiKey });
};

const getReportModel = () => process.env.OPENAI_REPORT_MODEL?.trim() || "gpt-5.5";
const getReportMaxOutputTokens = () =>
  Number(process.env.OPENAI_REPORT_MAX_OUTPUT_TOKENS ?? 9000);

/**
 * Roles, scores and distribution come from the deterministic, normalized scoring in
 * calculateResult. The model no longer picks or re-scores roles.
 */
export async function generateAiResult({
  sessionId,
  answers,
  locale,
  snapshot = bundledQuestionnaireSnapshot,
}: ResultGenerationInput): Promise<SakanResult> {
  return calculateResult(sessionId, answers, locale, snapshot.screens);
}

export async function generateAiReport({
  answers,
  result,
  locale,
  snapshot = bundledQuestionnaireSnapshot,
}: ReportGenerationInput): Promise<GeneratedReport> {
  const openai = createOpenAIClient();
  const dominant = localizedArchetype(locale, result.dominant);
  const secondary = localizedArchetype(locale, result.secondary);
  const model = getReportModel();

  const response = await openai.responses.parse({
    model,
    input: [
      {
        role: "system",
        content: `${systemPrompt}\n- ${reportLanguageInstruction(locale)}\n- Keep user-written free-text responses in their original language and do not translate them.`,
      },
      {
        role: "user",
        content: JSON.stringify({
          task:
            locale === "fr"
              ? "Créez un rapport introspectif personnalisé et approfondi de 8 à 12 pages à partir de ce résultat."
              : locale === "ar"
                ? "أنشئي تقريرًا شخصيًا عميقًا للتأمل الذاتي من 8 إلى 12 صفحة استنادًا إلى هذه النتيجة."
              : "Create a premium 8-12 page custom self-reflection report from this questionnaire result.",
          reportShape: {
            blocks:
              "Write 8 to 10 deep sections. Each section needs a title, a substantial body, reflection prompts, and practical practices.",
            sevenDayPlan:
              "Write exactly 7 days. Each day needs one practice and one reflection.",
            disclaimer:
              "Include a clear self-reflection disclaimer, not medical or therapeutic advice.",
          },
          scoredResult: {
            dominant: {
              id: result.dominant,
              name: dominant.name,
              short: dominant.short,
              coreProtection: dominant.coreProtection,
              bodyStrategy: dominant.bodyStrategy,
              coreFear: dominant.coreFear,
              strategy: dominant.strategy,
              promise: dominant.promise,
            },
            secondary: {
              id: result.secondary,
              name: secondary.name,
              short: secondary.short,
              coreProtection: secondary.coreProtection,
              bodyStrategy: secondary.bodyStrategy,
              coreFear: secondary.coreFear,
              strategy: secondary.strategy,
              promise: secondary.promise,
            },
            scores: result.scores,
            keyPatterns: result.keyPatterns,
            shadowThemes: result.shadowThemes,
            dreamSabotageThemes: result.dreamSabotageThemes,
            protectionThemes: result.protectionThemes,
          },
          answers: localizedAnswersForReport(answers, locale, snapshot),
        }),
      },
    ],
    max_output_tokens: getReportMaxOutputTokens(),
    reasoning: { effort: "medium" },
    text: {
      format: zodTextFormat(generatedReportSchema, "sakanbody_generated_report"),
    },
  });

  const parsed = response.output_parsed;

  if (!parsed) {
    throw new Error("The model did not return a structured report.");
  }

  return generatedReportSchema.parse(parsed);
}
