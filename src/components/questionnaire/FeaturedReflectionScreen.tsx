import { useTranslations } from "next-intl";
import { accentLastWord, DotList } from "@/components/sakan/Brand";
import type { Answers } from "@/lib/schemas";
import type { QuestionnaireTranslation } from "@/lib/questionnaireSnapshot";

const asArray = (value: unknown) => (Array.isArray(value) ? value : []);

export function FeaturedReflectionScreen({
  title,
  body,
  childhoodQuestionId,
  sabotageQuestionId,
  answers,
  translation,
}: {
  title: string;
  body: string;
  childhoodQuestionId: string;
  sabotageQuestionId: string;
  answers: Answers;
  translation: QuestionnaireTranslation;
}) {
  const ui = useTranslations("questionnaireUi");
  const childhood = asArray(answers[childhoodQuestionId]);
  const sabotage = asArray(answers[sabotageQuestionId]);
  const label = (questionId: string, id: string) =>
    translation.screens[questionId]?.options?.[id] ?? id;

  return (
    <>
      <p className="sb-eyebrow mt-3.5">{ui("featuredReflection")}</p>
      <h1 className="sb-h1 text-[clamp(2.1rem,5.5vw,3rem)]">{accentLastWord(title)}</h1>
      <p className="sb-lead">{body}</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <section className="sb-card flex flex-col gap-3 p-6">
          <h2 className="text-[.92rem] font-medium text-sb-accent">{ui("childhoodProtection")}</h2>
          <DotList
            items={childhood.length ? childhood.map((item) => label(childhoodQuestionId, item)) : [ui("childhoodPending")]}
          />
        </section>
        <section className="sb-card sb-card--line flex flex-col gap-3 p-6">
          <h2 className="text-[.92rem] font-medium text-sb-accent">{ui("sabotageNow")}</h2>
          <DotList
            items={sabotage.length ? sabotage.map((item) => label(sabotageQuestionId, item)) : [ui("sabotagePending")]}
          />
        </section>
      </div>
    </>
  );
}
