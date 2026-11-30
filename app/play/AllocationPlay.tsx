'use client'

import { useEffect, useState, useCallback, useRef, useMemo } from 'react'
import { createClient } from '@/lib/supabase/browser'
import { DB_SCHEMA } from '@/lib/supabase/schema'
import type { AuctionRound, Participant, PublicRoom } from '@/lib/types'
import { EMBED } from '@/lib/supabase/embeds'
import {
  checkAllocationDraft,
  draftToPayload,
  parseAllocationInput,
  sortRoundsByTrait,
  isRoundWinner,
  roundWinnerNames,
} from '@/lib/game/allocation'
import { PlaySkeleton, PlayError, PhoneShell } from './PlayShell'
import WalletBar from '@/components/evening/WalletBar'
import Stepper from '@/components/evening/Stepper'
import CoinIcon from '@/components/evening/CoinIcon'
import ParticipantMark from '@/components/evening/ParticipantMark'
import { CTA, btnClass } from '@/components/evening/ui'
import { UNIT_LABEL, defaultBidStep, fmt, lotNo } from '@/components/evening/units'
import { clearAllocationDraft, loadAllocationDraft, saveAllocationDraft } from '@/lib/participant-session'

interface Props {
  room: PublicRoom
  participantId: string
  sessionToken: string
}

type SaveState = 'idle' | 'saving' | 'saved' | 'error'

/**
 * Budget-allocation mode: every trait is open at once and the participant
 * splits their wallet across them. Nothing reaches the server until they
 * press "שליחת ההצעות", so the facilitator's "שלחו" count moves only on a
 * real send; an unsent draft is kept on the phone (localStorage) so a
 * reload does not lose it. They can change and resend until the
 * facilitator closes the allocation. Participants see only their own
 * split; group results appear on the facilitator screen.
 */
export default function AllocationPlay({ room, participantId, sessionToken }: Props) {
  const supabase = useMemo(() => createClient(), [])
  const [participant, setParticipant] = useState<Participant | null>(null)
  const [rounds, setRounds] = useState<AuctionRound[]>([])
  const [saved, setSaved] = useState<Record<string, number>>({})
  const [draft, setDraft] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [saveState, setSaveState] = useState<SaveState>('idle')
  const [saveError, setSaveError] = useState<string | null>(null)
  // After "שליחת ההצעות" the phone shows the sent screen until the next edit.
  const [sentView, setSentView] = useState(false)

  const fetchSeqRef = useRef(0)
  const draftRef = useRef(draft)
  const dirtyRef = useRef(false)
  const balanceRef = useRef(0)
  const openIdsRef = useRef<string[]>([])
  const savingRef = useRef(false)
  const pendingSaveRef = useRef(false)

  const STEP = room.bid_step ?? defaultBidStep('allocation', room.starting_coins)
  const openRounds = useMemo(() => rounds.filter(r => r.status === 'open'), [rounds])
  const phase: 'waiting' | 'open' | 'closed' =
    openRounds.length > 0 ? 'open' : rounds.length > 0 ? 'closed' : 'waiting'
  const balance = participant?.wallet_balance ?? 0

  const dirty = useMemo(
    () => openRounds.some(r => (parseAllocationInput(draft[r.id] ?? '') ?? -1) !== (saved[r.id] ?? 0)),
    [openRounds, draft, saved],
  )
  const check = useMemo(() => {
    const scoped: Record<string, string> = {}
    for (const r of openRounds) scoped[r.id] = draft[r.id] ?? ''
    return checkAllocationDraft(scoped, balance)
  }, [openRounds, draft, balance])

  useEffect(() => { draftRef.current = draft }, [draft])
  useEffect(() => { dirtyRef.current = dirty }, [dirty])
  useEffect(() => { balanceRef.current = balance }, [balance])
  useEffect(() => { openIdsRef.current = openRounds.map(r => r.id) }, [openRounds])

  const fetchState = useCallback(async () => {
    // Responses can arrive out of order under load; only the latest call may write state.
    const seq = ++fetchSeqRef.current

    const [{ data: p, error: pErr }, { data: roundRows, error: rErr }] = await Promise.all([
      supabase.from('participants').select('*').eq('id', participantId).eq('room_id', room.id).maybeSingle<Participant>(),
      supabase
        .from('auction_rounds')
        .select(`*, ${EMBED.roundTrait}, ${EMBED.roundWinners}`)
        .eq('room_id', room.id)
        .in('status', ['open', 'closed']),
    ])
    if (seq !== fetchSeqRef.current) return
    if (pErr || rErr) {
      setLoadError('שגיאה בטעינת הנתונים. רעננו את הדף.')
      setLoading(false)
      return
    }
    if (!p) {
      setLoadError('המשתתף לא נמצא (ייתכן שהסשן אופס). סרקו את קוד ה־QR והירשמו מחדש.')
      setLoading(false)
      return
    }

    const list = sortRoundsByTrait((roundRows ?? []) as AuctionRound[])

    let mine: Record<string, number> = {}
    if (list.length > 0) {
      const { data: bids } = await supabase
        .from('bids')
        .select('round_id, amount')
        .eq('participant_id', participantId)
        .in('round_id', list.map(r => r.id))
      if (seq !== fetchSeqRef.current) return
      mine = Object.fromEntries((bids ?? []).map(b => [b.round_id as string, b.amount as number]))
    }

    setParticipant(p)
    setRounds(list)
    setSaved(mine)
    setLoadError(null)
    setLoading(false)

    // Never overwrite edits the participant has not sent yet.
    if (!dirtyRef.current) {
      const next: Record<string, string> = {}
      for (const r of list) if (r.status === 'open') next[r.id] = mine[r.id] ? String(mine[r.id]) : ''
      // An unsent draft kept on the phone (a reload, a locked screen) wins
      // over the last sent split, as long as it is for the rounds open now.
      const kept = loadAllocationDraft(room.id, participantId)
      const openIds = Object.keys(next)
      if (kept && openIds.length > 0 && openIds.every(id => id in kept) && Object.keys(kept).length === openIds.length) {
        setDraft(kept)
      } else {
        if (kept) clearAllocationDraft(room.id, participantId)
        setDraft(next)
      }
    }
  }, [supabase, participantId, room.id])

  useEffect(() => {
    // Deferred a tick so the first load never sets state inside the effect itself.
    const first = setTimeout(() => fetchState(), 0)

    // Throttle: at most one refresh per 300 ms, and a burst cannot postpone it.
    let refreshTimer: ReturnType<typeof setTimeout> | null = null
    const scheduleRefresh = () => {
      if (refreshTimer) return
      refreshTimer = setTimeout(() => {
        refreshTimer = null
        fetchState()
      }, 300)
    }

    // Only this participant's own rows and the room's rounds — the phone
    // never needs anyone else's allocation.
    const channel = supabase.channel(`play-allocation-${participantId}`)
      .on('postgres_changes', { event: '*', schema: DB_SCHEMA, table: 'auction_rounds', filter: `room_id=eq.${room.id}` }, scheduleRefresh)
      .on('postgres_changes', { event: '*', schema: DB_SCHEMA, table: 'participants', filter: `id=eq.${participantId}` }, scheduleRefresh)
      .on('postgres_changes', { event: '*', schema: DB_SCHEMA, table: 'bids', filter: `participant_id=eq.${participantId}` }, scheduleRefresh)
      .subscribe()
    return () => {
      clearTimeout(first)
      if (refreshTimer) clearTimeout(refreshTimer)
      supabase.removeChannel(channel)
    }
  }, [supabase, participantId, room.id, fetchState])

  const save = useCallback(async (): Promise<boolean> => {
    // A save requested while one is in flight runs right after it, with the
    // draft as it is then.
    if (savingRef.current) { pendingSaveRef.current = true; return false }
    savingRef.current = true
    let ok = false
    try {
      do {
        pendingSaveRef.current = false

        // Every open trait is sent (empty = 0): a save replaces the whole split.
        const current: Record<string, string> = {}
        for (const id of openIdsRef.current) current[id] = draftRef.current[id] ?? ''
        if (openIdsRef.current.length === 0 || !checkAllocationDraft(current, balanceRef.current).valid) return false

        setSaveState('saving')
        setSaveError(null)
        const payload = draftToPayload(current)
        try {
          const res = await fetch('/api/allocation/submit', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ sessionToken, roomId: room.id, allocations: payload }),
          })
          const data = await res.json().catch(() => ({}))
          if (!res.ok) {
            setSaveState('error')
            setSaveError(data.error ?? 'שגיאה בשליחה')
            if (data.code === 'allocation_not_open') fetchState()
            return false
          }
          setSaved(Object.fromEntries(Object.entries(payload).filter(([, v]) => v > 0)))
          setSaveState('saved')
          clearAllocationDraft(room.id, participantId)
          ok = true
        } catch {
          setSaveState('error')
          setSaveError('שגיאת רשת. נסו שוב.')
          return false
        }
      } while (pendingSaveRef.current)
    } finally {
      savingRef.current = false
    }
    return ok
  }, [fetchState, sessionToken, room.id, participantId])

  // Keep the unsent draft on the phone; once it matches what was sent (or
  // the allocation closed) there is nothing left to keep. Not before the
  // first load, which is what reads a kept draft back.
  useEffect(() => {
    if (loading) return
    if (phase === 'open' && dirty) saveAllocationDraft(room.id, participantId, draft)
    else clearAllocationDraft(room.id, participantId)
  }, [loading, phase, dirty, draft, room.id, participantId])

  function setAmount(roundId: string, value: string) {
    setDraft(prev => ({ ...prev, [roundId]: value }))
    setSentView(false)
    if (saveState === 'error') setSaveState('idle')
  }

  function step(roundId: string, delta: number) {
    const current = parseAllocationInput(draft[roundId] ?? '') ?? 0
    const capped = delta > 0 ? Math.min(delta, Math.max(0, check.remaining)) : delta
    const next = Math.max(0, current + capped)
    setAmount(roundId, next > 0 ? String(next) : '')
  }

  async function send() {
    const ok = await save()
    if (ok) {
      setSentView(true)
      if (navigator.vibrate) navigator.vibrate(20)
    }
  }

  if (loading) return <PlaySkeleton />
  if (loadError || !participant) return <PlayError message={loadError ?? 'שגיאה לא צפויה'} />

  const totalSaved = Object.values(saved).reduce((s, v) => s + v, 0)
  const usedCount = Object.values(saved).filter(v => v > 0).length
  const wonRounds = rounds.filter(r => r.status === 'closed' && isRoundWinner(r, participant.id))
  const lostRounds = rounds.filter(r => r.status === 'closed' && !isRoundWinner(r, participant.id) && (saved[r.id] ?? 0) > 0)
  const remainingLive = phase === 'open' ? Math.max(0, check.remaining) : balance

  const statusLine =
    check.error ? <span className="text-error">{check.error}</span>
    : saveState === 'saving' ? <span className="text-ivory-mute">שולחים…</span>
    : saveState === 'error' ? <span className="text-error">{saveError}</span>
    : dirty && totalSaved > 0 ? <span className="text-ember">השינויים עוד לא נשלחו</span>
    : dirty ? <span className="text-ember">ההצעות עוד לא נשלחו</span>
    : totalSaved > 0 ? <span className="text-ivory-mute">ההצעות נשלחו</span>
    : null

  const footer = phase === 'open' && !sentView ? (
    <>
      <p className="m-0 min-h-[20px] text-center text-[14px]">{statusLine}</p>
      <button
        type="button"
        onClick={send}
        disabled={!check.valid || check.total === 0 || saveState === 'saving'}
        className={CTA}
      >
        {saveState === 'saving' ? 'שולחים…' : check.total === 0 ? `חלקו לפחות ${fmt(STEP)}` : 'שליחת ההצעות'}
      </button>
    </>
  ) : undefined

  return (
    <PhoneShell footer={footer}>
      {phase === 'closed' ? (
        <div className="flex items-center justify-between px-2 pt-2">
          <span className="inline-flex items-center gap-2 text-[17px] font-semibold text-ivory">
            <ParticipantMark name={participant.display_name} size={30} />
            {participant.display_name}
          </span>
          <span className="text-[14px] text-ivory-mute">המכירה נסגרה</span>
        </div>
      ) : (
        <WalletBar
          remaining={remainingLive}
          total={room.starting_coins}
          unitLabel={UNIT_LABEL}
          label="נשארו לך לחלק"
          name={participant.display_name}
        />
      )}

      {/* Waiting */}
      {phase === 'waiting' && (
        <div className="ev-fade flex flex-1 flex-col justify-center py-6 text-center">
          <p className="m-0 font-display text-[36px] font-black leading-tight text-ivory">ממתינים לפתיחת המכירה</p>
        </div>
      )}

      {/* Open: the list of lots with steppers */}
      {phase === 'open' && !sentView && (
        <div className="ev-rise flex flex-col gap-2">
          {openRounds.map((r, i) => {
            const raw = draft[r.id] ?? ''
            const amount = parseAllocationInput(raw) ?? 0
            const has = amount > 0
            const title = r.trait?.title ?? ''
            return (
              <div
                key={r.id}
                className={`flex items-center gap-[10px] rounded-[16px] border px-3 py-[10px] transition-[border-color,background] duration-300 ${
                  has ? 'border-[rgba(255,90,54,.5)] bg-[#2a1a1d]' : 'border-velvet-3 bg-velvet-2'
                }`}
              >
                <span aria-hidden="true" className="num w-[26px] shrink-0 text-[17px] text-ivory-mute">{lotNo(i + 1)}</span>
                <span className="min-w-0 flex-1 text-[19px] font-semibold leading-[1.2] text-ivory">{title}</span>
                <Stepper
                  size="sm"
                  coin={false}
                  value={amount}
                  inputValue={raw ? fmt(amount) : ''}
                  onInput={v => setAmount(r.id, v)}
                  inputLabel={`${UNIT_LABEL} עבור ${title}`}
                  onDown={() => step(r.id, -STEP)}
                  onUp={() => step(r.id, STEP)}
                  downDisabled={!has}
                  upDisabled={check.remaining < STEP}
                  downLabel={`הורדת ${fmt(STEP)} ${UNIT_LABEL} מ${title}`}
                  upLabel={`הוספת ${fmt(STEP)} ${UNIT_LABEL} ל${title}`}
                  className="w-[190px] shrink-0"
                />
              </div>
            )
          })}
        </div>
      )}

      {/* Open: sent */}
      {phase === 'open' && sentView && (
        <div className="ev-fade flex flex-1 flex-col items-center justify-center gap-0 px-6 py-6 text-center">
          <span className="ev-raise relative inline-block" aria-hidden="true">
            <CoinIcon stack size={132} className="drop-shadow-[0_14px_24px_rgba(0,0,0,.5)]" />
            <span className="absolute -bottom-1 -left-1.5 flex h-12 w-12 items-center justify-center rounded-full bg-vermilion text-velvet-0 shadow-[0_0_0_5px_var(--color-velvet-1)]">
              <svg viewBox="0 0 24 24" fill="none" className="h-[26px] w-[26px]"><path d="M6 12.5l4 4 8-9" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </span>
          </span>
          <h4 className="mt-8 mb-2 font-display text-[40px] font-black leading-none text-ivory">ההצעות נשלחו</h4>
          <p className="m-0 text-[20px] leading-[1.45] text-ivory-dim">
            חילקת <span className="num">{fmt(totalSaved)}</span> בין {usedCount} {usedCount === 1 ? 'פריט' : 'פריטים'}.
          </p>
          <p className="mt-[14px] mb-0 text-[15px] text-ivory-mute">התוצאה תופיע כאן כשהמנחה תסגור את המכירה.</p>
          <button type="button" onClick={() => setSentView(false)} className={btnClass('secondary', 'md', 'mt-8 h-14 px-8 text-[17px]')}>
            שינוי ההצעות
          </button>
        </div>
      )}

      {/* Closed: the personal result. What they won first, then what they bid on and did not win. */}
      {phase === 'closed' && (
        <div className="ev-rise flex flex-1 flex-col gap-[14px]">
          <h2 className="m-0 mx-1 font-display text-[40px] font-black leading-[1.05] text-ivory">
            {wonRounds.length > 0
              ? <>זכית ב־<span className="num">{wonRounds.length}</span> {wonRounds.length === 1 ? 'פריט' : 'פריטים'}</>
              : 'המכירה נסגרה'}
          </h2>

          {wonRounds.length > 0 ? (
            <div className="flex flex-col gap-[14px] py-1">
              {wonRounds.map(r => {
                const others = roundWinnerNames(r).filter(n => n !== participant.display_name)
                return (
                  <div key={r.id} className="overflow-hidden rounded-[18px] bg-paper text-ink-paper shadow-[var(--shadow-plate)]">
                    <div className="bg-velvet-2 px-[18px] py-[14px] text-ivory">
                      <b className="font-display text-[26px] font-black leading-tight">{r.trait?.title}</b>
                    </div>
                    <div className="h-[5px] bg-vermilion" />
                    <div className="flex items-center justify-between px-[18px] pb-4 pt-3 text-[17px] text-ink-soft">
                      <span>{others.length > 0 ? `זכייה משותפת עם ${others.join(', ')}` : 'ההקצאה שלך'}</span>
                      <b className="num text-[30px] text-ink-paper">{fmt(saved[r.id] ?? r.winning_bid_amount ?? 0)}</b>
                    </div>
                  </div>
                )
              })}
            </div>
          ) : (
            <p className="m-0 mx-1 text-[19px] leading-[1.45] text-ivory-dim">
              {totalSaved > 0
                ? 'הפעם ההקצאות שלך לא היו הגבוהות ביותר. המטבעות שהקצית ירדו מהיתרה.'
                : 'לא הקצית מטבעות במכירה הזאת, והיתרה נשארה מלאה.'}
            </p>
          )}

          {lostRounds.length > 0 && (
            <section className="rounded-[18px] border border-velvet-3 bg-velvet-2 px-4 py-3" aria-labelledby="lost-title">
              <h3 id="lost-title" className="m-0 mb-2 text-[15px] font-semibold text-ivory-mute">
                הצעת ולא זכית (<span className="num">{lostRounds.length}</span>)
              </h3>
              <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
                {lostRounds.map(r => (
                  <li key={r.id} className="flex items-baseline justify-between gap-3">
                    <span className="min-w-0 flex-1 text-[17px] leading-snug text-ivory">{r.trait?.title}</span>
                    <span className="flex shrink-0 flex-col items-end">
                      <span className="num text-[19px] text-ivory">{fmt(saved[r.id] ?? 0)}</span>
                      {r.winning_bid_amount !== null && (
                        <span className="text-[13px] text-ivory-mute">הזוכה: <span className="num">{fmt(r.winning_bid_amount)}</span></span>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <WalletBar
            variant="light"
            remaining={balance}
            total={room.starting_coins}
            unitLabel={UNIT_LABEL}
            label="נשאר לך"
            className="mt-auto"
          />
          <p className="m-0 text-center text-[14px]">
            <a href={`/profile?room=${encodeURIComponent(room.slug)}`} className="text-ivory-mute underline decoration-velvet-4 underline-offset-4 transition-colors hover:text-ivory">
              הפרופיל האישי שלכם
            </a>
          </p>
        </div>
      )}
    </PhoneShell>
  )
}
