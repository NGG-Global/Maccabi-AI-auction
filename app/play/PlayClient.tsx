'use client'

import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/browser'
import { ROOM_PUBLIC_COLUMNS, type PublicRoom } from '@/lib/types'
import { lastLocale, lastRoomSlug, loadParticipant, saveLastLocale, type StoredParticipant } from '@/lib/participant-session'
import { I18nProvider } from '@/lib/i18n/client'
import { resolveLocale, type Locale } from '@/lib/i18n/locale'
import { playDict, type PlayErrorKey } from '@/lib/i18n/dict/play'
import AuctionPlay from './AuctionPlay'
import AllocationPlay from './AllocationPlay'
import { PlaySkeleton, PlayError } from './PlayShell'

interface Session {
  room: PublicRoom
  participant: StoredParticipant
}

/**
 * Resolves the room (?room=<slug>, or the last room this phone joined) and
 * this phone's participant in it, then shows the screen for the game mode.
 */
export default function PlayClient() {
  const supabase = useMemo(() => createClient(), [])
  const searchParams = useSearchParams()
  const slug = searchParams.get('room') ?? lastRoomSlug()
  const [session, setSession] = useState<Session | null>(null)
  // A key, not text: it is rendered in the room's language under the provider.
  const [error, setError] = useState<PlayErrorKey | null>(slug ? null : 'noSession')
  // Set as soon as the room loads, so its errors are in its language too.
  const [roomLocale, setRoomLocale] = useState<Locale | null>(null)

  useEffect(() => {
    if (!slug) return
    let cancelled = false
    ;(async () => {
      const { data: room, error: rErr } = await supabase
        .from('rooms').select(ROOM_PUBLIC_COLUMNS).eq('slug', slug).maybeSingle<PublicRoom>()
      if (cancelled) return
      if (rErr) { setError('loadFailed'); return }
      if (!room) { setError('roomNotFound'); return }

      const locale = resolveLocale(room.locale)
      saveLastLocale(locale)
      setRoomLocale(locale)

      const participant = loadParticipant(room.id)
      if (!participant) { setError('noParticipant'); return }

      // The game screen loads (and validates) the participant itself; no extra round trip here.
      setSession({ room, participant })
    })()
    return () => { cancelled = true }
  }, [supabase, slug])

  // Before the room loads, the language of the room this phone used last.
  const [fallbackLocale] = useState(lastLocale)
  const locale = roomLocale ?? fallbackLocale

  return (
    <I18nProvider locale={locale}>
      {error ? (
        <PlayError message={playDict[locale].errors[error]} />
      ) : !session ? (
        <PlaySkeleton />
      ) : session.room.game_mode === 'allocation' ? (
        <AllocationPlay room={session.room} participantId={session.participant.participantId} sessionToken={session.participant.sessionToken} />
      ) : (
        <AuctionPlay room={session.room} participantId={session.participant.participantId} sessionToken={session.participant.sessionToken} />
      )}
    </I18nProvider>
  )
}
