import { describe, expect, it } from "vitest";
import { reportInstructions } from "./aiReportGeneratorV2";
import { archetypeOrder, type ArchetypeId } from "./archetypes";
import { generatedReportV2Schema, type GeneratedReportV2 } from "./generatedReportV2";
import { localizedArchetype } from "./localizedQuestionnaire";
import { renderReportHtml } from "./reportHtml";

const section = (n: number) => ({
  label: `label-${n}`, title: `title-${n}`, answersShow: `answers-${n}`, livesInYou: `lives-${n}`,
  gift: `gift-${n}`, cost: `cost-${n}`, lineToKeep: `keep-${n}`, toSitWith: `sit-${n}`,
});

const report: GeneratedReportV2 = generatedReportV2Schema.parse({
  version: "2.1",
  focusArea: "money",
  openingLetter: ["letter-1", "letter-2"],
  protectorsInArea: { anticipator: "line-watcher", harmonizer: "line-harmonizer", performer: "line-striver", quiter: "line-shield" },
  silentPromises: ["promise-1", "promise-2", "promise-3"],
  promisesTogether: "together-paragraph",
  areaMoments: [1, 2, 3, 4, 5].map((n) => ({ moment: `moment-${n}`, text: `moment-text-${n}` })),
  fourProtectorsMoment: { moment: "one-moment", scene: "four-protectors-scene" },
  whyThisArea: "why-this-area",
  areaCosts: [1, 2, 3].map((n) => ({ cost: `area-cost-${n}`, explanation: `area-cost-why-${n}` })),
  areaQuestion: "underlying-question",
  firstShift: {
    name: "shift-name", intro: "shift-intro", steps: ["step-1", "step-2"], whyItWorks: "why-it-works",
    whatYouMayNotice: "may-notice", whenItFeelsHard: "feels-hard", tracker: "tracker-line", eveningQuestion: "evening-question",
  },
  ripple: [1, 2, 3].map((n) => ({ area: `ripple-${n}`, text: `ripple-text-${n}` })),
  callQuestions: ["call-1", "call-2", "call-3"],
  wholePattern: [1, 2, 3, 4, 5, 6, 7, 8].map(section),
  closingNote: "closing-note",
});

const byId = <T,>(pick: (id: ArchetypeId) => T) =>
  Object.fromEntries(archetypeOrder.map((id) => [id, pick(id)])) as Record<ArchetypeId, T>;

const render = (locale: "en" | "ar") =>
  renderReportHtml({
    content: report, locale, dominant: "harmonizer", secondary: "anticipator",
    scores: { anticipator: 70, harmonizer: 80, performer: 40, quiter: 30 },
    roleNames: byId((id) => localizedArchetype(locale, id).name),
    rolePromises: byId((id) => localizedArchetype(locale, id).promise),
    firstName: "Sara", bookingUrl: "https://example.com/book",
  });

const allText = (value: unknown): string[] =>
  typeof value === "string" ? [value] : Array.isArray(value) ? value.flatMap(allText)
    : value && typeof value === "object" ? Object.values(value).flatMap(allText) : [];

describe("v2 report PDF template", () => {
  it.each(["en", "ar"] as const)("shows every written field of the report (%s)", (locale) => {
    const html = render(locale);
    const written = Object.entries(report).filter(([key]) => key !== "version" && key !== "focusArea");
    for (const text of allText(written.map(([, value]) => value))) expect(html).toContain(text);
    expect(html).toContain("Sara");
  });

  it.each([
    ["en", ["“If I anticipate, I stay safe.”", "“If I give in, I stay loved.”",
      "“If I&#39;m useful enough, I&#39;ve earned my place.”", "“If I stay small, no one can hurt me.”"]],
    ["ar", ["«إن توقّعتُ كل شيء، بقيتُ بأمان.»", "«إن تنازلتُ، بقيتُ محبوبة.»",
      "«إن كنتُ نافعةً بما يكفي، استحققتُ مكاني.»", "«إن بقيتُ صغيرة، لن يجرحني أحد.»"]],
  ] as const)("puts the final promises on the score bars, once each (%s)", (locale, promises) => {
    const html = render(locale);
    for (const promise of promises) expect(html.split(promise)).toHaveLength(2);
  });

  it("shows all four protector cards, driving ones first", () => {
    const html = render("en");
    expect(html.indexOf("line-harmonizer")).toBeLessThan(html.indexOf("line-watcher"));
    expect(html.indexOf("line-watcher")).toBeLessThan(html.indexOf("line-striver"));
  });

  it("ends with the closing note and then the disclaimer", () => {
    const html = render("en");
    expect(html.indexOf("closing-note")).toBeGreaterThan(html.indexOf("sit-8"));
    expect(html.indexOf("This report is for self-reflection only.")).toBeGreaterThan(html.indexOf("closing-note"));
  });
});

describe("report writing instructions", () => {
  it("uses Imane's instructions file without the developer note", () => {
    const instructions = reportInstructions();
    expect(instructions).toContain("# SakanBody Report — Writing Instructions");
    expect(instructions).toContain("Never assume she has a business, a job, a partner, children");
    expect(instructions).toContain("## 7. Language and tone");
    expect(instructions).not.toContain("Technical note for the developer");
  });
});
