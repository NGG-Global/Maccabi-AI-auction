'use client'

import { useEffect, useState, useCallback, useMemo, useRef } from 'react'
import { createClient } from '@/lib/supabase/browser'
import { DB_SCHEMA } from '@/lib/supabase/schema'
import { throttle, watchForMissedChanges } from '@/lib/realtime/sync'
import type { Room, AuctionRound, Trait } from '@/lib/types'
import { ROUND_SELECT } from '@/lib/supabase/embeds'
import JoinShare from '@/components/admin/JoinShare'
import ResetControl from '@/components/admin/ResetControl'
import LiveWindowBadge from './LiveWindowBadge'
import LiveFrame, { DrawerSection, type LiveMessage } from './LiveFrame'
import type { LiveShellProps } from './LiveWrapper'
import StageMeta from './StageMeta'
import StageButton, { StageConfirm } from './StageButton'
import LobbyScene from './LobbyScene'
import { WinnersBoard, ValuesSlide, TotalsChart } from './ResultsSlides'
import StatusPill from '@/components/game/StatusPill'
import { Button } from '@/components/game/ui'
import { fmt } from '@/components/game/units'
import { summarizeAllocation, sortRoundsByTrait, type AllocationBidRow } from '@/lib/game/allocation'
import { useDir, useLocale } from '@/lib/i18n/client'
import { liveDict } from '@/lib/i18n/dict/live'
import { commonDict } from '@/lib/i18n/dict/common'
import { localeHeaders } from '@/lib/i18n/locale'

interface Props extends LiveShellProps {
  room: Room
  traits: Trait[]
}

interface BidRow extends AllocationBidRow {
  participant_id: string
}

interface Person { id: string; display_name: string }

type Phase = 'waiting' | 'open' | 'closed'
type Slide = 'winners' | 'values' | 'chart'

/** The results slides in order; their titles come from the dictionary. */
const SLIDES: Slide[] = ['winners', 'values', 'chart']

/**
 * Facilitator controls + projected display for the budget-allocation mode.
 * While the allocation is open the room only sees participation, not
 * amounts; the per-trait results are revealed when it closes, on the
 * slides "Winners", "What the group values" and "Total invested per item".
 */
export default function AllocationDashboard({ room, traits, drawerOpen, onDrawerClose }: Props) {
  const supabase = useMemo(() => createClient(), [])
  const [rounds, setRounds] = useState<AuctionRound[]>([])
  const [bids, setBids] = useState<BidRow[]>([])
  const [people, setPeople] = useState<Person[]>([])
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<LiveMessage | null>(null)
  const [confirmClose, setConfirmClose] = useState(false)
  const [slide, setSlide] = useState<Slide>('winners')
  const [replay, setReplay] = useState(0)
  const roundIdsRef = useRef<string[]>([])
  const locale = useLocale()
  const dir = useDir()
  const t = liveDict[locale]
  const tl = t.allocation
  const tc = commonDict[locale]

  const sortedTraits = useMemo(
    () => [...traits].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0)),
    [traits],
  )

  const phase: Phase =
    rounds.some(r => r.status === 'open') ? 'open' : rounds.length > 0 ? 'closed' : 'waiting'

  const fetchBids = useCallback(async (roundIds: string[]) => {
    if (roundIds.length === 0) { setBids([]); return }
    const { data } = await supabase
      .from('bids')
      .select('round_id, participant_id, amount')
      .eq('room_id', room.id)
      .in('round_id', roundIds)
    setBids((data ?? []) as BidRow[])
  }, [supabase, room.id])

  const fetchPeople = useCallback(async () => {
    const { data } = await supabase
      .from('participants')
      .select('id, display_name, created_at')
      .eq('room_id', room.id)
      .order('created_at', { ascending: true })
    setPeople((data ?? []) as Person[])
  }, [supabase, room.id])

  const refreshRounds = useCallback(async () => {
    const { data } = await supabase
      .from('auction_rounds')
      .select(ROUND_SELECT)
      .eq('room_id', room.id)
      .in('status', ['open', 'closed'])
    const list = sortRoundsByTrait((data ?? []) as AuctionRound[])
    roundIdsRef.current = list.map(r => r.id)
    setRounds(list)
    await fetchBids(roundIdsRef.current)
  }, [supabase, room.id, fetchBids])

  useEffect(() => {
    // Deferred a tick so the first load never sets state inside the effect itself.
    const first = setTimeout(() => { refreshRounds(); fetchPeople() }, 0)

    // One fetch per burst, without letting a steady stream postpone it.
    // The participant list matters most: a room scanning the QR together,
    // and the close (which updates every wallet), each send ~100 events.
    const bidsRefresh = throttle(() => fetchBids(roundIdsRef.current), 250)
    const roundsRefresh = throttle(refreshRounds, 250)
    const peopleRefresh = throttle(fetchPeople, 400)
    // A dropped connection or a hidden tab misses changes: read again.
    const missed = watchForMissedChanges(() => { roundsRefresh.run(); peopleRefresh.run() })

    const channel = supabase
      .channel(`admin-allocation-${room.id}`)
      .on('postgres_changes', { event: '*', schema: DB_SCHEMA, table: 'bids', filter: `room_id=eq.${room.id}` }, bidsRefresh.run)
      .on('postgres_changes', { event: '*', schema: DB_SCHEMA, table: 'auction_rounds', filter: `room_id=eq.${room.id}` }, roundsRefresh.run)
      .on('postgres_changes', { event: '*', schema: DB_SCHEMA, table: 'participants', filter: `room_id=eq.${room.id}` }, peopleRefresh.run)
      .subscribe(missed.onStatus)

    return () => {
      clearTimeout(first)
      bidsRefresh.cancel()
      roundsRefresh.cancel()
      peopleRefresh.cancel()
      missed.stop()
      supabase.removeChannel(channel)
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Keyboard: the results slides step with the arrow keys, forward in the
  // reading direction (Hebrew: left = next; English: right = next).
  useEffect(() => {
    if (phase !== 'closed') return
    const nextKey = dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight'
    const prevKey = dir === 'rtl' ? 'ArrowRight' : 'ArrowLeft'
    const onKey = (e: KeyboardEvent) => {
      const step = e.key === nextKey ? 1 : e.key === prevKey ? -1 : 0
      if (!step) return
      setSlide(cur => {
        const i = SLIDES.indexOf(cur)
        return SLIDES[Math.min(SLIDES.length - 1, Math.max(0, i + step))]
      })
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [phase, dir])

  function showMsg(type: 'success' | 'error', text: string) {
    setMessage({ type, text })
    setTimeout(() => setMessage(null), 4000)
  }

  async function handleOpen() {
    setLoading(true)
    try {
      const res = await fetch('/api/admin/open-allocation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...localeHeaders(locale) },
        body: JSON.stringify({ roomId: room.id }),
      })
      const data = await res.json()
      if (!res.ok) { showMsg('error', data.error ?? tc.genericError); return }
      await refreshRounds()
    } catch { showMsg('error', t.networkError) }
    finally { setLoading(false) }
  }

  async function handleClose() {
    setLoading(true)
    setConfirmClose(false)
    try {
      const res = await fetch('/api/admin/close-allocation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...localeHeaders(locale) },
        body: JSON.stringify({ roomId: room.id }),
      })
      const data = await res.json()
      if (!res.ok) { showMsg('error', data.error ?? tl.closeFailed); return }
      setSlide('winners')
      setReplay(k => k + 1)
      await refreshRounds()
    } catch { showMsg('error', t.networkError) }
    finally { setLoading(false) }
  }

  async function handleAfterReset() {
    showMsg('success', t.reset.done)
    await refreshRounds()
    await fetchPeople()
  }

  const submitted = useMemo(() => new Set(bids.map(b => b.participant_id)), [bids])
  const wall = useMemo(
    () => people.map(p => ({ id: p.id, name: p.display_name, up: phase === 'waiting' ? true : submitted.has(p.id) })),
    [people, submitted, phase],
  )
  const allocatorCount = submitted.size
  // summarizeAllocation ranks by total allocated, then fixed order (lib/game/allocation).
  const ranked = useMemo(
    () => (phase === 'closed' ? summarizeAllocation(rounds, bids) : []),
    [phase, rounds, bids],
  )
  const inOrder = useMemo(() => [...ranked].sort((a, b) => a.sortOrder - b.sortOrder), [ranked])
  const lotCount = phase === 'waiting' ? sortedTraits.length : rounds.length

  const drawer = (
    <>
      <DrawerSection title={t.drawer.liveWindow}>
        <LiveWindowBadge roomId={room.id} activeUntil={room.active_until ?? null} status={room.status} />
      </DrawerSection>
      <DrawerSection title={t.drawer.status}>
        <div className="flex items-center justify-between gap-2">
          {phase === 'open' ? <StatusPill kind="open">{tl.saleOpen}</StatusPill> : phase === 'closed' ? <StatusPill kind="closed">{tl.saleClosed}</StatusPill> : <StatusPill kind="draft">{tl.waitingToOpen}</StatusPill>}
          <span className="text-[13px] text-ink-3">{tl.drawerCounts(people.length, phase === 'waiting' ? '—' : String(allocatorCount))}</span>
        </div>
        {phase === 'closed' && (
          <div className="flex flex-wrap gap-2">
            {SLIDES.map(id => (
              <Button key={id} size="sm" onClick={() => setSlide(id)} aria-pressed={slide === id} className={slide === id ? '!bg-ink !text-white' : ''}>{tl.slides[id]}</Button>
            ))}
            <Button size="sm" onClick={() => setReplay(k => k + 1)}>{tl.replay}</Button>
          </div>
        )}
        {phase === 'closed' && <p className="m-0 text-[12px] text-ink-3">{tl.resetToRerun}</p>}
      </DrawerSection>
      <DrawerSection title={t.drawer.join}>
        <JoinShare slug={room.slug} />
      </DrawerSection>
      <DrawerSection title={t.drawer.items}>
        <ol className="m-0 flex list-none flex-col gap-1 p-0 text-[13px] text-ink-2">
          {sortedTraits.map((t, i) => (
            <li key={t.id} className="flex items-center gap-2">
              <span className="num w-6 text-ink-3">{String(i + 1).padStart(2, '0')}</span>
              <span className="truncate">{t.title}</span>
            </li>
          ))}
        </ol>
      </DrawerSection>
      <DrawerSection title={t.drawer.rehearsal}>
        <ResetControl roomId={room.id} disabled={loading} onReset={handleAfterReset} onError={text => showMsg('error', text)} />
      </DrawerSection>
    </>
  )

  const subline = t.stage.lobbySub(<span className="num">{fmt(room.starting_coins)}</span>, tc.unit, <span className="num">{lotCount}</span>, lotCount)

  return (
    <LiveFrame drawer={drawer} drawerOpen={drawerOpen} onDrawerClose={onDrawerClose} message={message} busy={loading}>
      <div className={`flex h-full flex-col px-24 pb-14 ${phase === 'closed' && slide === 'values' ? 'pt-10' : 'pt-16'}`}>
        <StageMeta
          room={room}
          live={phase === 'open'}
          end={phase === 'closed' ? (
            <div className="flex gap-1 rounded-full border-[3px] border-ink bg-card p-1 shadow-piece-sm" role="tablist" aria-label={tl.slidesLabel}>
              {SLIDES.map(id => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={slide === id}
                  onClick={() => setSlide(id)}
                  className={`whitespace-nowrap rounded-full px-5 py-1.5 text-[22px] font-semibold transition-colors ${slide === id ? 'bg-ink text-white' : 'text-ink-2 hover:text-ink'}`}
                >
                  {tl.slides[id]}
                </button>
              ))}
            </div>
          ) : undefined}
        />

        {phase === 'waiting' && (
          <div className="min-h-0 flex-1 pt-6">
            <LobbyScene
              headline={t.stage.lobbyHeadline}
              sub={subline}
              count={people.length}
              countLabel={t.stage.joined}
              people={wall}
              slug={room.slug}
              note={tl.waitingNote}
              action={
                <StageButton onClick={handleOpen} disabled={loading || sortedTraits.length === 0}>
                  {loading ? t.stage.opening : tl.openSale}
                </StageButton>
              }
            />
          </div>
        )}

        {phase === 'open' && (
          <div className="min-h-0 flex-1 pt-6">
            <LobbyScene
              headline={tl.openHeadline}
              sub={subline}
              count={allocatorCount}
              countLabel={tl.sentOf(<span className="num">{people.length}</span>)}
              people={wall}
              slug={room.slug}
              note={tl.openNote}
              action={confirmClose ? (
                <StageConfirm question={tl.closeQuestion} onConfirm={handleClose} onCancel={() => setConfirmClose(false)} busy={loading} />
              ) : (
                <StageButton check onClick={() => setConfirmClose(true)} disabled={loading}>{tl.closeSale}</StageButton>
              )}
            />
          </div>
        )}

        {phase === 'closed' && (
          <div className={`grid min-h-0 flex-1 ${slide === 'winners' ? 'grid-rows-[104px_minmax(0,1fr)] gap-y-[22px] pt-[22px]' : 'grid-rows-[96px_minmax(0,1fr)] gap-y-3 pt-2'}`}>
            <h1 className={`m-0 self-end font-bold leading-none tracking-[-.015em] text-ink ${slide === 'chart' ? 'text-[96px]' : 'text-[112px]'}`}>
              {tl.slides[slide]}
            </h1>
            {slide === 'winners' ? <WinnersBoard results={inOrder} replayKey={replay} />
              : slide === 'values' ? <ValuesSlide ranked={ranked} replayKey={replay} />
              : <TotalsChart ranked={ranked} replayKey={replay} />}
          </div>
        )}
      </div>
    </LiveFrame>
  )
}
