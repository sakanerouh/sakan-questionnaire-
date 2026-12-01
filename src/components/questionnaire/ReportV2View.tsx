"use client";

import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { Link } from "@/i18n/navigation";
import type { GeneratedReportV2 } from "@/lib/generatedReportV2";
import type { SakanResult } from "@/lib/schemas";

const card =
  "rounded-[8px] border border-[#e4cda9] bg-[#fffaf2]/78 p-6 shadow-[0_18px_55px_rgba(75,47,32,0.08)] sm:p-8";
const eyebrow = "text-xs font-semibold uppercase tracking-[0.2em] text-[#7C3C60]";
const heading = "mt-2 text-2xl font-semibold text-[#352317]";
const bodyText = "text-base leading-8 text-[#5d402d]";

function Section({ label, title, children }: { label: string; title: ReactNode; children: ReactNode }) {
  return (
    <section className={card}>
      <p className={eyebrow}>{label}</p>
      <h2 className={heading}>{title}</h2>
      <div className="mt-5 grid gap-4">{children}</div>
    </section>
  );
}

export function ReportV2View({ content, result }: { content: GeneratedReportV2; result: SakanResult }) {
  const t = useTranslations("reportV2");
  const roles = useTranslations("archetypes");
  const areaName = t(`area.${content.focusArea}`);
  const roleCard = (id: SakanResult["dominant"], reading: GeneratedReportV2["dominantRole"]) => (
    <div className="rounded-[8px] border border-[#ead5e2] bg-white/58 p-5">
      <p className="text-sm font-semibold text-[#7C3C60]">{roles(`${id}.name`)}</p>
      <p className="mt-2 text-lg italic text-[#352317]">“{roles(`${id}.promise`)}”</p>
      <p className="mt-3 text-sm leading-7 text-[#5d402d]">
        <strong>{t("gift")}:</strong> {reading.gift}
      </p>
      <p className="mt-1 text-sm leading-7 text-[#5d402d]">
        <strong>{t("burden")}:</strong> {reading.burden}
      </p>
    </div>
  );

  return (
    <>
      <section className={card}>
        <p className={eyebrow}>
          {t("areaEyebrow")} · {areaName}
        </p>
        <p className={`mt-4 text-lg leading-9 text-[#352317] sm:text-xl`}>{content.openingLetter}</p>
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <div className="rounded-[8px] border border-[#ead5e2] bg-white/58 p-4">
            <p className="text-sm font-semibold text-[#352317]">{t("part1Title")}</p>
            <p className="mt-1 text-sm text-[#6c4b37]">{t("part1Body")}</p>
          </div>
          <div className="rounded-[8px] border border-[#ead5e2] bg-white/58 p-4">
            <p className="text-sm font-semibold text-[#352317]">{t("part2Title")}</p>
            <p className="mt-1 text-sm text-[#6c4b37]">{t("part2Body")}</p>
          </div>
        </div>
      </section>

      <Section label={t("s1Eyebrow")} title={t("s1Title")}>
        <div className="grid gap-4 lg:grid-cols-2">
          {roleCard(result.dominant, content.dominantRole)}
          {roleCard(result.secondary, content.secondaryRole)}
        </div>
      </Section>

      <Section label={t("s2Eyebrow")} title={t("s2Title")}>
        <ul className="grid gap-3">
          {content.silentPromises.map((promise) => (
            <li key={promise} className="flex items-baseline gap-3 text-lg leading-8 text-[#352317]">
              <span aria-hidden className="h-2 w-2 shrink-0 rounded-full bg-[#C98592]" />
              <span>{promise}</span>
            </li>
          ))}
        </ul>
        <p className="text-sm text-[#6c4b37]">{t("s2Note")}</p>
      </Section>

      <Section label={t("s3Eyebrow", { area: areaName })} title={t("s3Title")}>
        <div className="divide-y divide-[#ead5e2] border-y border-[#ead5e2]">
          {content.areaMoments.map((moment) => (
            <div key={moment.moment} className="grid gap-2 py-4 sm:grid-cols-[180px_1fr] sm:gap-5">
              <p className="font-semibold text-[#352317]">{moment.moment}</p>
              <p className={bodyText}>{moment.text}</p>
            </div>
          ))}
        </div>
        <div className="rounded-[8px] bg-white/58 p-5">
          <p className={eyebrow}>{t("costs")}</p>
          <ul className="mt-3 grid gap-2 sm:grid-cols-3">
            {content.areaCosts.map((cost) => (
              <li key={cost} className="text-sm leading-6 text-[#5d402d]">
                {cost}
              </li>
            ))}
          </ul>
          <p className="mt-4 text-lg italic text-[#352317]">{content.areaQuestion}</p>
        </div>
      </Section>

      <Section
        label={t("s4Eyebrow")}
        title={
          <>
            {t("s4Title")} <em className="text-[#7C3C60]">{content.firstShift.name}</em>
          </>
        }
      >
        <p className={bodyText}>{content.firstShift.intro}</p>
        <ol className="grid gap-3">
          {content.firstShift.steps.map((step, index) => (
            <li key={step} className="flex items-start gap-3">
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-[#C98592] text-sm text-[#7C3C60]">
                {index + 1}
              </span>
              <span className={bodyText}>{step}</span>
            </li>
          ))}
        </ol>
        <div className="rounded-[8px] border border-[#ead5e2] bg-white/58 p-5">
          <div className="grid grid-cols-7 gap-2 text-center text-xs text-[#6c4b37]">
            {[1, 2, 3, 4, 5, 6, 7].map((day) => (
              <span key={day}>{t("day", { day })}</span>
            ))}
          </div>
          <p className="mt-4 text-sm leading-7 text-[#5d402d]">{content.firstShift.eveningQuestion}</p>
        </div>
      </Section>

      <Section label={t("s5Eyebrow")} title={t("s5Title")}>
        <div className="grid gap-4 sm:grid-cols-3">
          {content.ripple.map((item) => (
            <div key={item.area}>
              <p className="font-semibold text-[#352317]">{item.area}</p>
              <p className="mt-1 text-sm leading-7 text-[#5d402d]">{item.text}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section label={t("s6Eyebrow")} title={t("s6Title")}>
        <ol className="grid list-decimal gap-2 ps-5">
          {content.callQuestions.map((question) => (
            <li key={question} className={bodyText}>
              {question}
            </li>
          ))}
        </ol>
        <Link
          href="/next-steps"
          className="sakan-gradient inline-flex min-h-11 w-fit items-center justify-center rounded-full px-5 text-sm font-semibold text-[#fffaf2]"
        >
          {t("book")}
        </Link>
      </Section>

      <section className={`${card} text-center`}>
        <p className={eyebrow}>{t("p2Eyebrow")}</p>
        <h2 className="mt-2 text-3xl font-semibold text-[#352317]">{t("p2Title")}</h2>
        <p className="mx-auto mt-3 max-w-2xl text-base leading-8 text-[#6c4b37]">{t("p2Body")}</p>
      </section>

      {content.wholePattern.map((theme, index) => (
        <section key={`${index}-${theme.label}`} className={card}>
          <p className={eyebrow}>
            {String(index + 1).padStart(2, "0")} · {theme.label}
          </p>
          <h3 className={heading}>{theme.title}</h3>
          <p className={`mt-4 ${bodyText}`}>{theme.body}</p>
          <p className="mt-4 text-lg italic text-[#7A3542]">{theme.question}</p>
        </section>
      ))}

      <section className={`${card} text-center`}>
        <p className={eyebrow}>{t("travelsTitle")}</p>
        <p className="mx-auto mt-3 max-w-2xl text-base leading-8 text-[#5d402d]">{t("travelsBody")}</p>
        <p className="mx-auto mt-6 max-w-2xl text-xl italic text-[#352317]">{t("quote")}</p>
        <p className="mx-auto mt-6 max-w-2xl text-xs leading-6 text-[#6c4b37]">{t("disclaimer")}</p>
      </section>
    </>
  );
}
