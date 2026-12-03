import Image from "next/image";
import { useTranslations } from "next-intl";
import { SakanTop } from "./Brand";

/** "Your report is being written." Shown while answers are scored and while the report is generated. */
export function ReportWritingScreen() {
  const t = useTranslations("reportUi");

  return (
    <main className="sb-page">
      <SakanTop />
      <div className="sb-wrap flex flex-col items-center gap-[22px] pt-[30px] pb-16 text-center" role="status">
        <Image src="/brand/motifs/ripples.svg" alt="" width={240} height={240} className="sb-syn" priority />
        <p className="sb-eyebrow">{t("writingEyebrow")}</p>
        <h1 className="sb-h1">{t.rich("writingHeadline", { em: (chunks) => <em>{chunks}</em> })}</h1>
        <p className="sb-lead">{t("writingLine")}</p>
        <div className="sb-divider w-full" aria-hidden />
        <p className="sb-quote">{t("writingQuote")}</p>
      </div>
    </main>
  );
}
