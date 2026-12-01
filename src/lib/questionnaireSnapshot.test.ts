import { describe, expect, it } from "vitest";
import { calculateResult } from "./scoring";
import {
  bundledQuestionnairePayload,
  validateQuestionnairePayload,
} from "./questionnaireSnapshot";

const copyPayload = () => structuredClone(bundledQuestionnairePayload);

describe("safe questionnaire versions", () => {
  it("accepts the bundled bilingual questionnaire", () => {
    const payload = validateQuestionnairePayload(copyPayload());
    expect(payload.screens.filter((screen) => screen.type === "question")).toHaveLength(55);
    expect(payload.screens.filter((screen) => screen.type === "intro")).toHaveLength(9);
    expect(payload.screens.filter((screen) => screen.type === "featured")).toHaveLength(1);
  });

  it("ends the audit with the single-choice focus area and its six choices in order", () => {
    const payload = validateQuestionnairePayload(copyPayload());
    const screen = payload.screens.at(-1);
    if (screen?.type !== "question") throw new Error("Missing final question");
    expect(screen.id).toBe("stuck-areas");
    expect(screen.questionType).toBe("single");
    expect(screen.options?.some((option) => option.weights)).toBe(false);
    expect(payload.translations.en.screens[screen.id].prompt)
      .toBe("Which area of your life do you want your report to focus on?");
    expect(payload.translations.ar.screens[screen.id].prompt)
      .toBe("أيّ جانب من حياتكِ تريدين أن يركّز عليه تقريركِ؟");
    expect(screen.options?.map(({ id }) => [
      payload.translations.en.screens[screen.id].options?.[id],
      payload.translations.ar.screens[screen.id].options?.[id],
    ])).toEqual([
      ["My body", "جسدي"],
      ["Money", "المال"],
      ["Family", "العائلة"],
      ["A place", "المكان"],
      ["Relationships", "العلاقات"],
      ["My dream", "حلمي"],
    ]);
  });

  it("hydrates Arabic copy for legacy English/French-only versions", () => {
    const payload = copyPayload();
    const legacy = {
      screens: payload.screens,
      translations: { en: payload.translations.en, fr: payload.translations.fr },
    };
    const parsed = validateQuestionnairePayload(legacy);
    expect(parsed.translations.ar.screens["family-role"].options?.the_responsible_one).toBe("المسؤولة");
  });

  it("keeps archived stuck-area choices restorable with their original weights", () => {
    const payload = copyPayload();
    const screen = payload.screens.pop();
    if (screen?.type !== "question") throw new Error("Missing stuck-areas question");
    // Archived versions stored this question as multi-select.
    screen.questionType = "multi";
    screen.options = [
      { id: "career_purpose", weights: { performer: 2 } },
      { id: "body_health", weights: { quiter: 2 } },
      { id: "relationships_intimacy", weights: { harmonizer: 2 } },
      { id: "money_receiving", weights: { performer: 2 } },
      { id: "identity_sense_of_self", weights: { quiter: 2 } },
      { id: "creativity_expression", weights: { harmonizer: 2 } },
      { id: "other" },
    ];
    payload.screens.splice(4, 0, screen);
    for (const locale of ["en", "fr"] as const) {
      payload.translations[locale].screens[screen.id].options = Object.fromEntries(
        screen.options.map(({ id }) => [id, id]),
      );
    }
    const { en, fr } = payload.translations;
    const legacy = { screens: payload.screens, translations: { en, fr } };
    expect(validateQuestionnairePayload(legacy).translations.ar.screens[screen.id].options?.body_health)
      .toBe("الجسد / الصحة");
    screen.options[0].weights = { performer: 99 };
    expect(() => validateQuestionnairePayload(legacy)).toThrow(/scoring weights/i);
  });

  it("keeps the weighted multi-select focus-area version restorable", () => {
    const payload = copyPayload();
    const screen = payload.screens.at(-1);
    if (screen?.type !== "question") throw new Error("Missing stuck-areas question");
    screen.questionType = "multi";
    screen.options = [
      { id: "body", weights: { quiter: 2 } },
      { id: "money", weights: { performer: 2 } },
      { id: "family" },
      { id: "place" },
      { id: "relationships", weights: { harmonizer: 2 } },
      { id: "dream" },
    ];
    expect(() => validateQuestionnairePayload(payload)).not.toThrow();
    screen.options[0].weights = { quiter: 3 };
    expect(() => validateQuestionnairePayload(payload)).toThrow(/scoring weights/i);
  });

  it("protects the focus-area type and its unweighted choices", () => {
    const weighted = copyPayload();
    const screen = weighted.screens.at(-1);
    if (screen?.type !== "question" || !screen.options?.[0]) throw new Error("Missing stuck-areas question");
    screen.options[0].weights = { quiter: 2 };
    expect(() => validateQuestionnairePayload(weighted)).toThrow(/scoring weights/i);

    const multi = copyPayload();
    const multiScreen = multi.screens.at(-1);
    if (multiScreen?.type !== "question") throw new Error("Missing stuck-areas question");
    multiScreen.questionType = "multi";
    expect(() => validateQuestionnairePayload(multi)).toThrow(/scoring weights/i);

    const text = copyPayload();
    const textScreen = text.screens.at(-1);
    if (textScreen?.type !== "question") throw new Error("Missing stuck-areas question");
    textScreen.questionType = "text";
    expect(() => validateQuestionnairePayload(text)).toThrow(/Question type is protected/);
  });

  it("allows wording, optional status, screen order, and choice order changes", () => {
    const payload = copyPayload();
    payload.translations.en.screens["why-now"].prompt = "Updated safe wording";
    const question = payload.screens.find((screen) => screen.id === "family-role");
    if (!question || question.type !== "question") throw new Error("Missing fixture question");
    question.optional = true;
    question.options = [...(question.options ?? [])].reverse();
    const from = payload.screens.findIndex((screen) => screen.id === "age");
    const [age] = payload.screens.splice(from, 1);
    payload.screens.splice(from + 1, 0, age);
    expect(() => validateQuestionnairePayload(payload)).not.toThrow();
  });

  it("rejects protected scoring, IDs, and incomplete translations", () => {
    const weighted = copyPayload();
    const question = weighted.screens.find((screen) => screen.id === "family-role");
    if (!question || question.type !== "question" || !question.options?.[0]) {
      throw new Error("Missing fixture question");
    }
    question.options[0].weights = { performer: 99 };
    expect(() => validateQuestionnairePayload(weighted)).toThrow(/scoring weights/i);

    const missingCopy = copyPayload();
    missingCopy.translations.fr.screens["why-now"].prompt = "";
    expect(() => validateQuestionnairePayload(missingCopy)).toThrow(/Missing FR prompt/);

    const renamed = copyPayload();
    renamed.screens[0].id = "renamed-screen";
    expect(() => validateQuestionnairePayload(renamed)).toThrow(/Unknown screen ID/);
  });

  it("rejects moving a featured reflection before its dependencies", () => {
    const payload = copyPayload();
    const index = payload.screens.findIndex((screen) => screen.type === "featured");
    const [featured] = payload.screens.splice(index, 1);
    payload.screens.unshift(featured);
    expect(() => validateQuestionnairePayload(payload)).toThrow(/must appear before featured/);
  });

  it("keeps scoring unchanged after safe copy-only edits", () => {
    const payload = copyPayload();
    payload.translations.en.screens["family-role"].prompt = "Changed display copy";
    const answers = { "family-role": ["the_responsible_one", "the_peacemaker"] };
    const before = calculateResult("before", answers);
    const after = calculateResult("after", answers, "en", payload.screens);
    expect(after.scores).toEqual(before.scores);
    expect(after.distribution).toEqual(before.distribution);
  });
});
