import { z } from "zod";

/**
 * SakanBody report — version 2 (belonging + one focus area).
 *
 * The fields follow section 6 of sakanbody-report-instructions.md (repo root), in order.
 * Version "2.1" is the format written from those instructions. Reports saved in the
 * earlier "2.0" format no longer parse, so the report page writes them again.
 *
 * Keep the existing v1 `generatedReportSchema` for old reports.
 * `generatedReportV2Schema` is part of the `reportContentSchema` union so the
 * report page and PDF route can read both.
 *
 * Note: counts ("exactly 3", "exactly 8"…) are enforced by the prompt, not by
 * minItems/maxItems, to stay compatible with OpenAI strict structured outputs.
 */

export const focusAreaIds = ["body", "money", "family", "place", "relationships", "dream"] as const;
export const focusAreaSchema = z.enum(focusAreaIds);
export type FocusArea = z.infer<typeof focusAreaSchema>;

/** One line per protector, keyed by protector id (all four are always present). */
const protectorLinesSchema = z.object({
  anticipator: z.string(), // The Watcher
  harmonizer: z.string(), // The Harmonizer
  performer: z.string(), // The Striver
  quiter: z.string(), // The Shield
});

/** Part two: each section has the same five beats ("gift and cost" is two fields). */
const wholePatternSectionSchema = z.object({
  label: z.string(),
  title: z.string(),
  answersShow: z.string(), // What your answers show
  livesInYou: z.string(), // How it lives in you
  gift: z.string(), // Gift and cost: the gift
  cost: z.string(), // Gift and cost: the cost
  lineToKeep: z.string(), // A line to keep
  toSitWith: z.string(), // To sit with
});

export const generatedReportV2Schema = z.object({
  version: z.literal("2.1"),
  focusArea: focusAreaSchema,

  // Opening letter: one string per paragraph
  openingLetter: z.array(z.string()),

  // PART ONE — the chosen area
  // 01 · Your pattern, in brief
  protectorsInArea: protectorLinesSchema,
  // 02 · The silent promises you keep to belong
  silentPromises: z.array(z.string()),
  promisesTogether: z.string(),
  // 03 · How it shows up in [area]
  areaMoments: z.array(z.object({ moment: z.string(), text: z.string() })),
  fourProtectorsMoment: z.object({ moment: z.string(), scene: z.string() }),
  whyThisArea: z.string(),
  areaCosts: z.array(z.object({ cost: z.string(), explanation: z.string() })),
  areaQuestion: z.string(),
  // 04 · Your first shift
  firstShift: z.object({
    name: z.string(),
    intro: z.string(),
    steps: z.array(z.string()),
    whyItWorks: z.string(),
    whatYouMayNotice: z.string(),
    whenItFeelsHard: z.string(),
    tracker: z.string(),
    eveningQuestion: z.string(),
  }),
  // 05 · The ripple
  ripple: z.array(z.object({ area: z.string(), text: z.string() })),
  // 06 · Before our conversation
  callQuestions: z.array(z.string()),

  // PART TWO — the whole pattern
  wholePattern: z.array(wholePatternSectionSchema),

  // Closing note (the disclaimer is fixed text added by the page and the PDF)
  closingNote: z.string(),
});

export type GeneratedReportV2 = z.infer<typeof generatedReportV2Schema>;
export type WholePatternSection = z.infer<typeof wholePatternSectionSchema>;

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
