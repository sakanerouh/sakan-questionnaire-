"use client";

import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { usePathname, useRouter } from "@/i18n/navigation";
import { routing, type AppLocale } from "@/i18n/routing";
import { preservePathAndSearch } from "@/i18n/path";

const choices = routing.locales;

type Theme = "rose" | "olive" | "sakan";
type Variant = "group" | "toggle";

// Classes per theme: group border/background, separator, focus ring, selected, idle.
const themes: Record<Theme, { group: string; separator: string; ring: string; on: string; off: string }> = {
  rose: {
    group: "border-[#DDA8C8]/70 bg-[#fffaf2]/80 shadow-sm",
    separator: "text-[#b98aa5]",
    ring: "focus-visible:ring-[#A95888]",
    on: "bg-[#7C3C60] text-[#fffaf2]",
    off: "text-[#7C3C60] hover:bg-[#f5e4ee]",
  },
  olive: {
    group: "border-[#c6c7bd] bg-[#fbf9f8]/80",
    separator: "text-[#82542a]/55",
    ring: "focus-visible:ring-[#82542a]",
    on: "bg-[#3e4631] text-[#fbf9f2]",
    off: "text-[#3e4631] hover:bg-[#eae8e7]",
  },
  // SakanBody design (src/styles/sakan-theme.css)
  sakan: {
    group: "border-sb-line-2 bg-sb-white",
    separator: "text-sb-line-2",
    ring: "focus-visible:ring-sb-accent",
    on: "bg-sb-accent text-sb-white",
    off: "text-sb-ink-soft hover:bg-sb-blush",
  },
};

const languageLabels: Record<AppLocale, string> = {
  en: "EN",
  fr: "FR",
  ar: "AR",
};

/** Each language's own name, for the single "toggle" button. */
const nativeNames: Record<AppLocale, string> = {
  en: "English",
  fr: "Français",
  ar: "عربي",
};

function LanguageSwitcherInner({
  className = "",
  theme = "rose",
  variant = "group",
}: {
  className?: string;
  theme?: Theme;
  variant?: Variant;
}) {
  const locale = useLocale() as AppLocale;
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const t = useTranslations("common");
  const style = themes[theme];

  const selectLocale = (nextLocale: AppLocale) => {
    if (nextLocale === locale) return;
    router.replace(preservePathAndSearch(pathname, searchParams.toString()), { locale: nextLocale });
  };

  // One button naming the other language (the sales, Begin and Ready pages): it fits a phone's header row.
  if (variant === "toggle") {
    const next = choices.find((choice) => choice !== locale) ?? routing.defaultLocale;
    return (
      <button type="button" lang={next} onClick={() => selectLocale(next)} className={className}>
        {nativeNames[next]}
      </button>
    );
  }

  return (
    <div
      role="group"
      aria-label={t("languageSelector")}
      className={`inline-flex items-center rounded-full border p-1 text-xs font-semibold backdrop-blur ${style.group} ${className}`}
    >
      {choices.map((choice, index) => (
        <span key={choice} className="contents">
          {index > 0 && (
            <span aria-hidden className={`px-0.5 ${style.separator}`}>
              |
            </span>
          )}
          <button
            type="button"
            lang={choice}
            aria-pressed={choice === locale}
            aria-label={t("switchLanguage", {
              language: choice === "ar" ? "العربية" : languageLabels[choice],
            })}
            onClick={() => selectLocale(choice)}
            className={`min-h-9 min-w-10 rounded-full px-2 transition focus:outline-none focus-visible:ring-2 ${style.ring} ${
              choice === locale ? style.on : style.off
            }`}
          >
            {languageLabels[choice]}
          </button>
        </span>
      ))}
    </div>
  );
}

export function LanguageSwitcher({
  className = "",
  theme = "rose",
  variant = "group",
}: {
  className?: string;
  theme?: Theme;
  /** "group": every language side by side. "toggle": one pill with the other language's name; style it with className. */
  variant?: Variant;
}) {
  const locale = useLocale() as AppLocale;
  const next = choices.find((choice) => choice !== locale) ?? routing.defaultLocale;
  const fallback = variant === "toggle"
    ? <span lang={next} className={className} aria-hidden>{nativeNames[next]}</span>
    : <div className={`h-11 w-[154px] ${className}`} aria-hidden />;
  return (
    <Suspense fallback={fallback}>
      <LanguageSwitcherInner className={className} theme={theme} variant={variant} />
    </Suspense>
  );
}
