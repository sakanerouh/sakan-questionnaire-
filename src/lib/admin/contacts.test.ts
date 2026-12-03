import { describe, expect, it } from "vitest";
import { buildAuditContacts, contactFiltersSchema, contactsToCsv, type ContactSession } from "./contacts";

const sessions: ContactSession[] = [
  { email: " Sara@Example.com ", locale: "en", created_at: "2026-11-01T10:00:00Z", questionnaire_responses: [{ completed: false }] },
  { email: "sara@example.com", locale: "ar", created_at: "2026-11-06T10:00:00Z", questionnaire_responses: [{ completed: true }] },
  { email: "other@example.com", locale: "en", created_at: "2026-11-05T10:00:00Z", questionnaire_responses: [] },
  ...[null, "", "   ", "invalid"].map((email) => ({ email, locale: "en", created_at: "2026-11-01T10:00:00Z", questionnaire_responses: [] })),
];

describe("audit contact lists", () => {
  it("groups repeat emails case-insensitively, excludes missing/invalid emails and uses the latest language", () => {
    const contacts = buildAuditContacts(sessions, contactFiltersSchema.parse({}));
    expect(contacts).toHaveLength(2);
    expect(contacts[0]).toEqual({ email: "sara@example.com", firstName: null, marketing: "not_recorded", locale: "ar", auditCount: 2,
      completed: true, firstAuditAt: "2026-11-01T10:00:00Z", latestAuditAt: "2026-11-06T10:00:00Z" });
  });

  it("uses the latest recorded first name and updates choice, and leaves older audits as not recorded", () => {
    const base = { locale: "en", questionnaire_responses: [] };
    const contacts = buildAuditContacts([
      { ...base, email: "amal@example.com", created_at: "2026-12-01T10:00:00Z", first_name: "Amal", marketing_opt_in: true },
      { ...base, email: "amal@example.com", created_at: "2026-12-03T10:00:00Z", first_name: " Amal K ", marketing_opt_in: false },
      { ...base, email: "amal@example.com", created_at: "2026-12-05T10:00:00Z", first_name: null, marketing_opt_in: null },
      { ...base, email: "old@example.com", created_at: "2026-10-01T10:00:00Z" },
    ], contactFiltersSchema.parse({}));
    expect(contacts.find((row) => row.email === "amal@example.com")).toMatchObject({ firstName: "Amal K", marketing: "no", auditCount: 3 });
    expect(contacts.find((row) => row.email === "old@example.com")).toMatchObject({ firstName: null, marketing: "not_recorded" });
    expect(buildAuditContacts([{ ...base, email: "amal@example.com", created_at: "2026-12-01T10:00:00Z", first_name: "Amal" }],
      contactFiltersSchema.parse({ q: "amal" }))).toHaveLength(1);
    const csv = contactsToCsv(contacts);
    expect(csv.split("\r\n")[0]).toBe('"email","first_name","language","first_audit_at","latest_audit_at","audit_count","completed","marketing_consent"');
    expect(csv).toContain('"amal@example.com","Amal K","en"');
    expect(csv).toMatch(/"no"$/m);
  });

  it("filters status after grouping, so someone with a completed audit is excluded from in-progress-only", () => {
    expect(buildAuditContacts(sessions, contactFiltersSchema.parse({ status: "in_progress" })).map((row) => row.email)).toEqual(["other@example.com"]);
    expect(buildAuditContacts(sessions, contactFiltersSchema.parse({ q: "SARA", status: "completed" }))).toHaveLength(1);
    expect(buildAuditContacts(sessions, contactFiltersSchema.parse({ q: "missing" }))).toEqual([]);
  });

  it.each([{ from: "not-a-date" }, { from: "2026-02-30" }, { from: "2026-11-07", to: "2026-11-01" }, { locale: "xx" }])("rejects invalid filters %j", (filters) => {
    expect(contactFiltersSchema.safeParse(filters).success).toBe(false);
  });

  it("exports only contact metadata and never infers marketing permission", () => {
    const csv = contactsToCsv(buildAuditContacts(sessions, contactFiltersSchema.parse({})));
    expect(csv).toContain('"marketing_consent"');
    expect(csv.match(/sara@example.com/g)).toHaveLength(1);
    expect(csv).toContain('"not_recorded"');
    expect(csv).not.toMatch(/session_id|answer|dominant|payment|report/);
  });

  it("neutralizes spreadsheet formulas even in valid email addresses", () => {
    const contacts = buildAuditContacts([{ ...sessions[0], email: "+sales@example.com" }], contactFiltersSchema.parse({}));
    expect(contactsToCsv(contacts)).toContain('"\'+sales@example.com"');
  });
});
