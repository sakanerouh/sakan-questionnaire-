import { describe, expect, it } from "vitest";
import { archetypeOrder, type ArchetypeId } from "./archetypes";
import { questionnaireScreens, type Option, type QuestionType, type Screen } from "./questionnaire";
import { calculateResult, FOCUS_AREA_QUESTION_ID } from "./scoring";
import type { Answers } from "./schemas";
import { syntheticArabicAnswers } from "./__fixtures__/syntheticAnswers";

const question = (id: string, questionType: QuestionType, options: Option[] = []): Screen => ({
  id,
  type: "question",
  sectionId: "test",
  questionType,
  options,
});

const withoutFocusArea = (answers: Answers) => {
  const copy = { ...answers };
  delete copy[FOCUS_AREA_QUESTION_ID];
  return copy;
};

describe("normalized role scoring", () => {
  it("scores each role as earned / possible, with the strongest role at 95", () => {
    const screens = [
      question("q", "multi", [
        { id: "h1", weights: { harmonizer: 2 } },
        { id: "h2", weights: { harmonizer: 2 } },
        { id: "h3", weights: { harmonizer: 2 } },
        { id: "h4", weights: { harmonizer: 2 } },
        { id: "a1", weights: { anticipator: 2 } },
      ]),
    ];
    // anticipator 2/2 = 1, harmonizer 2/8 = 0.25 → 95 and round(23.75)
    const result = calculateResult("t", { q: ["a1", "h1"] }, "en", screens);
    expect(result.scores).toEqual({ anticipator: 95, performer: 0, harmonizer: 24, quiter: 0 });
    expect(result.dominant).toBe("anticipator");
    expect(result.secondary).toBe("harmonizer");
    expect(result.distribution).toEqual({ anticipator: 80, performer: 0, harmonizer: 20, quiter: 0 });
  });

  it("uses the highest option weight as a single-choice question's possible score", () => {
    const screens = [
      question("q", "single", [
        { id: "a", weights: { anticipator: 2 } },
        { id: "mixed", weights: { anticipator: 1, performer: 1 } },
        { id: "p", weights: { performer: 2 } },
      ]),
    ];
    const result = calculateResult("t", { q: "mixed" }, "en", screens);
    expect(result.scores.anticipator).toBe(95);
    expect(result.scores.performer).toBe(95);
  });

  it("counts only the first choice of a single-choice question", () => {
    const screens = [
      question("q", "single", [
        { id: "a", weights: { anticipator: 2 } },
        { id: "p", weights: { performer: 2 } },
      ]),
    ];
    const result = calculateResult("t", { q: ["a", "p"] }, "en", screens);
    expect(result.scores).toEqual({ anticipator: 95, performer: 0, harmonizer: 0, quiter: 0 });
  });

  it("ignores unanswered questions and free-text answers", () => {
    const screens = [
      question("answered", "multi", [
        { id: "a", weights: { anticipator: 2 } },
        { id: "h", weights: { harmonizer: 2 } },
      ]),
      question("skipped", "multi", [
        { id: "h1", weights: { harmonizer: 2 } },
        { id: "h2", weights: { harmonizer: 2 } },
      ]),
      question("text", "text"),
    ];
    const answers = { answered: ["a", "h"] };
    const result = calculateResult("t", answers, "en", screens);
    // If "skipped" counted, harmonizer would be 2/6 of its possible.
    expect(result.scores).toEqual({ anticipator: 95, performer: 0, harmonizer: 95, quiter: 0 });

    const withText = calculateResult(
      "t",
      { ...answers, text: "I plan and worry about the future, tired and exhausted, I need to achieve" },
      "en",
      screens,
    );
    expect(withText.scores).toEqual(result.scores);
  });

  it("counts an 'other'-only answer as answered but earning nothing", () => {
    const screens = [
      question("q1", "multi", [{ id: "a", weights: { anticipator: 2 } }, { id: "other" }]),
      question("q2", "multi", [
        { id: "a", weights: { anticipator: 2 } },
        { id: "p", weights: { performer: 2 } },
      ]),
    ];
    // anticipator 2 of 4 possible (q1 counts), performer 2 of 2 → 95 and round(47.5)
    const result = calculateResult("t", { q1: ["other"], q2: ["a", "p"] }, "en", screens);
    expect(result.scores).toEqual({ anticipator: 48, performer: 95, harmonizer: 0, quiter: 0 });
  });

  it("returns zero scores when nothing weighted was answered", () => {
    const result = calculateResult("t", {}, "en");
    expect(result.scores).toEqual({ anticipator: 0, performer: 0, harmonizer: 0, quiter: 0 });
    expect(result.distribution).toEqual({ anticipator: 0, performer: 0, harmonizer: 0, quiter: 0 });
  });

  it("keeps the theme extraction from selected option IDs", () => {
    const result = calculateResult("t", syntheticArabicAnswers, "ar");
    expect(result.keyPatterns).toContain("i_learned_to_read_the_room_before_i_spoke");
    expect(result.shadowThemes).toContain("slow_lazy_unproductive");
    expect(result.dreamSabotageThemes).toContain("id_be_exposed_as_a_fraud");
    expect(result.protectionThemes).toContain("from_hyper_vigilance_to_discernment");
  });
});

describe("focus area question", () => {
  it("is the last screen: single choice, six unweighted options in order", () => {
    const last = questionnaireScreens.at(-1);
    if (last?.type !== "question") throw new Error("Missing final question");
    expect(last.id).toBe(FOCUS_AREA_QUESTION_ID);
    expect(last.questionType).toBe("single");
    expect(last.options?.map((option) => option.id)).toEqual([
      "body",
      "money",
      "family",
      "place",
      "relationships",
      "dream",
    ]);
    expect(last.options?.every((option) => !option.weights)).toBe(true);
  });

  it("never changes role scores", () => {
    const baseline = calculateResult("t", withoutFocusArea(syntheticArabicAnswers), "ar");
    for (const area of ["body", "money", "family", "place", "relationships", "dream"]) {
      const result = calculateResult("t", { ...syntheticArabicAnswers, [FOCUS_AREA_QUESTION_ID]: area }, "ar");
      expect(result.scores).toEqual(baseline.scores);
      expect(result.dominant).toBe(baseline.dominant);
      expect(result.secondary).toBe(baseline.secondary);
    }
  });

  it("is ignored even in archived versions where it was weighted", () => {
    const archived = questionnaireScreens.map((screen) =>
      screen.id === FOCUS_AREA_QUESTION_ID
        ? question(FOCUS_AREA_QUESTION_ID, "multi", [
            { id: "body", weights: { quiter: 2 } },
            { id: "money", weights: { performer: 2 } },
            { id: "relationships", weights: { harmonizer: 2 } },
          ])
        : screen,
    );
    const baseline = calculateResult("t", withoutFocusArea(syntheticArabicAnswers), "ar", archived);
    const picked = calculateResult(
      "t",
      { ...syntheticArabicAnswers, [FOCUS_AREA_QUESTION_ID]: ["body", "money", "relationships"] },
      "ar",
      archived,
    );
    expect(picked.scores).toEqual(baseline.scores);
  });
});

describe("synthetic answers", () => {
  it("produce a stable result", () => {
    const result = calculateResult("synthetic", syntheticArabicAnswers, "ar");
    expect({
      dominant: result.dominant,
      secondary: result.secondary,
      scores: result.scores,
      distribution: result.distribution,
    }).toEqual({
      dominant: "anticipator",
      secondary: "performer",
      scores: { anticipator: 95, performer: 60, harmonizer: 12, quiter: 19 },
      distribution: { anticipator: 51, performer: 32, harmonizer: 6, quiter: 10 },
    });
  });
});

describe("role balance", () => {
  // Deterministic PRNG so the test is stable.
  const mulberry32 = (seed: number) => () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  it("gives every role a fair chance of being dominant for random answers", () => {
    const random = mulberry32(20261201);
    const dominantCounts: Record<ArchetypeId, number> = { anticipator: 0, performer: 0, harmonizer: 0, quiter: 0 };
    const runs = 3000;
    for (let run = 0; run < runs; run += 1) {
      const answers: Answers = {};
      for (const screen of questionnaireScreens) {
        if (screen.type !== "question" || screen.questionType === "text" || !screen.options?.length) continue;
        const ids = screen.options.map((option) => option.id).sort(() => random() - 0.5);
        answers[screen.id] = screen.questionType === "single" ? ids[0] : ids.slice(0, 1 + Math.floor(random() * 3));
      }
      dominantCounts[calculateResult("r", answers).dominant] += 1;
    }
    for (const id of archetypeOrder) {
      const share = dominantCounts[id] / runs;
      expect(share, `${id} dominant share`).toBeGreaterThan(0.15);
      expect(share, `${id} dominant share`).toBeLessThan(0.35);
    }
  });
});
