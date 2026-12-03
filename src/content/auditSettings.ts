/**
 * SakanBody Audit settings
 * ========================
 * Change these values to update the sales page, the "Before we begin" page
 * and the top bar, in English and Arabic. You don't need to edit any page.
 *
 * ┌───────────────────────────────────────────────────────────────────────┐
 * │ REMINDER for 1 January 2027: the founding price ends.                 │
 * │ Change BOTH of these on the same day:                                 │
 * │   1. Stripe: create the €44 one-off price on the SakanBody Audit      │
 * │      product, copy its ID (price_…), and put it in STRIPE_PRICE_ID on │
 * │      Vercel (Settings → Environment Variables), then redeploy.        │
 * │   2. This file: set `price` to 44 and `foundingPrice` to false.       │
 * │ The text on the pages only shows these numbers. Stripe decides what   │
 * │ the client actually pays, so the two must always match.               │
 * └───────────────────────────────────────────────────────────────────────┘
 */

type InBothLanguages = { en: string; ar: string };

type AuditSettings = {
  price: number;
  foundingPrice: boolean;
  regularPrice: number;
  foundingPriceEnds: InBothLanguages;
  regularPriceFrom: InBothLanguages;
  privateSessionPrice: number;
  conversationsOpen: number;
  month: InBothLanguages;
};

export const auditSettings: AuditSettings = {
  /** What the client pays now, in euros. Must be the same as the price in Stripe. */
  price: 22,

  /**
   * true while the founding price runs. When you set it to false, the lines that
   * talk about the founding price and its end date are hidden.
   */
  foundingPrice: true,

  /** The full price after the founding price ends, in euros. */
  regularPrice: 44,
  /** Last day of the founding price, as written on the pages. */
  foundingPriceEnds: { en: "31 December 2026", ar: "31 ديسمبر 2026" },
  /** First day of the full price, as written on the pages. */
  regularPriceFrom: { en: "1 January 2027", ar: "1 يناير 2027" },

  /** Price of one private session with Imane, in euros (shown as the value of the free call). */
  privateSessionPrice: 150,

  /**
   * How many of this month's 10 conversations are still open (0 to 10).
   * At 0 the pages say the month is full and the conversation will be next month.
   */
  conversationsOpen: 10,
  /** The month these conversations are for. */
  month: { en: "December", ar: "ديسمبر" },
};

/** There are always 10 conversations a month; the pages say so in their text. */
export const CONVERSATIONS_PER_MONTH = 10;

type Locale = "en" | "ar";
const pick = (locale: string): Locale => (locale === "ar" ? "ar" : "en");

/** A euro amount as the design writes it: "€22" in English, "‎22 €" in Arabic (the mark keeps it from flipping). */
export const formatEuro = (amount: number, locale: string) =>
  pick(locale) === "ar" ? `‎${amount} €` : `€${amount}`;

/** The settings for one language: `text` fills the placeholders in the page texts, the rest switch parts on and off. */
export function auditValues(locale: string) {
  const lang = pick(locale);
  const openCount = Math.min(CONVERSATIONS_PER_MONTH, Math.max(0, Math.round(auditSettings.conversationsOpen)));
  return {
    text: {
      price: formatEuro(auditSettings.price, lang),
      /** The large price on its own, inside a left-to-right box (no direction mark needed). */
      bigPrice: lang === "ar" ? `${auditSettings.price} €` : `€${auditSettings.price}`,
      regular: formatEuro(auditSettings.regularPrice, lang),
      session: formatEuro(auditSettings.privateSessionPrice, lang),
      foundingEnds: auditSettings.foundingPriceEnds[lang],
      regularFrom: auditSettings.regularPriceFrom[lang],
      month: auditSettings.month[lang],
      // Text, so Arabic keeps the design's 0–9 digits instead of locale number formatting.
      open: String(openCount),
    },
    openCount,
    full: openCount === 0,
    founding: auditSettings.foundingPrice,
  };
}
