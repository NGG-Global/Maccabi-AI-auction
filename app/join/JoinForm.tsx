'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { loadParticipant, saveLastLocale, saveParticipant } from '@/lib/participant-session'
import { CTA, ErrorText, FIELD, btnClass } from '@/components/game/ui'
import { useLocale } from '@/lib/i18n/client'
import { localeHeaders } from '@/lib/i18n/locale'
import { commonDict } from '@/lib/i18n/dict/common'
import { playDict } from '@/lib/i18n/dict/play'

interface Props { roomId: string; roomSlug: string }

export default function JoinForm({ roomId, roomSlug }: Props) {
  const router = useRouter()
  const locale = useLocale()
  const t = playDict[locale].join
  const common = commonDict[locale]
  const [name, setName] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // A phone that already joined this room can go straight back to the game
  // (client-only component, so localStorage is available at first render).
  const [alreadyJoined] = useState(() => loadParticipant(roomId) !== null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) return
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/participant/register', {
        method: 'POST', headers: { 'Content-Type': 'application/json', ...localeHeaders(locale) },
        body: JSON.stringify({ roomId, displayName: trimmed }),
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error ?? t.registerFailed); return }
      saveParticipant(roomId, roomSlug, { participantId: data.participantId, sessionToken: data.sessionToken })
      // The play screen's first paint (before its room loads) follows this room's language.
      saveLastLocale(locale)
      router.push(`/play?room=${encodeURIComponent(roomSlug)}`)
    } catch { setError(common.networkError) }
    finally { setLoading(false) }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      {alreadyJoined && (
        <button
          type="button"
          onClick={() => router.push(`/play?room=${encodeURIComponent(roomSlug)}`)}
          className={btnClass('secondary', 'md', 'h-auto min-h-14 w-full !whitespace-normal py-2 text-[17px] leading-snug [text-wrap:balance]')}
        >
          {t.alreadyJoined}
        </button>
      )}
      <label className="flex flex-col gap-2 text-[14px] font-semibold text-ink-2">
        {t.nameLabel}
        <input
          type="text"
          value={name}
          onChange={e => setName(e.target.value)}
          placeholder={t.namePlaceholder}
          maxLength={40}
          required
          disabled={loading}
          autoComplete="name"
          className={`${FIELD} h-14 text-center text-[20px] font-semibold shadow-piece-sm`}
        />
      </label>
      {error && <ErrorText>{error}</ErrorText>}
      <button type="submit" disabled={loading || !name.trim()} className={CTA}>
        {loading ? t.joining : alreadyJoined ? t.joinAnotherName : t.joinCta}
      </button>
    </form>
  )
}
