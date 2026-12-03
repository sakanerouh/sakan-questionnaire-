"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Check } from "lucide-react";
import { Link, useRouter } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { useQuestionnaireStore } from "@/lib/questionnaireStore";
import { applyAuditState, auditRequest, initializeAuditClient } from "@/lib/audit/client";
import { formatAuditPrice, type AuditAccessState, type AuditPrice } from "@/lib/audit/types";
import { nextStepsWhatsAppUrl } from "@/content/nextSteps";
import { accentLastWord, DotList, SakanTop, withBdi } from "@/components/sakan/Brand";
import styles from "./AuditCheckout.module.css";

const resumeRequests = new Map<string, Promise<AuditAccessState>>();

function CheckoutFrame({ children }: { children: React.ReactNode }) {
  const t = useTranslations("auditCheckout");
  const locale = useLocale();
  return <main className="sb-page">
    <SakanTop linkHome><LanguageSwitcher theme="sakan" className="shrink-0" /></SakanTop>
    <div className={`sb-wrap ${styles.content}`}>
      <ol className={styles.steps} aria-label={t("steps")}>
        <li className={styles.done}><span className={styles.circle}><Check size={16} aria-hidden="true" /></span><span>{t("introStep")}</span></li>
        <li className={styles.active} aria-current="step"><span className={styles.circle}>{locale === "ar" ? "٢" : "2"}</span><span>{t("checkoutStep")}</span></li>
        <li><span className={styles.circle}>{locale === "ar" ? "٣" : "3"}</span><span>{t("questionnaireStep")}</span></li>
      </ol>
      {children}
    </div>
  </main>;
}

export function AuditCheckout({ step, price, checkoutId, cancelled = false, demo = false }: {
  step: "intro" | "payment" | "resume"; price: AuditPrice; checkoutId?: string; cancelled?: boolean; demo?: boolean;
}) {
  const t = useTranslations("auditCheckout");
  const locale = useLocale() as AppLocale;
  const router = useRouter();
  const email = useQuestionnaireStore((s) => s.email);
  const setEmail = useQuestionnaireStore((s) => s.setEmail);
  const [state, setState] = useState<AuditAccessState | null>(null);
  const [busy, setBusy] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [whatsapp, setWhatsapp] = useState("");
  const displayPrice = formatAuditPrice(price, locale);
  const demoCheckout = demo && !price;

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
    if (!state) return;
    const method = ((event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null)?.value ?? "card";
    const popup = method === "transfer" ? window.open("about:blank", "_blank") : null;
    if (popup) popup.opener = null;
    setSubmitting(true); setError("");
    try {
      const data = await auditRequest<{ url?: string; granted?: boolean }>(method === "transfer" ? "/api/checkout/transfer" : "/api/checkout", {
        sessionId: state.sessionId, email, locale,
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

  const status = <>
    {error && <div className={`${styles.status} ${styles.error}`} role="alert"><p>{error}</p>
      <button type="button" className={styles.textButton} onClick={() => { if (step === "resume") resumeRequests.clear(); setBusy(true); setAttempt((value) => value + 1); }}>{t("retry")}</button>
      <a className={styles.textButton} style={{ marginInlineStart: 20 }} href={nextStepsWhatsAppUrl(locale === "ar" ? "مرحبًا، أحتاج إلى المساعدة للوصول إلى تدقيقي." : "Hello, I need help accessing my audit.")} target="_blank" rel="noopener noreferrer">{t("contact")}</a>
    </div>}
    {busy && <p className={styles.note} role="status">{t("checking")}</p>}
  </>;

  if (step === "resume") return <CheckoutFrame><h1 className="sb-h1">{t("restoring")}</h1>{status}</CheckoutFrame>;

  if (step === "intro") return <CheckoutFrame>
    <section className={styles.stack}>
      <p className="sb-eyebrow">{withBdi(t("product"))}</p>
      <h1 className="sb-h1">{accentLastWord(t("title"))}</h1>
      <p className="sb-lead">{t("description")}</p>
      <span className="sb-chip self-start">{t("duration")}</span>
      <div className="sb-card flex flex-col gap-4 p-6"><h2 className={styles.label}>{t("benefitsTitle")}</h2><DotList items={t.raw("benefits") as string[]} /></div>
      <p className={styles.price}>{displayPrice ? `${displayPrice} · ${t("oneTime")}` : t(demoCheckout ? "demo" : "priceUnavailable")}</p>
      <Link href="/questionnaire/payment" className="sb-btn w-full">{t("continue")}</Link>
      <p className={`sb-lead ${styles.note}`}>{t("afterPayment")}<br />{t("finishForReport")}</p>
      {status}
    </section>
  </CheckoutFrame>;

  return <CheckoutFrame>
    <section className={styles.stack}>
    <h1 className="sb-h1">{accentLastWord(t("choose"))}</h1>
    <div className={styles.summary}><bdi>SakanBody Audit</bdi><span>{displayPrice ?? t(demoCheckout ? "demo" : "priceUnavailable")}</span></div>
    {status}
    {!busy && state?.granted ? <div className={styles.status} role="status"><p>{t("confirmed")}</p><Link href="/questionnaire/start" className="sb-btn">{t("start")}</Link></div> : <>
      {cancelled && <p className={`sb-lead ${styles.note}`}>{t("cancelled")}</p>}
      {checkoutId && !error && !busy && <p className={styles.status} role="status">{t("pendingCard")}</p>}
      <form onSubmit={pay} className={styles.stack}>
        <label className="sb-field">{t("emailLabel")}<input name="email" type="email" required autoComplete="email" dir="ltr" placeholder="you@example.com" className={`sb-input ${styles.email}`} value={email} onChange={(event) => setEmail(event.target.value)} /><small className={styles.help}>{t("emailHelp")}</small></label>
        <section className={`sb-card sb-card--line ${styles.method}`}><h2>{t("cardTitle")}</h2><p className="sb-lead">{t("cardBody")}</p>
          <button type="submit" name="method" value="card" className="sb-btn w-full" disabled={busy || submitting || !state || (!price && !demoCheckout)}>{submitting ? t("opening") : t(demoCheckout ? "demo" : "cardCta")}</button>
          {!price && !demoCheckout && <p className={`sb-lead ${styles.note}`}>{t("cardUnavailable")}</p>}
        </section>
        <section className={`sb-card sb-card--line ${styles.method}`}><h2>{t("bankTitle")}</h2><span className="sb-chip self-start">{t("moroccoOnly")}</span><p className="sb-lead">{t("bankBody")}<br />{t("bankConfirm")}</p><p className="sb-lead">{t("bankAmount")}</p>
          <p><bdi dir="ltr">+212 764 131 039</bdi></p>
          <button type="submit" name="method" value="transfer" className="sb-btn sb-btn--ghost w-full" disabled={busy || submitting || !state}>{submitting ? t("opening") : t("whatsappCta")}</button>
        </section>
      </form>
      {(state?.transferPending || whatsapp) && <div className={styles.status} role="status"><p>{t("pendingTransfer")}</p>{whatsapp && <a className={styles.textButton} href={whatsapp} target="_blank" rel="noopener noreferrer">{t("whatsappCta")}</a>}
        <button type="button" className={styles.textButton} style={{ marginInlineStart: 20 }} onClick={() => setAttempt((value) => value + 1)}>{t("checkStatus")}</button>
      </div>}
    </>}
    <p className={`sb-lead ${styles.note}`}>{t("reportAfter")}</p>
    <p className={styles.footer}><Link href="/questionnaire/checkout" className="sb-btn sb-btn--text">{t("back")}</Link></p>
    </section>
  </CheckoutFrame>;
}
