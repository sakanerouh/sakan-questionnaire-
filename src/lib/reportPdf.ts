import "server-only";

/**
 * HTML -> PDF with Chromium. Replaces pdfkit for v2 reports
 * (fixes Arabic shaping, mixed Arabic/English order, blank pages).
 *
 * Vercel: full Playwright browsers don't fit in a function, so use
 * @sparticuz/chromium (serverless Chromium) + playwright-core.
 *   npm i playwright-core @sparticuz/chromium
 * Locally (no VERCEL env), it uses your installed Playwright Chromium.
 *
 * In the PDF route add:
 *   export const runtime = "nodejs";
 *   export const maxDuration = 60;
 * and give the function enough memory (vercel.json "functions": { "src/app/api/report/[id]/pdf/route.ts": { "memory": 1769 } }).
 * Keep @sparticuz/chromium's major version in step with the Chromium that playwright-core expects
 * (check the compatibility table in the @sparticuz/chromium README).
 */

import { chromium as pw } from "playwright-core";

async function launch() {
  if (process.env.VERCEL) {
    const chromium = (await import("@sparticuz/chromium")).default;
    return pw.launch({
      args: chromium.args,
      executablePath: await chromium.executablePath(),
      headless: true,
    });
  }
  // local dev: uses the browser installed by `npx playwright install chromium`
  const { chromium: local } = await import("playwright");
  return local.launch({ headless: true });
}

export async function htmlToPdf(html: string): Promise<Buffer> {
  const browser = await launch();
  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready);
    const pdf = await page.pdf({
      format: "A4",
      printBackground: true,
      preferCSSPageSize: true, // uses @page { size: A4; margin: 16mm 0 } from the template
    });
    return Buffer.from(pdf);
  } finally {
    await browser.close();
  }
}
