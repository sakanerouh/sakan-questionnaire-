import Image from "next/image";
import { getLocale, getTranslations } from "next-intl/server";
import { AuditIntroVideo } from "@/components/AuditIntroVideo";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { SakanLogo } from "@/components/sakan/Brand";
import { richTags } from "@/components/sakan/rich";
import { Link } from "@/i18n/navigation";
import { auditValues, CONVERSATIONS_PER_MONTH } from "@/content/auditSettings";
import { bankTransferMessage, nextStepsWhatsAppUrl } from "@/content/nextSteps";
import styles from "./SalesPage.module.css";

// The SakanBody Audit sales page (design/sakanbody-audit-ui-handoff/reference/html/audit-en.html and audit-ar.html).
// Prices, dates and the open conversations come from src/content/auditSettings.ts.

type Item = { title?: string; name?: string; body: string };
type Testimonial = { quote: string; by: string };

export async function SalesPage() {
  const locale = await getLocale();
  const ar = locale === "ar";
  const t = await getTranslations("salesPage");
  const { text: v, openCount, full, founding } = auditValues(locale);
  const tags = richTags({ accent: styles.accent, free: styles.free, muted: styles.muted, line: styles.line, bold: styles.bold });
  const values = { ...v, ...tags };
  const spots = (key: string) => (full ? t("full", v) : t(key, v));
  const testimonials = t.raw("testimonials") as Testimonial[];
  const whatsapp = nextStepsWhatsAppUrl(bankTransferMessage(locale));

  return (
    <div className={`sb-page ${styles.page} ${ar ? styles.ar : ""}`}>
      <div className={styles.topBar}>
        {founding && <span>{t.rich("topBar.price", values)}</span>}
        <span className={styles.topBarSpots}>
          <span className={`sb-syn ${styles.topBarDot}`} aria-hidden="true" />
          {spots("topBar.spots")}
        </span>
        {/* On phones the header has no room left, so the language link sits here. */}
        <LanguageSwitcher variant="toggle" className={styles.barLang} />
      </div>

      <header className={styles.header}>
        <div className={styles.brand}>
          <SakanLogo height={54} priority />
          <span className={styles.brandName}>{ar ? "سكن الروح" : "Sakan eRouh"}</span>
        </div>
        <div className={styles.headerEnd}>
          <LanguageSwitcher variant="toggle" className={`sb-lang ${styles.headerLang}`} />
          <a href="#begin" className={styles.pill}>{t("headerCta", v)}</a>
        </div>
      </header>

      <main>
        <section className={styles.hero} aria-labelledby="sales-title">
          <div className={styles.heroCopy}>
            <p className={`${styles.eyebrow} ${styles.eyebrowLine}`}>{t.rich("hero.eyebrow", tags)}</p>
            <p className={styles.kicker}>{t("hero.kicker")}</p>
            <h1 id="sales-title" className={styles.h1}>{t.rich("hero.title", tags)}</h1>
            <p className={styles.heroText}>{t("hero.body")}</p>
            <p className={`${styles.heroText} ${styles.ink}`}>{t.rich("hero.promise", tags)}</p>
            <div className={styles.actions}>
              <a href="#begin" className={styles.btn}>{t("cta", v)}</a>
              <span className={styles.priceNote}>
                <span>
                  {founding && <>{t.rich("hero.founding", values)} · </>}
                  {t.rich("hero.call", values)}
                </span>
                {t.has("hero.callDetail") && <span>{t("hero.callDetail", v)}</span>}
              </span>
            </div>
            <p className={styles.spots}>
              <span className={`sb-syn ${styles.spotsDot}`} aria-hidden="true" />
              {spots("hero.spots")}
            </p>
          </div>
          <div className={styles.heroArt}>
            <div className={styles.heroCircle} aria-hidden="true" />
            <HeroBranches />
            <Image
              src="/images/imane-white-seated.webp"
              alt={t("hero.imageAlt")}
              width={639}
              height={792}
              priority
              sizes="(max-width: 600px) 82vw, 440px"
              className={styles.heroImage}
            />
          </div>
        </section>

        <section className={styles.video} aria-labelledby="sales-video-title">
          <div className={styles.videoHead}>
            <p className={`${styles.eyebrow} ${styles.center}`}>{t("video.eyebrow")}</p>
            <h2 id="sales-video-title" className={styles.h2Small}>{t("video.title")}</h2>
            <p className={styles.muted}>{t("video.intro")}</p>
          </div>
          <div className={styles.videoCard}>
            <div className={styles.thumb}>
              <Image
                src="/images/video-thumbnail-hand-on-heart.jpg"
                alt={t("video.thumbAlt")}
                fill
                sizes="(max-width: 920px) 100vw, 872px"
                className={styles.thumbImage}
              />
              <div className={styles.overlay}>
                <p className={styles.overlayTitle}>{t.rich("video.overlay", tags)}</p>
                <p className={styles.overlayBy}>{t.rich("video.by", tags)}</p>
              </div>
              <AuditIntroVideo
                triggerClassName={styles.play}
                triggerLabel={t("video.play")}
                triggerContent={
                  <svg width="20" height="22" viewBox="0 0 22 24" aria-hidden="true"><path d="M4 2 L20 12 L4 22 Z" fill="#FFFFFF" /></svg>
                }
              />
              <span className={styles.duration}>{t("video.duration")}</span>
            </div>
            <div className={styles.caption}>
              <span className={styles.avatar}>
                <Image src="/images/imane-avatar.jpg" alt="" width={44} height={44} />
              </span>
              <span className={styles.captionText}>
                <span className={styles.captionTitle}>{t("video.caption")}</span>
                <span className={styles.captionMeta}>{t("video.channel")}</span>
              </span>
            </div>
          </div>
        </section>

        <Wave variant="up" />

        <section className={styles.blush} aria-labelledby="sales-missing-title">
          <div className={styles.narrow}>
            <h2 id="sales-missing-title" className={styles.h2}>{t.rich("missing.title", tags)}</h2>
            {(t.raw("missing.paragraphs") as string[]).map((text) => <p key={text} className={styles.p}>{text}</p>)}
            <p className={`${styles.quote} ${styles.quoteMissing}`}>{t("missing.closing")}</p>
          </div>
        </section>

        <section className={styles.section} aria-labelledby="sales-report-title">
          <div className={styles.heading}>
            <p className={styles.eyebrow}>{t("report.eyebrow")}</p>
            <h2 id="sales-report-title" className={styles.h2}>{t("report.title")}</h2>
          </div>
          <div className={styles.cards}>
            {(t.raw("report.cards") as Item[]).map((card, index) => (
              <div key={card.title} className={styles.card}>
                {cardIcons[index]}
                <h3 className={styles.cardTitle}>{card.title}</h3>
                <p className={styles.muted}>{card.body}</p>
              </div>
            ))}
          </div>
          <div className={styles.roles}>
            <p className={styles.eyebrow}>{t("report.rolesEyebrow")}</p>
            <div className={styles.rolesGrid}>
              {(t.raw("report.roles") as Item[]).map((role) => (
                <div key={role.name} className={styles.role}>
                  <span className={styles.roleName}>{role.name}</span>
                  <span className={styles.mutedText}>{role.body}</span>
                </div>
              ))}
            </div>
            <p className={`${styles.quote} ${styles.quoteRoles}`}>{t("report.closing")}</p>
          </div>
        </section>

        <section className={styles.area} aria-labelledby="sales-area-title">
          <div className={styles.areaArt}><Ripples /></div>
          <div className={styles.areaCopy}>
            <p className={styles.eyebrow}>{t("area.eyebrow")}</p>
            <h2 id="sales-area-title" className={styles.h2}>{t("area.title")}</h2>
            <p className={styles.p}>{t("area.intro")}</p>
            <ul className={styles.areaList}>
              {(t.raw("area.items") as Item[]).map((item) => (
                <li key={item.name} className={styles.areaRow}>
                  <span className={styles.areaName}><span className={styles.dot} aria-hidden="true" />{item.name}</span>
                  <span className={styles.mutedText}>{item.body}</span>
                </li>
              ))}
            </ul>
            <p className={styles.muted}>{t("area.shift")}</p>
            <p className={`${styles.quote} ${styles.quoteArea}`}>{t("area.closing")}</p>
          </div>
        </section>

        <section className={styles.about} aria-labelledby="sales-about-title">
          <div className={styles.aboutInner}>
            <div className={styles.aboutArt}>
              <div className={styles.aboutCircle} aria-hidden="true" />
              <AboutBranches />
              <Image
                src="/images/imane-journal.webp"
                alt={t("about.imageAlt")}
                width={745}
                height={1140}
                sizes="(max-width: 600px) 80vw, 400px"
                className={styles.aboutImage}
              />
            </div>
            <div className={styles.aboutCopy}>
              <p className={styles.eyebrow}>{t("about.eyebrow")}</p>
              <h2 id="sales-about-title" className={styles.h2}>{t.rich("about.title", tags)}</h2>
              {(t.raw("about.paragraphs") as string[]).map((text) => <p key={text} className={styles.p}>{text}</p>)}
              <p className={`${styles.quote} ${styles.quoteAbout}`}>{t("about.faith")}</p>
              <p className={styles.credentials}>{t("about.credentials")}</p>
            </div>
          </div>

          <div className={styles.marquee} dir="ltr">
            <div className={styles.track}>
              {[...testimonials, ...testimonials].map((item, index) => {
                const copy = index >= testimonials.length;
                return (
                  <figure key={index} dir={ar ? "rtl" : undefined} aria-hidden={copy || undefined}
                    className={`${styles.testimonial} ${copy ? styles.repeat : ""}`}>
                    <blockquote className={styles.testimonialQuote}>{item.quote}</blockquote>
                    <figcaption className={styles.testimonialBy}>{item.by}</figcaption>
                  </figure>
                );
              })}
            </div>
          </div>
        </section>

        <section id="begin" className={styles.begin} aria-labelledby="sales-begin-title">
          <div className={styles.beginHeading}>
            <p className={styles.eyebrow}>{t("begin.eyebrow")}</p>
            <h2 id="sales-begin-title" className={styles.h2}>{t.rich("begin.title", tags)}</h2>
          </div>
          <div className={styles.beginColumns}>
            <div className={styles.priceCard}>
              <div className={styles.priceRow}>
                <span dir={ar ? "ltr" : undefined} className={styles.bigPrice}>{v.bigPrice}</span>
                <span className={styles.priceMeta}>
                  <span>{t("begin.once")}{founding && <> · {t("begin.foundingUntil", v)}</>}</span>
                  {founding && <span>{t("begin.regularFrom", v)}</span>}
                </span>
              </div>
              <ul className={styles.includes}>
                {[0, 1, 2].map((index) => <li key={index}>{t.rich(`begin.includes.${index}`, values)}</li>)}
              </ul>
              <p className={`${styles.quote} ${styles.quoteWalk}`}>{t("begin.walk")}</p>
            </div>
            <div className={styles.howCard}>
              <h3 className={styles.howTitle}>{t("begin.howTitle")}</h3>
              <ol className={styles.steps}>
                {(t.raw("begin.steps") as string[]).map((step, index) => (
                  <li key={step}><span className={styles.stepNumber} aria-hidden="true">{index + 1}</span>{step}</li>
                ))}
              </ol>
              <div className={styles.spotsBox}>
                <div className={styles.dots} aria-hidden="true">
                  {Array.from({ length: CONVERSATIONS_PER_MONTH }, (_, index) => (
                    <span key={index} className={index < openCount ? styles.dotOpen : styles.dotTaken} />
                  ))}
                </div>
                <p className={styles.spotsText}>{full ? t("full", v) : t.rich("begin.spots", values)}</p>
              </div>
              <Link href="/questionnaire/checkout" className={`${styles.btn} ${styles.btnBlock}`}>{t("cta", v)}</Link>
              <p className={styles.small}>
                {t.rich("begin.bank", { link: (chunks) => <a href={whatsapp} target="_blank" rel="noopener noreferrer">{chunks}</a> })}
              </p>
              <p className={styles.smaller}>{t("begin.limit")}</p>
            </div>
          </div>
        </section>

        <Wave variant="down" />

        <section className={styles.closing}>
          <p className={styles.closingQuote}>{t("closingQuote")}</p>
        </section>
      </main>

      <footer className={styles.footer}>
        <a href="#begin" className={styles.btn}>{t("cta", v)}</a>
        <div className={styles.footerBrand}>
          <Image src="/brand/logo.png" alt={t("footer.logoAlt")} width={130} height={166} className={styles.footerLogo} />
          <p lang="ar" dir="rtl" className={styles.shams}>وحيثما وجدتِ سكينة روحِكِ، أقيمي فذاك موطِنُكِ</p>
          {t.has("footer.translation") && <p className={styles.shamsTranslation}>{t("footer.translation")}</p>}
          <p className={styles.attribution}>{t("footer.attribution")}</p>
        </div>
        <p className={styles.disclaimer}>{t.rich("disclaimer", tags)}</p>
      </footer>
    </div>
  );
}

function HeroBranches() {
  return (
    <svg viewBox="0 0 560 640" aria-hidden="true" className={styles.heroLines} fill="none" stroke="var(--sb-motif)" strokeWidth="1.2" strokeLinecap="round">
      <path d="M280 640 C282 560 276 500 280 430 C284 360 276 300 280 230 C283 170 279 120 280 60 M279 520 C240 505 210 470 170 462 M170 462 C140 455 120 430 96 428 M170 462 C150 480 128 500 104 506 M280 400 C230 390 200 350 150 336 M150 336 C120 328 98 300 70 296 M280 300 C246 280 228 240 196 226 M196 226 C176 216 160 190 138 182 M280 170 C258 150 240 120 222 102 M281 520 C320 505 350 470 390 462 M390 462 C420 455 440 430 464 428 M390 462 C410 480 432 500 456 506 M280 400 C330 390 360 350 410 336 M410 336 C440 328 462 300 490 296 M280 300 C314 280 332 240 364 226 M364 226 C384 216 400 190 422 182 M280 170 C302 150 320 120 338 102" />
      <g fill="var(--sb-dot)" stroke="none">
        <circle className="sb-syn" cx="280" cy="60" r="4.5" />
        <circle cx="96" cy="428" r="3" />
        <circle className="sb-syn" cx="104" cy="506" r="3" style={{ animationDelay: "1.2s" }} />
        <circle cx="70" cy="296" r="3" />
        <circle className="sb-syn" cx="138" cy="182" r="3" style={{ animationDelay: "2s" }} />
        <circle cx="222" cy="102" r="3" />
        <circle className="sb-syn" cx="464" cy="428" r="3" style={{ animationDelay: ".6s" }} />
        <circle cx="456" cy="506" r="3" />
        <circle className="sb-syn" cx="490" cy="296" r="3" style={{ animationDelay: "1.6s" }} />
        <circle cx="422" cy="182" r="3" />
        <circle className="sb-syn" cx="338" cy="102" r="3" style={{ animationDelay: "2.6s" }} />
      </g>
    </svg>
  );
}

function AboutBranches() {
  return (
    <svg viewBox="0 0 400 400" aria-hidden="true" className={styles.aboutLines} fill="none" stroke="var(--sb-motif)" strokeWidth="1.1" strokeLinecap="round">
      <path d="M200 400 C202 330 196 280 200 220 C203 170 198 120 200 70 M200 300 C160 290 140 260 104 252 M200 300 C240 290 260 260 296 252 M200 200 C170 186 156 160 130 150 M200 200 C230 186 244 160 270 150 M200 120 C188 104 178 90 168 76 M200 120 C212 104 222 90 232 76" />
      <g fill="var(--sb-dot)" stroke="none">
        <circle className="sb-syn" cx="200" cy="70" r="3.6" />
        <circle cx="104" cy="252" r="2.6" />
        <circle cx="296" cy="252" r="2.6" />
        <circle className="sb-syn" cx="130" cy="150" r="2.6" style={{ animationDelay: "1.4s" }} />
        <circle cx="270" cy="150" r="2.6" />
        <circle cx="168" cy="76" r="2.4" />
        <circle className="sb-syn" cx="232" cy="76" r="2.4" style={{ animationDelay: ".8s" }} />
      </g>
    </svg>
  );
}

function Ripples() {
  return (
    <svg viewBox="0 0 300 300" aria-hidden="true" className={styles.ripples} fill="none" stroke="var(--sb-accent)" strokeLinecap="round">
      <circle cx="150" cy="150" r="22" strokeWidth="1.3" opacity="0.9" />
      <circle cx="150" cy="150" r="54" strokeWidth="1.1" opacity="0.55" />
      <circle cx="150" cy="150" r="88" strokeWidth="1" opacity="0.32" />
      <circle cx="150" cy="150" r="124" strokeWidth="0.9" opacity="0.18" />
      <circle className="sb-syn" cx="150" cy="150" r="6" fill="var(--sb-accent)" stroke="none" />
      <g fill="var(--sb-dot)" stroke="none">
        <circle cx="204" cy="150" r="3" />
        <circle cx="88" cy="212" r="3" />
        <circle className="sb-syn" cx="236" cy="96" r="3" style={{ animationDelay: "1s" }} />
        <circle cx="46" cy="96" r="2.6" />
        <circle className="sb-syn" cx="150" cy="26" r="2.6" style={{ animationDelay: "2.2s" }} />
      </g>
    </svg>
  );
}

/** Thin botanical wave between sections; "up" before the blush section, "down" before the closing quote. */
function Wave({ variant }: { variant: "up" | "down" }) {
  return (
    <svg viewBox="0 0 1200 40" preserveAspectRatio="xMidYMid slice" aria-hidden="true" className={styles.wave} fill="none" stroke="var(--sb-motif-2)" strokeWidth="1.1" strokeLinecap="round">
      {variant === "up" ? (
        <>
          <path d="M0 20 C150 20 200 8 300 14 S480 30 600 20 S820 8 900 16 S1100 22 1200 20 M600 20 C610 10 622 6 636 4 M600 20 C612 28 626 33 642 35 M300 14 C292 6 282 4 270 3 M900 16 C910 24 920 30 934 33" />
          <g fill="var(--sb-dot)" stroke="none">
            <circle cx="300" cy="14" r="2.6" /><circle className="sb-syn" cx="600" cy="20" r="3.4" /><circle cx="900" cy="16" r="2.6" />
            <circle cx="636" cy="4" r="2" /><circle cx="642" cy="35" r="2" />
          </g>
        </>
      ) : (
        <>
          <path d="M0 20 C150 20 200 30 300 24 S480 10 600 20 S820 32 900 24 S1100 18 1200 20 M600 20 C590 10 578 6 564 4 M600 20 C588 28 574 33 558 35" />
          <g fill="var(--sb-dot)" stroke="none">
            <circle cx="300" cy="24" r="2.6" /><circle className="sb-syn" cx="600" cy="20" r="3.4" /><circle cx="900" cy="24" r="2.6" />
          </g>
        </>
      )}
    </svg>
  );
}

const iconProps = { width: 52, height: 52, viewBox: "0 0 48 48", "aria-hidden": true, fill: "none", stroke: "var(--sb-accent)", strokeWidth: 1.3, strokeLinecap: "round" } as const;
const cardIcons = [
  <svg key="mirror" {...iconProps}>
    <ellipse cx="24" cy="20" rx="11" ry="14" />
    <path d="M24 34 V42 M18 42 H30 M24 29 V12 M24 21 C21 19 19 16 18 14 M24 18 C27 16 29 13 30 11" />
    <circle cx="24" cy="12" r="1.4" fill="var(--sb-accent)" stroke="none" />
  </svg>,
  <svg key="circles" {...iconProps}>
    <circle cx="20" cy="24" r="11" />
    <circle cx="29" cy="24" r="11" strokeDasharray="2 3" />
  </svg>,
  <svg key="loop" {...iconProps}>
    <path d="M6 30 C14 30 16 18 24 18 C32 18 32 30 24 30 C16 30 18 18 26 16 C32 14 36 22 42 22" />
    <circle cx="6" cy="30" r="1.6" fill="var(--sb-accent)" stroke="none" />
    <circle cx="42" cy="22" r="1.6" fill="var(--sb-accent)" stroke="none" />
  </svg>,
];
