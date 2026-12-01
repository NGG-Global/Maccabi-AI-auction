import 'server-only'
import { cookies } from 'next/headers'
import { LOCALE_HEADER, STAFF_LOCALE_COOKIE, resolveLocale, type Locale } from './locale'

/** The staff screens' language, from the cookie the language switch writes. */
export async function getStaffLocale(): Promise<Locale> {
  const jar = await cookies()
  return resolveLocale(jar.get(STAFF_LOCALE_COOKIE)?.value)
}

/**
 * The language of an API response: the x-ui-locale header the page sends
 * (phones and the projected screen send their room's language), else the
 * staff cookie, else Hebrew.
 */
export function requestLocale(req: Request): Locale {
  const header = req.headers.get(LOCALE_HEADER)
  if (header) return resolveLocale(header)
  const cookie = req.headers.get('cookie') ?? ''
  const match = cookie.match(new RegExp(`(?:^|;\\s*)${STAFF_LOCALE_COOKIE}=(he|en)`))
  return resolveLocale(match?.[1])
}
