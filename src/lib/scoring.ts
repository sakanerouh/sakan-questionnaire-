import { archetypeOrder, emptyScores, type ArchetypeId } from "./archetypes";
import { questionnaireScreens, type Screen } from "./questionnaire";
import type { Answers, SakanResult } from "./schemas";
import type { SupportedLocale } from "./schemas";

/** The last question picks the report's focus area; it never affects role scores. */
export const FOCUS_AREA_QUESTION_ID = "stuck-areas";

/** The strongest role is shown at this intensity; the others are relative to it. */
const TOP_SCORE = 95;

const asArray = (value: unknown): string[] => {
  if (Array.isArray(value)) return value.filter(Boolean);
  if (typeof value === "string" && value.trim()) return [value];
  return [];
};

const weightOf = (option: { weights?: Partial<Record<ArchetypeId, number>> }, id: ArchetypeId) =>
  option.weights?.[id] ?? 0;

/**
 * Scores are normalized per role: earned / possible, where "possible" is the most a
 * role could have earned on the questions she actually answered. This removes the bias
 * towards roles that simply have more weighted options in the questionnaire.
 */
export function calculateResult(
  sessionId: string,
  answers: Answers,
  locale: SupportedLocale = "en",
  screens: Screen[] = questionnaireScreens,
): SakanResult {
  const earned = emptyScores();
  const possible = emptyScores();
  const keyPatterns: string[] = [];
  const shadowThemes: string[] = [];
  const dreamSabotageThemes: string[] = [];
  const protectionThemes: string[] = [];

  for (const screen of screens) {
    if (screen.type !== "question" || screen.questionType === "text") continue;

    const options = screen.options ?? [];
    const picked = asArray(answers[screen.id])
      .map((value) => options.find((item) => item.id === value))
      .filter((option): option is NonNullable<typeof option> => Boolean(option));
    // A single-choice answer counts once, even if an older multi answer was stored.
    const scored = screen.questionType === "single" ? picked.slice(0, 1) : picked;

    if (scored.length && screen.id !== FOCUS_AREA_QUESTION_ID) {
      for (const id of archetypeOrder) {
        const weights = options.map((option) => weightOf(option, id));
        possible[id] +=
          screen.questionType === "single"
            ? Math.max(0, ...weights)
            : weights.reduce((sum, weight) => sum + weight, 0);
        earned[id] += scored.reduce((sum, option) => sum + weightOf(option, id), 0);
      }
    }

    for (const option of picked) {
      if (option.id === "other") continue;

      if (["childhood-truths", "childhood-movement", "hard-to-stop", "slowing-fear"].includes(screen.id)) {
        keyPatterns.push(option.id);
      }

      if (["shadow-clues", "fascination-shares", "shadow-wants"].includes(screen.id)) {
        shadowThemes.push(option.id);
      }

      if (["looping-dream-areas", "sabotage-mechanism", "dream-shield"].includes(screen.id)) {
        dreamSabotageThemes.push(option.id);
      }

      if (["protection-accomplished", "strengths-forged", "jobs-done", "promotion"].includes(screen.id)) {
        protectionThemes.push(option.id);
      }
    }
  }

  const ratios = Object.fromEntries(
    archetypeOrder.map((id) => [id, possible[id] > 0 ? earned[id] / possible[id] : 0]),
  ) as Record<ArchetypeId, number>;
  const maxRatio = Math.max(...archetypeOrder.map((id) => ratios[id]));
  const scores = Object.fromEntries(
    archetypeOrder.map((id) => [id, maxRatio > 0 ? Math.round((ratios[id] / maxRatio) * TOP_SCORE) : 0]),
  ) as Record<ArchetypeId, number>;

  // Rank on the unrounded ratios; ties keep archetypeOrder (stable sort).
  const sorted = [...archetypeOrder].sort((a, b) => ratios[b] - ratios[a]);
  const dominant = sorted[0];
  const secondary = sorted[1];
  const total = archetypeOrder.reduce((sum, id) => sum + scores[id], 0) || 1;
  const distribution = Object.fromEntries(
    archetypeOrder.map((id) => [id, Math.round((scores[id] / total) * 100)]),
  ) as Record<ArchetypeId, number>;

  return {
    id: globalThis.crypto?.randomUUID?.() ?? `${sessionId}-${Date.now()}`,
    sessionId,
    dominant,
    secondary,
    scores,
    distribution,
    keyPatterns: [...new Set(keyPatterns)].slice(0, 12),
    shadowThemes: [...new Set(shadowThemes)].slice(0, 10),
    dreamSabotageThemes: [...new Set(dreamSabotageThemes)].slice(0, 10),
    protectionThemes: [...new Set(protectionThemes)].slice(0, 10),
    completedAt: new Date().toISOString(),
    resultLocale: locale,
  };
}
