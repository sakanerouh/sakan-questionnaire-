import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { Fragment, type ReactNode } from "react";
import { Link } from "@/i18n/navigation";

// Shared pieces of the SakanBody design (see src/styles/sakan-theme.css).

const LOGO_RATIO = 469 / 600; // public/brand/logo.png

export function SakanLogo({ height, priority = false }: { height: number; priority?: boolean }) {
  return (
    <Image
      src="/brand/logo.png"
      alt=""
      width={Math.round(height * LOGO_RATIO)}
      height={height}
      priority={priority}
    />
  );
}

/** Top bar with the logo and "Sakan eRouh" / "سكن الروح"; `children` sit at the other end (language switcher). */
export function SakanTop({ linkHome = false, children }: { linkHome?: boolean; children?: ReactNode }) {
  const locale = useLocale();
  const t = useTranslations("auditCheckout");
  const brand = (
    <>
      <SakanLogo height={44} priority />
      <span>{locale === "ar" ? "سكن الروح" : "Sakan eRouh"}</span>
    </>
  );

  return (
    <header className="sb-top">
      {linkHome ? (
        <Link href="/" className="sb-brand" aria-label={t("home")}>
          {brand}
        </Link>
      ) : (
        <div className="sb-brand">{brand}</div>
      )}
      {children}
    </header>
  );
}

export function SakanFooter({ quote, children }: { quote: string; children?: ReactNode }) {
  return (
    <footer className="sb-footer">
      <SakanLogo height={48} />
      <p className="sb-quote text-[1.05rem]">{quote}</p>
      {children}
    </footer>
  );
}

/** A centred message on a white page, for loading, access and error states. */
export function SakanStatus({
  title,
  body,
  busy = false,
  children,
}: {
  title?: ReactNode;
  body?: ReactNode;
  busy?: boolean;
  children?: ReactNode;
}) {
  return (
    <main className="sb-page">
      <SakanTop />
      <div className="sb-wrap flex flex-col items-center gap-5 py-14 text-center" aria-live="polite">
        <Image
          src="/brand/motifs/ripples.svg"
          alt=""
          width={120}
          height={120}
          className={busy ? "sb-syn" : undefined}
        />
        {title && <h1 className="sb-question">{title}</h1>}
        {body && <p className="sb-lead">{body}</p>}
        {children}
      </div>
    </main>
  );
}

/** List with the small pink synapse dots. */
export function DotList({ items, className = "" }: { items: ReactNode[]; className?: string }) {
  return (
    <ul className={`m-0 flex list-none flex-col gap-2 p-0 ${className}`}>
      {items.map((item, index) => (
        <li key={index} className="flex items-baseline gap-2.5">
          <span aria-hidden className="size-[7px] flex-none -translate-y-[2px] rounded-full bg-sb-dot" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

/** Wraps the last word in <em>, which the theme shows in the accent colour. */
export function accentLastWord(text: string): ReactNode {
  const trimmed = text.trimEnd();
  const split = trimmed.lastIndexOf(" ");
  if (split < 0) return trimmed;
  return (
    <>
      {withBdi(trimmed.slice(0, split + 1))}
      <em>{trimmed.slice(split + 1)}</em>
    </>
  );
}

/**
 * Keeps the Latin brand name "SakanBody" isolated (and readable) inside Arabic text.
 * One wrapping span, so flex parents such as .sb-eyebrow don't space the pieces apart.
 */
export function withBdi(text: string): ReactNode {
  if (!text.includes("SakanBody")) return text;
  return (
    <span>
      {text.split(/(SakanBody)/).map((part, index) =>
        part === "SakanBody" ? <bdi key={index}>SakanBody</bdi> : <Fragment key={index}>{part}</Fragment>,
      )}
    </span>
  );
}

/** Options for SweetAlert2 dialogs so they use the theme's colours and fonts. */
export const sakanSwal = {
  confirmButtonColor: "var(--sb-accent)",
  background: "var(--sb-white)",
  color: "var(--sb-ink)",
  customClass: { popup: "sb-swal" },
} as const;
