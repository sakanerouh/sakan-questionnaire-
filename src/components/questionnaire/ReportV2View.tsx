"use client";

import { useLocale, useTranslations } from "next-intl";
import { SakanFooter, withBdi } from "@/components/sakan/Brand";
import { quoted, RoleBars } from "@/components/sakan/ReportReady";
import { Link } from "@/i18n/navigation";
import type { GeneratedReportV2 } from "@/lib/generatedReportV2";
import type { SakanResult } from "@/lib/schemas";
import styles from "./ReportV2View.module.css";

/**
 * The body of the v2 report, in the same order, with the same headings and colours as
 * the PDF (src/lib/reportHtml.ts). The page header (area, title, main role, download,
 * booking) is rendered by ReportPageClient.
 */
export function ReportV2View({
  content,
  result,
  bookingUrl,
}: {
  content: GeneratedReportV2;
  result: SakanResult;
  bookingUrl?: string;
}) {
  const t = useTranslations("reportV2");
  const roles = useTranslations("archetypes");
  const locale = useLocale();
  const areaName = t(`area.${content.focusArea}`);
  const roleCard = (id: SakanResult["dominant"], reading: GeneratedReportV2["dominantRole"]) => (
    <div className={styles.card}>
      <span className={styles.role}>{roles(`${id}.name`)}</span>
      <p className={styles.promise}>{quoted(roles(`${id}.promise`), locale)}</p>
      <p className={styles.muted}>
        <b>{t("gift")}:</b> {withBdi(reading.gift)} <b>{t("burden")}:</b> {withBdi(reading.burden)}
      </p>
    </div>
  );
  const bookClass = "sb-btn self-start";

  return (
    <>
      <div className={styles.doc}>
        <section className={styles.section}>
          <p className={styles.serif}>{withBdi(content.openingLetter)}</p>
          <div className={styles.grid2}>
            <div className={styles.outline}>
              <b>{t("part1Title")}</b>
              <span className={styles.muted}>{t("part1Body")}</span>
            </div>
            <div className={styles.outline}>
              <b>{t("part2Title")}</b>
              <span className={styles.muted}>{t("part2Body")}</span>
            </div>
          </div>
        </section>

        <section className={styles.section}>
          <p className={styles.eye}>{t("s1Eyebrow")}</p>
          <h2>{t("s1Title")}</h2>
          <RoleBars scores={result.scores} dominant={result.dominant} secondary={result.secondary} />
          <div className={styles.grid2}>
            {roleCard(result.dominant, content.dominantRole)}
            {roleCard(result.secondary, content.secondaryRole)}
          </div>
        </section>

        <section className={styles.section}>
          <p className={styles.eye}>{t("s2Eyebrow")}</p>
          <h2>{t("s2Title")}</h2>
          <ul className={styles.promises}>
            {content.silentPromises.map((promise) => (
              <li key={promise}>
                <span aria-hidden className={styles.dot} />
                <span className={styles.serif}>{withBdi(promise)}</span>
              </li>
            ))}
          </ul>
          <p className={styles.muted}>{t("s2Note")}</p>
        </section>

        <section className={styles.section}>
          <p className={styles.eye}>{t("s3Eyebrow", { area: areaName })}</p>
          <h2>{t("s3Title")}</h2>
          <div className={styles.rows}>
            {content.areaMoments.map((moment) => (
              <div key={moment.moment} className={styles.row}>
                <b>{withBdi(moment.moment)}</b>
                <span>{withBdi(moment.text)}</span>
              </div>
            ))}
          </div>
          <div className={styles.box}>
            <p className={styles.eye}>{t("costs")}</p>
            <ul className={`${styles.grid3} ${styles.costs} m-0 list-none p-0`}>
              {content.areaCosts.map((cost) => (
                <li key={cost}>{withBdi(cost)}</li>
              ))}
            </ul>
            <p className={styles.q}>{withBdi(content.areaQuestion)}</p>
          </div>
        </section>

        <section className={styles.section}>
          <p className={styles.eye}>{t("s4Eyebrow")}</p>
          <h2>
            {t("s4Title")} <em>{withBdi(content.firstShift.name)}</em>
          </h2>
          <p>{withBdi(content.firstShift.intro)}</p>
          <ol className={styles.steps}>
            {content.firstShift.steps.map((step, index) => (
              <li key={step}>
                <span className={styles.num}>{index + 1}</span>
                <span>{withBdi(step)}</span>
              </li>
            ))}
          </ol>
          <div className={styles.tracker}>
            <div className={styles.days}>
              {[1, 2, 3, 4, 5, 6, 7].map((day) => (
                <div key={day}>
                  <span aria-hidden />
                  {t("day", { day })}
                </div>
              ))}
            </div>
            <p className={styles.muted}>{withBdi(content.firstShift.eveningQuestion)}</p>
          </div>
        </section>

        <section className={styles.section}>
          <p className={styles.eye}>{t("s5Eyebrow")}</p>
          <h2>{t("s5Title")}</h2>
          <div className={styles.grid3}>
            {content.ripple.map((item) => (
              <div key={item.area} className="flex flex-col gap-1.5">
                <b>{withBdi(item.area)}</b>
                <span className={styles.muted}>{withBdi(item.text)}</span>
              </div>
            ))}
          </div>
        </section>

        <section className={styles.call}>
          <p className={styles.eye}>{t("s6Eyebrow")}</p>
          <h2>{t("s6Title")}</h2>
          <ol>
            {content.callQuestions.map((question) => (
              <li key={question}>{withBdi(question)}</li>
            ))}
          </ol>
          {bookingUrl ? (
            <a className={bookClass} href={bookingUrl} target="_blank" rel="noopener noreferrer">
              {t("book")}
            </a>
          ) : (
            <Link className={bookClass} href="/next-steps">
              {t("book")}
            </Link>
          )}
        </section>

        <section className={styles.part2}>
          <div className={styles.p2head}>
            <svg viewBox="0 0 120 40" width="120" height="40" fill="none" stroke="var(--sb-motif)" strokeWidth="1.1" strokeLinecap="round" aria-hidden>
              <path d="M60 40 V6 M60 26 C52 22 46 16 40 14 M60 26 C68 22 74 16 80 14 M60 16 C56 12 54 8 52 4 M60 16 C64 12 66 8 68 4" />
              <g fill="var(--sb-dot)" stroke="none">
                <circle cx="60" cy="6" r="2.6" />
                <circle cx="40" cy="14" r="2" />
                <circle cx="80" cy="14" r="2" />
              </g>
            </svg>
            <p className={styles.eye}>{t("p2Eyebrow")}</p>
            <h2 className={styles.p2title}>{t("p2Title")}</h2>
            <p className={styles.muted}>{t("p2Body")}</p>
          </div>
          {content.wholePattern.map((theme, index) => (
            <article key={`${index}-${theme.label}`} className={styles.theme}>
              <p className={styles.lab}>
                {String(index + 1).padStart(2, "0")} · {withBdi(theme.label)}
              </p>
              <h3>{withBdi(theme.title)}</h3>
              <p>{withBdi(theme.body)}</p>
              <p className={styles.q}>{withBdi(theme.question)}</p>
            </article>
          ))}
          <div className={`${styles.box} ${styles.center}`}>
            <p className={styles.eye}>{t("travelsTitle")}</p>
            <p>{t("travelsBody")}</p>
          </div>
        </section>
      </div>

      <SakanFooter quote={t("quote")}>
        <p className="max-w-[560px] text-xs leading-5 text-sb-ink-soft">{t("disclaimer")}</p>
      </SakanFooter>
    </>
  );
}
