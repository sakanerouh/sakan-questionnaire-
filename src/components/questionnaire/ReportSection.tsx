import type { ReportBlock } from "@/lib/report";

export function ReportSection({ block }: { block: ReportBlock }) {
  return (
    <section className="sb-card flex flex-col gap-4 p-6 sm:p-8">
      <h2 className="font-sb-serif text-[1.7rem] leading-tight font-normal">{block.title}</h2>
      <p className="m-0">{block.body}</p>
      {block.bullets && block.bullets.length > 0 && (
        <ul className="m-0 grid list-none gap-3 p-0">
          {block.bullets.map((item) => (
            <li key={item} className="rounded-2xl bg-sb-white p-4 text-sm leading-6 text-sb-ink-soft">
              {item}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
