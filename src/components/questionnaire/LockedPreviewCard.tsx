import { LockKeyhole } from "lucide-react";
import { useTranslations } from "next-intl";

export function LockedPreviewCard({ title }: { title: string }) {
  const t = useTranslations("resultUi");
  return (
    <div className="sb-card sb-card--line flex items-start justify-between gap-4 p-5">
      <div className="flex flex-col gap-2">
        <p className="text-[.78rem] font-medium tracking-[.2em] text-sb-accent uppercase rtl:tracking-normal rtl:normal-case">
          {t("locked")}
        </p>
        <h3 className="font-sb-serif text-[1.35rem] leading-[1.25] font-normal">{title}</h3>
        <p className="text-sm text-sb-ink-soft blur-[2px]">{t("lockedBody")}</p>
      </div>
      <LockKeyhole className="h-5 w-5 shrink-0 text-sb-dot" aria-hidden />
    </div>
  );
}
