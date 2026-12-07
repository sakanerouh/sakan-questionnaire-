"use client";

import { useTranslations } from "next-intl";
import { SakanFooter, withBdi } from "@/components/sakan/Brand";
import { RoleBars } from "@/components/sakan/ReportReady";
import { Link } from "@/i18n/navigation";
import { archetypeOrder } from "@/lib/archetypes";
import type { GeneratedReportV2, WholePatternSection } from "@/lib/generatedReportV2";
import type { SakanResult } from "@/lib/schemas";
import styles from "./ReportV2View.module.css";

/** Blank lines inside a field start a new paragraph (same rule as the PDF). */
function Paragraphs({ text, className }: { text: string; className?: string }) {
  return (
    <>
      {text
        .split(/\n\s*\n/)
        .filter((part) => part.trim())
        .map((part, index) => (
          <p key={index} className={className}>
            {withBdi(part.trim())}
          </p>
        ))}
    </>
  );
}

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
  const areaName = t(`area.${content.focusArea}`);
  // 01: the two driving protectors first, then the other two.
  const driving = [result.dominant, result.secondary];
  const cardOrder = [...driving, ...archetypeOrder.filter((id) => !driving.includes(id))];
  // The promise is on the score bar above, so the card carries the name and the area line.
  const protectorCard = (id: SakanResult["dominant"]) => (
    <div key={id} className={styles.card}>
      <span className={styles.role}>{roles(`${id}.name`)}</span>
      <p>{withBdi(content.protectorsInArea[id])}</p>
    </div>
  );
  const theme = (section: WholePatternSection, index: number) => (
    <article key={`${index}-${section.label}`} className={styles.theme}>
      <p className={styles.lab}>
        {String(index + 1).padStart(2, "0")} · {withBdi(section.label)}
      </p>
      <h3>{withBdi(section.title)}</h3>
      <div className={styles.beat}>
        <span className={styles.bl}>{t("beats.answersShow")}</span>
        <Paragraphs text={section.answersShow} />
      </div>
      <div className={styles.beat}>
        <span className={styles.bl}>{t("beats.livesInYou")}</span>
        <Paragraphs text={section.livesInYou} />
      </div>
      <div className={styles.beat}>
        <span className={styles.bl}>{t("beats.giftCost")}</span>
        <p>
          <b>{t("gift")}:</b> {withBdi(section.gift)}
        </p>
        <p>
          <b>{t("cost")}:</b> {withBdi(section.cost)}
        </p>
      </div>
      <div className={styles.keep}>
        <span className={styles.bl}>{t("beats.lineToKeep")}</span>
        <p className={styles.serif}>{withBdi(section.lineToKeep)}</p>
      </div>
      <div className={styles.beat}>
        <span className={styles.bl}>{t("beats.toSitWith")}</span>
        <p className={styles.q}>{withBdi(section.toSitWith)}</p>
      </div>
    </article>
  );
  const shift = content.firstShift;
  const bookClass = "sb-btn self-start";

  return (
    <>
      <div className={styles.doc}>
        <section className={styles.section}>
          {content.openingLetter.map((paragraph, index) => (
            <Paragraphs key={index} text={paragraph} className={styles.serif} />
          ))}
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
          <div className={styles.grid2}>{cardOrder.map(protectorCard)}</div>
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
          <Paragraphs text={content.promisesTogether} />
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
            <p className={styles.eye}>{t("fourProtectors")}</p>
            <b>{withBdi(content.fourProtectorsMoment.moment)}</b>
            <Paragraphs text={content.fourProtectorsMoment.scene} />
          </div>
          <div className={styles.sub}>
            <p className={styles.eye}>{t(`whyArea.${content.focusArea}`)}</p>
            <Paragraphs text={content.whyThisArea} />
          </div>
          <div className={styles.box}>
            <p className={styles.eye}>{t("costs")}</p>
            <ul className={`${styles.costs} m-0 list-none p-0`}>
              {content.areaCosts.map((item) => (
                <li key={item.cost}>
                  <b>{withBdi(item.cost)}</b>
                  <span>{withBdi(item.explanation)}</span>
                </li>
              ))}
            </ul>
            <p className={styles.q}>{withBdi(content.areaQuestion)}</p>
          </div>
        </section>

        <section className={styles.section}>
          <p className={styles.eye}>{t("s4Eyebrow")}</p>
          <h2>
            {t("s4Title")} <em>{withBdi(shift.name)}</em>
          </h2>
          <p>{withBdi(shift.intro)}</p>
          <ol className={styles.steps}>
            {shift.steps.map((step, index) => (
              <li key={step}>
                <span className={styles.num}>{index + 1}</span>
                <span>{withBdi(step)}</span>
              </li>
            ))}
          </ol>
          <div className={styles.rows}>
            {([
              ["whyItWorks", shift.whyItWorks],
              ["notice", shift.whatYouMayNotice],
              ["hard", shift.whenItFeelsHard],
            ] as const).map(([label, text]) => (
              <div key={label} className={styles.row}>
                <b>{t(label)}</b>
                <span>{withBdi(text)}</span>
              </div>
            ))}
          </div>
          <div className={styles.tracker}>
            <p className={styles.muted}>{withBdi(shift.tracker)}</p>
            <div className={styles.days}>
              {[1, 2, 3, 4, 5, 6, 7].map((day) => (
                <div key={day}>
                  <span aria-hidden />
                  {t("day", { day })}
                </div>
              ))}
            </div>
            <p className={styles.muted}>
              <b>{t("evening")}:</b> {withBdi(shift.eveningQuestion)}
            </p>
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
          {content.wholePattern.map(theme)}
          <div className={styles.closing}>
            <p className={styles.eye}>{t("closing")}</p>
            <Paragraphs text={content.closingNote} className={styles.serif} />
          </div>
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
