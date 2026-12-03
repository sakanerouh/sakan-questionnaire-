import Image from "next/image";
import { Play } from "lucide-react";
import { useTranslations } from "next-intl";
import { AuditIntroVideo } from "@/components/AuditIntroVideo";
import { accentLastWord, DotList, withBdi } from "@/components/sakan/Brand";

/** The first screen of the audit. */
export function WelcomeScreen({
  eyebrow,
  title,
  body,
  onBegin,
}: {
  eyebrow?: string;
  title: string;
  body: string;
  onBegin: () => void;
}) {
  const ui = useTranslations("questionnaireUi");
  const checkout = useTranslations("auditCheckout");
  const video = useTranslations("auditVideo");

  return (
    <>
      <div className="sb-halo mx-auto h-[210px] w-full max-w-[342px]">
        <Image src="/brand/motifs/nerve-tree.svg" alt="" width={230} height={230} priority />
      </div>
      {eyebrow && <p className="sb-eyebrow">{withBdi(eyebrow)}</p>}
      <h1 className="sb-h1">{accentLastWord(title)}</h1>
      <p className="sb-lead">{withBdi(body)}</p>
      <DotList items={[checkout("duration"), ui("progressSaved"), ui("welcomeReportLine")]} />
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
        <button type="button" className="sb-btn" onClick={onBegin} aria-keyshortcuts="Enter ArrowRight PageDown">
          {ui("begin")}
        </button>
        <AuditIntroVideo
          onContinue={onBegin}
          triggerClassName="sb-btn sb-btn--text"
          triggerContent={
            <>
              <Play size={14} fill="currentColor" aria-hidden />
              {video("trigger")}
            </>
          }
        />
      </div>
      <p className="sb-quote border-t border-sb-line pt-2 text-[1.15rem]">{ui("welcomeQuote")}</p>
    </>
  );
}
