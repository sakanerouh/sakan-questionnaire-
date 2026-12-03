/** Thin nerve line with a pulsing synapse, plus "Question 7 of 24". Fills from the start side (right in Arabic). */
export function ProgressBar({
  current,
  total,
  label,
}: {
  current: number;
  total: number;
  label: string;
}) {
  const percent = Math.round((current / Math.max(total, 1)) * 100);

  return (
    <div className="sb-progress">
      <div
        className="sb-progress__track"
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={current}
        aria-valuetext={label}
      >
        <div className="sb-progress__fill" style={{ width: `${percent}%` }} />
      </div>
      <span aria-hidden>{label}</span>
    </div>
  );
}
