"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { richTags } from "@/components/sakan/rich";
import { useQuestionnaireStore } from "@/lib/questionnaireStore";
import { applyAuditState, auditRequest, initializeAuditClient } from "@/lib/audit/client";
import type { AuditAccessState, AuditPrice } from "@/lib/audit/types";
import { auditValues } from "@/content/auditSettings";
import { nextStepsWhatsAppUrl } from "@/content/nextSteps";
import styles from "./AuditCheckout.module.css";

// "Before we begin" (design/sakanbody-audit-ui-handoff/reference/html/audit-step2-begin-*.html):
// first name, email, updates and consent, then Stripe or a bank transfer on WhatsApp.
// /questionnaire/checkout shows it first; Stripe returns to /questionnaire/payment, which shows it
// again with the payment status. /questionnaire/resume restores an audit from an access link.

const resumeRequests = new Map<string, Promise<AuditAccessState>>();

function BeginFrame({ activeStep = 0, children }: { activeStep?: number; children: React.ReactNode }) {
  const b = useTranslations("beginPage");
  const locale = useLocale();
  return (
    <main className={`sb-page ${styles.page} ${locale === "ar" ? styles.ar : ""}`}>
      <header className={styles.header}>
        <span className={styles.brand}>{locale === "ar" ? "سكن الروح" : "Sakan eRouh"}</span>
        <div className={styles.headerEnd}>
          <LanguageSwitcher variant="toggle" className="sb-lang" />
          <Link href="/" className={styles.back}>{b("back")}</Link>
        </div>
      </header>
      <div className={styles.content}>
        <ol aria-label={b("stepsLabel")} className={styles.steps}>
          {(b.raw("steps") as string[]).map((label, index) => (
            <li key={label} aria-current={index === activeStep ? "step" : undefined}>
              <span className={styles.circle} aria-hidden="true">{index + 1}</span>{label}
            </li>
          ))}
        </ol>
        {children}
      </div>
    </main>
  );
}

export function AuditCheckout({ step, price, checkoutId, cancelled = false, demo = false }: {
  step: "intro" | "payment" | "resume"; price: AuditPrice; checkoutId?: string; cancelled?: boolean; demo?: boolean;
}) {
  const t = useTranslations("auditCheckout");
  const b = useTranslations("beginPage");
  const locale = useLocale() as AppLocale;
  const router = useRouter();
  const email = useQuestionnaireStore((s) => s.email);
  const setEmail = useQuestionnaireStore((s) => s.setEmail);
  const firstName = useQuestionnaireStore((s) => s.firstName);
  const setFirstName = useQuestionnaireStore((s) => s.setFirstName);
  const [updates, setUpdates] = useState(false);
  const [consent, setConsent] = useState(false);
  const [state, setState] = useState<AuditAccessState | null>(null);
  const [busy, setBusy] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [whatsapp, setWhatsapp] = useState("");
  const { text: values } = auditValues(locale);
  const demoCheckout = demo && !price;
  const tags = richTags({ accent: styles.accent });

  useEffect(() => {
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    async function check() {
      try {
        let access: AuditAccessState;
        if (step === "resume") {
          const token = new URLSearchParams(window.location.hash.slice(1)).get("token") ?? "";
          if (!resumeRequests.has(token)) resumeRequests.set(token, auditRequest<AuditAccessState>("/api/questionnaire/resume", { token }));
          access = await resumeRequests.get(token)!;
          applyAuditState(access);
          if (!stopped) {
            window.history.replaceState(null, "", window.location.pathname);
            router.replace(access.result ? "/questionnaire/result" : "/questionnaire/start");
          }
          return;
        }
        access = await initializeAuditClient(locale);
        if (checkoutId) access = await auditRequest<AuditAccessState>("/api/checkout/verify", { sessionId: access.sessionId, checkoutId });
        if (stopped) return;
        setState(access); setBusy(false); setError("");
        if (access.granted && (step === "intro" || checkoutId || access.flow === "post_audit")) {
          router.replace(access.result ? "/questionnaire/result" : "/questionnaire/start");
          return;
        }
        if (!access.granted && (access.transferPending || checkoutId)) timer = setTimeout(check, 5000);
      } catch {
        if (!stopped) { setError(t(step === "resume" ? "linkError" : "accessError")); setBusy(false); }
      }
    }
    void check();
    return () => { stopped = true; clearTimeout(timer); };
  }, [locale, router, step, checkoutId, t, attempt]);

  async function pay(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!state || submitting) return;
    const method = ((event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null)?.value ?? "card";
    const popup = method === "transfer" ? window.open("about:blank", "_blank") : null;
    if (popup) popup.opener = null;
    setSubmitting(true); setError("");
    try {
      const data = await auditRequest<{ url?: string; granted?: boolean }>(method === "transfer" ? "/api/checkout/transfer" : "/api/checkout", {
        sessionId: state.sessionId, email, locale, firstName: firstName.trim(), marketingOptIn: updates, consent,
      });
      if (data.granted) { popup?.close(); setAttempt((value) => value + 1); return; }
      if (!data.url) throw new Error("Missing checkout URL");
      if (method === "transfer") {
        setWhatsapp(data.url);
        if (popup) popup.location.href = data.url;
        setState({ ...state, transferPending: true });
        setAttempt((value) => value + 1);
      } else { window.location.assign(data.url); }
    } catch { popup?.close(); setError(t("paymentError")); }
    finally { setSubmitting(false); }
  }

  const retry = () => { if (step === "resume") resumeRequests.clear(); setBusy(true); setAttempt((value) => value + 1); };
  const status = <>
    {error && <div className={`${styles.status} ${styles.error}`} role="alert">
      <p>{error}</p>
      <div className={styles.statusActions}>
        <button type="button" className={styles.textButton} onClick={retry}>{t("retry")}</button>
        <a className={styles.textButton} href={nextStepsWhatsAppUrl(locale === "ar" ? "مرحبًا، أحتاج إلى المساعدة للوصول إلى تدقيقي." : "Hello, I need help accessing my audit.")} target="_blank" rel="noopener noreferrer">{t("contact")}</a>
      </div>
    </div>}
    {busy && <p className={step === "resume" ? styles.lead : "sr-only"} role="status">{t("checking")}</p>}
  </>;

  if (step === "resume") return <BeginFrame>
    <section className={styles.formCard}><h1 className={styles.h1}>{t("restoring")}</h1>{status}</section>
  </BeginFrame>;

  const transferPending = Boolean(state?.transferPending || whatsapp);
  const confirmed = !busy && state?.granted;

  return <BeginFrame activeStep={checkoutId || transferPending ? 1 : 0}>
    <div className={styles.columns}>
      <section className={styles.formCard} aria-labelledby="begin-title">
        <h1 id="begin-title" className={styles.h1}>{b.rich("title", tags)}</h1>
        <p className={styles.lead}>{b("lead")}</p>
        {confirmed ? <div className={styles.status} role="status">
          <p>{t("confirmed")}</p>
          <Link href="/questionnaire/start" className={styles.pay}>{t("start")}</Link>
        </div> : <>
          {cancelled && <p className={styles.notice}>{t("cancelled")}</p>}
          {checkoutId && !error && !busy && <p className={styles.notice} role="status">{t("pendingCard")}</p>}
          <form id="begin-form" onSubmit={pay} className={styles.form}>
            <label className={styles.field}>{b("name")}
              <input name="firstName" type="text" required maxLength={100} autoComplete="given-name" placeholder={b("namePlaceholder")}
                className={styles.input} value={firstName} onChange={(event) => setFirstName(event.target.value)} />
            </label>
            <label className={styles.field}>{b("email")}
              <input name="email" type="email" required autoComplete="email" dir="ltr" placeholder={b("emailPlaceholder")}
                className={`${styles.input} ${styles.email}`} value={email} onChange={(event) => setEmail(event.target.value)} />
            </label>
            <label className={styles.check}>
              <input type="checkbox" checked={updates} onChange={(event) => setUpdates(event.target.checked)} />
              <span>{b.rich("updates", tags)}</span>
            </label>
            <div className={styles.note}>
              <h2 className={styles.noteTitle}>{b("noteTitle")}</h2>
              {[0, 1].map((index) => <p key={index} className={styles.noteText}>{b.rich(`notes.${index}`, tags)}</p>)}
              <label className={styles.consent}>
                <input type="checkbox" required checked={consent} onChange={(event) => setConsent(event.target.checked)} />
                <span>{b("consent")}</span>
              </label>
            </div>
            {status}
            <button type="submit" name="method" value="card" className={styles.pay}
              disabled={!consent || busy || submitting || !state || (!price && !demoCheckout)}>
              {submitting ? t("opening") : b("pay", values)}
            </button>
            {!busy && !price && !demoCheckout && <p className={styles.notice}>{t("cardUnavailable")}</p>}
            {demoCheckout && <p className={styles.notice}>{t("demo")}</p>}
          </form>
          <p className={styles.bank}>
            {b.rich("bank", {
              link: (chunks) => <button type="submit" form="begin-form" name="method" value="transfer" className={styles.linkButton}>{chunks}</button>,
            })}
          </p>
          {transferPending && <div className={styles.status} role="status">
            <p>{t("pendingTransfer")}</p>
            <div className={styles.statusActions}>
              {whatsapp && <a className={styles.textButton} href={whatsapp} target="_blank" rel="noopener noreferrer">{t("whatsappCta")}</a>}
              <button type="button" className={styles.textButton} onClick={() => setAttempt((value) => value + 1)}>{t("checkStatus")}</button>
            </div>
          </div>}
        </>}
      </section>

      <aside className={styles.order} aria-labelledby="begin-order">
        <p id="begin-order" className={styles.orderEyebrow}>{b("orderEyebrow")}</p>
        <div className={styles.orderRow}>
          <span className={styles.orderName}><bdi>{b("product")}</bdi></span>
          <span dir={locale === "ar" ? "ltr" : undefined} className={styles.orderPrice}>{values.bigPrice}</span>
        </div>
        <ul className={styles.orderList}>
          {(b.raw("orderItems") as string[]).map((item) => <li key={item}>{item}</li>)}
        </ul>
        <p className={styles.orderQuote}>{b("orderQuote")}</p>
      </aside>
    </div>
  </BeginFrame>;
}
