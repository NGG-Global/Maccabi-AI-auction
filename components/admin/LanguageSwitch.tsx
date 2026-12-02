'use client'

import { useRouter } from 'next/navigation'
import { LOCALES, type Locale } from '@/lib/i18n/locale'
import { saveStaffLocale, useLocale, useT } from '@/lib/i18n/client'
import { commonDict } from '@/lib/i18n/dict/common'
import { staffDict } from '@/lib/i18n/dict/staff'

/**
 * The staff screens' language (Hebrew / English). It writes the cookie and
 * refreshes the route, so the server layout reads the new language.
 * Each option is written in its own language.
 */
export default function LanguageSwitch({ className = '' }: { className?: string }) {
  const router = useRouter()
  const locale = useLocale()
  const t = useT(staffDict)

  function choose(next: Locale) {
    if (next === locale) return
    saveStaffLocale(next)
    router.refresh()
  }

  return (
    <div
      role="radiogroup"
      aria-label={t.languageSwitch.label}
      className={`flex gap-[3px] rounded-[10px] border-2 border-ink bg-card p-[2px] ${className}`}
    >
      {LOCALES.map(l => (
        <button
          key={l}
          type="button"
          role="radio"
          aria-checked={locale === l}
          lang={l}
          onClick={() => choose(l)}
          className={`h-[30px] whitespace-nowrap rounded-[7px] px-[10px] text-[13px] font-semibold transition-colors ${
            locale === l ? 'bg-ink text-white' : 'text-ink-2 hover:text-ink'
          }`}
        >
          {commonDict[l].languages[l]}
        </button>
      ))}
    </div>
  )
}
