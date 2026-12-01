import { z } from "zod";

/**
 * SakanBody report — version 2 (belonging + one focus area).
 *
 * Keep the existing v1 `generatedReportSchema` for old reports.
 * Add `generatedReportV2Schema` to the `reportContentSchema` union so the
 * report page and PDF route can read both.
 *
 * Note: counts ("exactly 4", "exactly 8"…) are enforced by the prompt, not by
 * minItems/maxItems, to stay compatible with OpenAI strict structured outputs.
 */

export const focusAreaIds = ["body", "money", "family", "place", "relationships", "dream"] as const;
export const focusAreaSchema = z.enum(focusAreaIds);
export type FocusArea = z.infer<typeof focusAreaSchema>;

const roleReadingSchema = z.object({
  gift: z.string(),
  burden: z.string(),
});

export const generatedReportV2Schema = z.object({
  version: z.literal("2.0"),
  focusArea: focusAreaSchema,

  // PART ONE — the chosen area
  openingLetter: z.string(),
  dominantRole: roleReadingSchema,
  secondaryRole: roleReadingSchema,
  silentPromises: z.array(z.string()),
  areaMoments: z.array(z.object({ moment: z.string(), text: z.string() })),
  areaCosts: z.array(z.string()),
  areaQuestion: z.string(),
  firstShift: z.object({
    name: z.string(),
    intro: z.string(),
    steps: z.array(z.string()),
    eveningQuestion: z.string(),
  }),
  ripple: z.array(z.object({ area: z.string(), text: z.string() })),
  callQuestions: z.array(z.string()),

  // PART TWO — the whole pattern
  wholePattern: z.array(
    z.object({
      label: z.string(),
      title: z.string(),
      body: z.string(),
      question: z.string(),
    }),
  ),
});

export type GeneratedReportV2 = z.infer<typeof generatedReportV2Schema>;

export const isReportV2 = (content: unknown): content is GeneratedReportV2 =>
  generatedReportV2Schema.safeParse(content).success;

/**
 * The focus area chosen on the last question (stuck-areas). Older questionnaire
 * versions stored it as a multi-select array, so the first valid choice is used.
 * Returns null when no v2 focus area was chosen (e.g. legacy option IDs).
 */
export const focusAreaFromAnswers = (answers: Record<string, unknown>): FocusArea | null => {
  const value = answers["stuck-areas"];
  const values = Array.isArray(value) ? value : [value];
  for (const item of values) {
    const parsed = focusAreaSchema.safeParse(item);
    if (parsed.success) return parsed.data;
  }
  return null;
};
