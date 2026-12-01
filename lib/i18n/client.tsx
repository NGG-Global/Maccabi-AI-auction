'use client'

import { createContext, useContext, useEffect } from 'react'
import { DEFAULT_LOCALE, STAFF_LOCALE_COOKIE, dirOf, type Dict, type Locale } from './locale'

const LocaleContext = createContext<Locale>(DEFAULT_LOCALE)

/**
 * Supplies the language to a client tree. It also mirrors it on <html>
 * (lang and dir): the root layout is rendered once in Hebrew, and screen
 * readers, fonts and the page scrollbar follow the document element.
 * Every page container still sets its own `dir`, so the first paint is
 * already laid out the right way.
 */
export function I18nProvider({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  useEffect(() => {
    const el = document.documentElement
    el.lang = locale
    el.dir = dirOf(locale)
  }, [locale])
  return <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>
}

export function useLocale(): Locale {
  return useContext(LocaleContext)
}

export function useDir(): 'rtl' | 'ltr' {
  return dirOf(useLocale())
}

/** The current language's half of a dictionary namespace: `const t = useT(playDict)`. */
export function useT<T>(ns: Dict<T>): T {
  return ns[useContext(LocaleContext)]
}

/** Saves the staff screens' language for a year; the caller refreshes the route. */
export function saveStaffLocale(locale: Locale): void {
  document.cookie = `${STAFF_LOCALE_COOKIE}=${locale}; path=/; max-age=31536000; samesite=lax`
}
