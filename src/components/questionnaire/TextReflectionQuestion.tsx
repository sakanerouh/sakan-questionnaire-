export function TextReflectionQuestion({
  value,
  onChange,
  placeholder,
  labelledBy,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  labelledBy: string;
}) {
  return (
    <textarea
      value={value}
      onChange={(event) => onChange(event.target.value)}
      placeholder={placeholder ?? ""}
      aria-labelledby={labelledBy}
      className="sb-textarea"
    />
  );
}
