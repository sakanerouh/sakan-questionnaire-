import { z } from "zod";

export const contactFiltersSchema = z.object({
  from: z.iso.date().optional(),
  to: z.iso.date().optional(),
  locale: z.enum(["all", "en", "fr", "ar"]).default("all"),
  status: z.enum(["all", "completed", "in_progress"]).default("all"),
  q: z.string().trim().max(254).default(""),
}).refine((filters) => !filters.from || !filters.to || filters.from <= filters.to, {
  message: "The end date must be on or after the start date.",
});

export type ContactFilters = z.infer<typeof contactFiltersSchema>;
export type ContactSession = {
  email: string | null;
  locale: string;
  created_at: string;
  /** From the "Before we begin" page; missing on audits started before it. */
  first_name?: string | null;
  marketing_opt_in?: boolean | null;
  questionnaire_responses: { completed: boolean }[];
};
/** "yes"/"no" from the updates tick-box on the latest audit that recorded it; "not_recorded" before that page existed. */
export type MarketingConsent = "yes" | "no" | "not_recorded";
export type AuditContact = {
  email: string;
  firstName: string | null;
  marketing: MarketingConsent;
  locale: string;
  firstAuditAt: string;
  latestAuditAt: string;
  auditCount: number;
  completed: boolean;
};

export function contactFilterInput(params: URLSearchParams) {
  return Object.fromEntries(["from", "to", "locale", "status", "q"]
    .map((key) => [key, params.get(key) || undefined]));
}

export function contactQueryParams(filters: ContactFilters) {
  const params = new URLSearchParams();
  if (filters.from) params.set("from", filters.from);
  if (filters.to) params.set("to", filters.to);
  if (filters.locale !== "all") params.set("locale", filters.locale);
  if (filters.status !== "all") params.set("status", filters.status);
  if (filters.q) params.set("q", filters.q);
  return params;
}

export function buildAuditContacts(sessions: ContactSession[], filters: ContactFilters): AuditContact[] {
  const contacts = new Map<string, AuditContact>();
  // When each contact's name and updates choice were last recorded, so the latest audit wins.
  const recorded = new Map<string, { nameAt: string; marketingAt: string }>();
  for (const session of sessions) {
    const email = session.email?.trim().toLowerCase();
    if (!email || !z.email().safeParse(email).success) continue;
    const completed = session.questionnaire_responses.some((response) => response.completed);
    const existing = contacts.get(email);
    const firstName = session.first_name?.trim() || null;
    const marketing: MarketingConsent = session.marketing_opt_in == null ? "not_recorded" : session.marketing_opt_in ? "yes" : "no";
    if (existing) {
      const times = recorded.get(email)!;
      if (firstName && session.created_at > times.nameAt) { existing.firstName = firstName; times.nameAt = session.created_at; }
      if (marketing !== "not_recorded" && session.created_at > times.marketingAt) { existing.marketing = marketing; times.marketingAt = session.created_at; }
      existing.auditCount += 1;
      existing.completed ||= completed;
      if (session.created_at < existing.firstAuditAt) existing.firstAuditAt = session.created_at;
      if (session.created_at > existing.latestAuditAt) {
        existing.latestAuditAt = session.created_at;
        existing.locale = session.locale;
      }
    } else {
      contacts.set(email, {
        email, firstName, marketing, locale: session.locale, firstAuditAt: session.created_at,
        latestAuditAt: session.created_at, auditCount: 1, completed,
      });
      recorded.set(email, { nameAt: firstName ? session.created_at : "", marketingAt: marketing === "not_recorded" ? "" : session.created_at });
    }
  }
  const search = filters.q.toLowerCase();
  return [...contacts.values()]
    .filter((contact) => (contact.email.includes(search) || Boolean(contact.firstName?.toLowerCase().includes(search)))
      && (filters.status === "all" || contact.completed === (filters.status === "completed")))
    .sort((a, b) => b.latestAuditAt.localeCompare(a.latestAuditAt) || a.email.localeCompare(b.email));
}

export function contactsToCsv(contacts: AuditContact[]) {
  const cell = (value: unknown) => {
    const raw = String(value ?? "");
    const safe = /^\s*[=+\-@]/.test(raw) || /^[\t\r\n]/.test(raw) ? `'${raw}` : raw;
    return `"${safe.replaceAll('"', '""')}"`;
  };
  return [
    ["email", "first_name", "language", "first_audit_at", "latest_audit_at", "audit_count", "completed", "marketing_consent"],
    ...contacts.map((contact) => [contact.email, contact.firstName, contact.locale, contact.firstAuditAt,
      contact.latestAuditAt, contact.auditCount, contact.completed, contact.marketing ?? "not_recorded"]),
  ].map((row) => row.map(cell).join(",")).join("\r\n");
}
