/**
 * The UI language. A room runs in one language (rooms.locale, migration
 * 014): its phones, join page and projected screen follow it. The staff
 * screens have their own choice, kept in a cookie. Hebrew is right to
 * left, English left to right.
 *
 * Shared by server and client code: no React, no Next imports here.
 */

export const LOCALES = ['he', 'en'] as const
export type Locale = (typeof LOCALES)[number]
export const DEFAULT_LOCALE: Locale = 'he'

/** Anything that is not 'en' is Hebrew, so old rows and bad input fall back safely. */
export function resolveLocale(value: unknown): Locale {
  return value === 'en' ? 'en' : 'he'
}

export function dirOf(locale: Locale): 'rtl' | 'ltr' {
  return locale === 'en' ? 'ltr' : 'rtl'
}

/** A dictionary namespace: the same shape in both languages (TypeScript checks it). */
export interface Dict<T> {
  he: T
  en: T
}

/** The staff screens' language (rooms list, room form, login). */
export const STAFF_LOCALE_COOKIE = 'ngg_staff_locale'

/**
 * Pages send their language with every API call, so error messages come
 * back in it: a phone in an English room, or a projected screen, may run
 * in a different language from the staff cookie.
 */
export const LOCALE_HEADER = 'x-ui-locale'

export function localeHeaders(locale: Locale): Record<string, string> {
  return { [LOCALE_HEADER]: locale }
}
