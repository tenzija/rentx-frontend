export const LOCALE_COOKIE_NAME = "rx_locale";
export const LOCALE_STORAGE_KEY = "rx_locale";

export type Locale = "en" | "sr";

export function normalizeLocale(value: string | null | undefined): Locale {
  return value === "sr" ? "sr" : "en";
}

export function localeToHtmlLang(locale: Locale): string {
  return locale === "sr" ? "sr-Latn" : "en";
}
