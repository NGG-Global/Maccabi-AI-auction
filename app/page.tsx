import Link from 'next/link'
import CoinIcon from '@/components/game/CoinIcon'
import { LOCALES, dirOf } from '@/lib/i18n/locale'
import { staffDict } from '@/lib/i18n/dict/staff'

// Participants arrive through the QR code (/join?room=<slug>); staff through /admin.
// No room and maybe no cookie here, so the page speaks both languages.
export default function Home() {
  return (
    <main className="bg-dots relative flex min-h-screen items-center justify-center px-4">
      <div className="gm-rise flex w-full max-w-sm flex-col items-center gap-5 rounded-[24px] border-[3px] border-ink bg-card p-8 text-center shadow-piece-md">
        <CoinIcon size={48} />
        {LOCALES.map((locale, i) => {
          const t = staffDict[locale]
          return (
            <div key={locale} lang={locale} dir={dirOf(locale)} className="flex flex-col items-center gap-3">
              {i === 0
                ? <h1 className="m-0 text-[36px] font-bold leading-none text-ink">{t.appName}</h1>
                : <p className="m-0 text-[24px] font-bold leading-none text-ink-2">{t.appName}</p>}
              <p className="m-0 text-[17px] leading-relaxed text-ink-2">{t.landing.participants}</p>
              <Link href="/admin" className="text-[15px] font-semibold text-ink-2 underline decoration-ink/30 underline-offset-4 hover:text-ink">
                {t.landing.staffLink}
              </Link>
            </div>
          )
        })}
      </div>
    </main>
  )
}
