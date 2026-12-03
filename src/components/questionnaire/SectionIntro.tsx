import { accentLastWord, withBdi } from "@/components/sakan/Brand";

export function SectionIntro({
  eyebrow,
  title,
  body,
}: {
  eyebrow?: string;
  title: string;
  body: string;
}) {
  return (
    <>
      {eyebrow && <p className="sb-eyebrow mt-3.5">{withBdi(eyebrow)}</p>}
      <h1 className="sb-h1 text-[clamp(2.1rem,5.5vw,3rem)]">{accentLastWord(title)}</h1>
      <p className="sb-lead">{withBdi(body)}</p>
      <div className="sb-divider" aria-hidden />
    </>
  );
}
