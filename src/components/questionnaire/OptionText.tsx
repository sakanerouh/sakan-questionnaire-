/** Keys 1–9 and 0 pick the first ten options (see QuestionnaireFlow's keyboard handler). */
export const optionShortcut = (index: number) =>
  index < 9 ? String(index + 1) : index === 9 ? "0" : undefined;

export function OptionText({ label, hint }: { label: string; hint?: string }) {
  if (!hint) return <span className="sb-option__title">{label}</span>;
  return (
    <span>
      <span className="sb-option__title">{label}</span>
      <span className="sb-option__hint">{hint}</span>
    </span>
  );
}
