import type { Option } from "@/lib/questionnaire";
import { OptionText, optionShortcut } from "./OptionText";

export function MultiSelectQuestion({
  name,
  legend,
  options,
  value,
  onChange,
  getLabel,
}: {
  name: string;
  legend: string;
  options: Option[];
  value: string[];
  onChange: (value: string[]) => void;
  getLabel: (id: string) => string;
}) {
  const toggle = (id: string) => {
    onChange(value.includes(id) ? value.filter((item) => item !== id) : [...value, id]);
  };

  return (
    <fieldset className="sb-options min-w-0">
      <legend className="sr-only">{legend}</legend>
      {options.map((option, index) => (
        <label key={option.id} className="sb-option sb-option--multi">
          <input
            type="checkbox"
            name={name}
            value={option.id}
            checked={value.includes(option.id)}
            onChange={() => toggle(option.id)}
            aria-keyshortcuts={optionShortcut(index)}
          />
          <span className="sb-option__mark" aria-hidden />
          <OptionText label={getLabel(option.id)} />
        </label>
      ))}
    </fieldset>
  );
}
