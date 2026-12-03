import { useTranslations } from "next-intl";
import type { Screen } from "@/lib/questionnaire";
import type { QuestionnaireScreenCopy } from "@/lib/questionnaireSnapshot";
import { FOCUS_AREA_QUESTION_ID } from "@/lib/scoring";
import { MultiSelectQuestion } from "./MultiSelectQuestion";
import { SingleSelectQuestion } from "./SingleSelectQuestion";
import { TextReflectionQuestion } from "./TextReflectionQuestion";

export function QuestionScreen({
  screen,
  value,
  onChange,
  otherValue,
  onOtherChange,
  copy,
  section,
}: {
  screen: Extract<Screen, { type: "question" }>;
  value: string | string[] | undefined;
  onChange: (value: string | string[]) => void;
  otherValue?: string;
  onOtherChange: (value: string) => void;
  copy: QuestionnaireScreenCopy;
  section: string;
}) {
  const ui = useTranslations("questionnaireUi");
  const common = useTranslations("common");
  const prompt = copy.prompt ?? screen.id;
  const promptId = `${screen.id}-prompt`;
  const helper = copy.helper;
  const placeholder = copy.placeholder || ui("defaultPlaceholder");
  const getLabel = (id: string) => copy.options?.[id] ?? id;
  // The area question shows one line under each area.
  const getHint = (id: string) =>
    screen.id === FOCUS_AREA_QUESTION_ID && ui.has(`focusAreaHints.${id}`)
      ? ui(`focusAreaHints.${id}`)
      : undefined;
  const hasOther = typeof value === "string" ? value === "other" : value?.includes("other");

  return (
    <>
      <p className="sb-eyebrow mt-3.5">{section}</p>
      <h1 id={promptId} className="sb-question">
        {prompt}
      </h1>
      {helper && <p className="sb-lead -mt-2">{helper}</p>}
      {screen.questionType === "single" && (
        <SingleSelectQuestion
          name={screen.id}
          legend={prompt}
          options={screen.options ?? []}
          value={typeof value === "string" ? value : ""}
          onChange={onChange}
          getLabel={getLabel}
          getHint={getHint}
        />
      )}
      {screen.questionType === "multi" && (
        <MultiSelectQuestion
          name={screen.id}
          legend={prompt}
          options={screen.options ?? []}
          value={Array.isArray(value) ? value : []}
          onChange={onChange}
          getLabel={getLabel}
        />
      )}
      {screen.questionType === "text" && (
        <TextReflectionQuestion
          value={typeof value === "string" ? value : ""}
          onChange={onChange}
          placeholder={placeholder}
          labelledBy={promptId}
        />
      )}
      {hasOther && (
        <div>
          <label className="sr-only" htmlFor={`${screen.id}-other`}>{common("other")}</label>
          <textarea
            id={`${screen.id}-other`}
            value={otherValue ?? ""}
            onChange={(event) => onOtherChange(event.target.value)}
            placeholder={common("otherPlaceholder")}
            className="sb-textarea min-h-28"
          />
        </div>
      )}
      {screen.optional && <p className="sb-lead text-[.92rem]">{ui("optional")}</p>}
    </>
  );
}
