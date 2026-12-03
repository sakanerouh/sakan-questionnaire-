import { describe, expect, it } from "vitest";
import en from "@/messages/en.json";
import ar from "@/messages/ar.json";
import { auditValues, formatEuro } from "@/content/auditSettings";

/** Key paths of a messages object; arrays count as one value. */
const keysOf = (value: unknown, prefix = ""): string[] =>
  value && typeof value === "object" && !Array.isArray(value)
    ? Object.entries(value).flatMap(([key, child]) => keysOf(child, prefix ? `${prefix}.${key}` : key))
    : [prefix];
const strings = (value: unknown): string[] =>
  typeof value === "string" ? [value] : value && typeof value === "object" ? Object.values(value).flatMap(strings) : [];

describe("audit page copy", () => {
  it("keeps the handoff's wording and punctuation", () => {
    expect(en.salesPage.hero.title).toBe("You learned how to belong everywhere. <accent>Except to yourself.</accent>");
    expect(en.beginPage.consent).toBe("I'm choosing this for myself, and I take ownership of my experience.");
    expect(en.readyPage.quote).toBe("The way you learned to see yourself doesn’t have to be the only way you see yourself.");
    expect(en.auditCheckout.duration).toBe("About 44 minutes · Self-paced");
  });

  it("has the same texts in Arabic, apart from the line each language's design has on its own", () => {
    for (const namespace of ["salesPage", "beginPage", "readyPage", "auditCheckout"] as const) {
      const english = keysOf(en[namespace]).filter((key) => key !== "footer.translation");
      const arabic = keysOf(ar[namespace]).filter((key) => key !== "hero.callDetail");
      expect(arabic.sort()).toEqual(english.sort());
    }
    expect(ar.beginPage.consent).toBe("أختار هذا لنفسي، وأتحمّل مسؤولية تجربتي.");
  });

  it("contains correctly encoded Arabic text", () => {
    for (const value of [ar.salesPage, ar.beginPage, ar.readyPage, ar.auditCheckout].flatMap(strings)) {
      if (["SakanBody Audit", "you@email.com", "1:30"].includes(value)) continue;
      expect(value).toMatch(/[؀-ۿ]/);
      expect(value).not.toContain("??");
    }
  });

  it("writes prices the way the design does", () => {
    expect(formatEuro(22, "en")).toBe("€22");
    expect(formatEuro(22, "ar")).toBe("‎22 €");
    expect(auditValues("ar").text.month).toBe("ديسمبر");
    expect(auditValues("en").text.open).toMatch(/^(10|[0-9])$/);
  });
});
