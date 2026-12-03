import type { Option } from "@/lib/questionnaire";
import { OptionText, optionShortcut } from "./OptionText";

export function SingleSelectQuestion({
  name,
  legend,
  options,
  value,
  onChange,
  getLabel,
  getHint,
}: {
  name: string;
  legend: string;
  options: Option[];
  value: string;
  onChange: (value: string) => void;
  getLabel: (id: string) => string;
  getHint?: (id: string) => string | undefined;
}) {
  const withHints = options.some((option) => getHint?.(option.id));

  return (
    <fieldset className={`sb-options min-w-0 ${withHints ? "gap-[9px]" : ""}`}>
      <legend className="sr-only">{legend}</legend>
      {options.map((option, index) => (
        <label key={option.id} className={`sb-option ${withHints ? "px-[18px] py-3" : ""}`}>
          <input
            type="radio"
            name={name}
            value={option.id}
            checked={value === option.id}
            onChange={() => onChange(option.id)}
            aria-keyshortcuts={optionShortcut(index)}
          />
          <span className="sb-option__mark" aria-hidden />
          <OptionText label={getLabel(option.id)} hint={getHint?.(option.id)} />
        </label>
      ))}
    </fieldset>
  );
}
