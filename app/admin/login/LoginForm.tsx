'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import CoinIcon from '@/components/game/CoinIcon'
import LanguageSwitch from '@/components/admin/LanguageSwitch'
import { ErrorText, FIELD, btnClass } from '@/components/game/ui'
import { useDir, useLocale, useT } from '@/lib/i18n/client'
import { localeHeaders } from '@/lib/i18n/locale'
import { staffDict } from '@/lib/i18n/dict/staff'

export default function LoginForm({ next }: { next: string }) {
  const router = useRouter()
  const locale = useLocale()
  const dir = useDir()
  const t = useT(staffDict)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...localeHeaders(locale) },
        body: JSON.stringify({ email, password }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) { setError(data.error ?? t.login.failed); return }
      router.push(next)
      router.refresh()
    } catch { setError(t.networkError) }
    finally { setLoading(false) }
  }

  return (
    <main className="bg-dots relative flex min-h-screen items-center justify-center px-4" dir={dir} lang={locale}>
      <LanguageSwitch className="absolute end-4 top-4" />
      <div className="gm-rise w-full max-w-sm rounded-[24px] border-[3px] border-ink bg-card p-8 shadow-piece-md">
        <div className="mb-8 flex flex-col items-center gap-3 text-center">
          <CoinIcon size={44} />
          <h1 className="m-0 text-[32px] font-bold leading-none text-ink">{t.appName}</h1>
          <p className="m-0 text-[15px] text-ink-3">{t.login.subtitle}</p>
        </div>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1.5 text-[14px] font-semibold text-ink-2">
            {t.login.email}
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="name@nggconsult.com"
              autoComplete="username"
              dir="ltr"
              required
              disabled={loading}
              className={FIELD}
            />
          </label>
          <label className="flex flex-col gap-1.5 text-[14px] font-semibold text-ink-2">
            {t.login.password}
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              autoComplete="current-password"
              required
              disabled={loading}
              className={FIELD}
            />
          </label>
          {error && <ErrorText>{error}</ErrorText>}
          <button type="submit" disabled={loading || !email || !password} className={btnClass('primary', 'md', 'mt-2 h-12 w-full text-[17px]')}>
            {loading ? t.login.submitting : t.login.submit}
          </button>
        </form>
      </div>
    </main>
  )
}
