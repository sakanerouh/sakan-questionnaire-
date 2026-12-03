/** The TidyCal booking link for this language (TIDYCAL_URL_EN / TIDYCAL_URL_AR), if configured. Server only. */
export const tidyCalUrl = (locale: string): string | undefined =>
  (locale === "ar" ? process.env.TIDYCAL_URL_AR : process.env.TIDYCAL_URL_EN)?.trim() || undefined;
