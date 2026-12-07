import { useLocale, useTranslations } from "next-intl";
import { getNextStepsCopy } from "@/content/nextSteps";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import type { ArchetypeId } from "@/lib/archetypes";
import { roleScoreValue } from "@/lib/protectiveRoleCopy";

// Pieces shared by the report-ready page and the on-screen report.

export const quoted = (text: string, locale: string) => (locale === "ar" ? `«${text}»` : `“${text}”`);

/** "Your main role": the dominant role with its promise. */
export function MainRoleCard({ role }: { role: ArchetypeId }) {
  const t = useTranslations("reportReady");
  const roles = useTranslations("archetypes");
  const locale = useLocale();

  return (
    <div className="sb-card flex flex-col gap-1.5 p-6">
      <span className="text-[.85rem] text-sb-ink-soft">{t("mainRole")}</span>
      <span className="font-sb-serif text-[1.8rem] leading-[1.2] font-normal">{roles(`${role}.name`)}</span>
      <p className="sb-quote text-[1.15rem]">{quoted(roles(`${role}.promise`), locale)}</p>
    </div>
  );
}

/**
 * The 45-minute conversation with Imane. `bookingUrl` is the TidyCal link for this
 * language (TIDYCAL_URL_EN / TIDYCAL_URL_AR); without one it falls back to /next-steps.
 */
export function BookingCard({ bookingUrl }: { bookingUrl?: string }) {
  const t = useTranslations("reportReady");
  const nextSteps = getNextStepsCopy(useLocale() as AppLocale);

  return (
    <section className="sb-card sb-card--line flex flex-col gap-2.5 p-6" aria-labelledby="sb-booking-title">
      <h2 id="sb-booking-title" className="font-sb-serif text-[1.45rem] leading-[1.25] font-normal">
        {t("bookTitle")}
      </h2>
      <p className="sb-lead text-[.98rem]">{t("bookBody")}</p>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
        {bookingUrl ? (
          <>
            <a className="sb-btn sb-btn--ghost" href={bookingUrl} target="_blank" rel="noopener noreferrer">
              {t("bookCta")}
            </a>
            <Link href="/next-steps" className="sb-btn sb-btn--text">
              {nextSteps.inviteCta}
            </Link>
          </>
        ) : (
          <Link href="/next-steps" className="sb-btn sb-btn--ghost">
            {t("bookCta")}
          </Link>
        )}
      </div>
    </section>
  );
}

// Same order and colours as the PDF report (src/lib/reportHtml.ts).
const ROLE_ORDER: ArchetypeId[] = ["anticipator", "harmonizer", "performer", "quiter"];

/** The four protectors as thin bars with their promises, like page one of the PDF. */
export function RoleBars({
  scores,
  dominant,
  secondary,
}: {
  scores: Record<ArchetypeId, number>;
  dominant: ArchetypeId;
  secondary: ArchetypeId;
}) {
  const roles = useTranslations("archetypes");
  const locale = useLocale();

  return (
    <div className="grid gap-x-7 gap-y-4 sm:grid-cols-2">
      {ROLE_ORDER.map((id) => {
        const strong = id === dominant || id === secondary;
        const value = roleScoreValue(scores[id]);
        return (
          <div key={id} className="flex flex-col gap-1.5">
            <div className="flex justify-between gap-3 text-sm">
              <span className={strong ? "font-medium" : undefined}>{roles(`${id}.name`)}</span>
              <span dir="ltr">{value}</span>
            </div>
            <div className="h-1.5 rounded-full bg-sb-line">
              <div
                className={`h-1.5 rounded-full ${strong ? "bg-sb-accent" : "bg-sb-dot"}`}
                style={{ width: `${value}%` }}
              />
            </div>
            <span className="text-[13px] leading-snug text-sb-ink-soft">{quoted(roles(`${id}.promise`), locale)}</span>
          </div>
        );
      })}
    </div>
  );
}
