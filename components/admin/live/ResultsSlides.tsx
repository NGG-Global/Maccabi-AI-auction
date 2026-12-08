'use client'

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { AllocationTraitResult } from '@/lib/game/allocation'
import { fmt } from '@/components/game/units'
import { useReducedMotion } from '@/components/game/useReducedMotion'
import { useT } from '@/lib/i18n/client'
import { liveDict } from '@/lib/i18n/dict/live'

/* ── "Winners": version A prize board ──────────────────────────────── */

interface WinnersProps {
  /** Results in the fixed statement order. */
  results: AllocationTraitResult[]
  /** Change to replay the flip-in. */
  replayKey?: number
}

/** Statement header height at rest: two lines at full size (canvas px). */
const HEAD_H = 116
/** Statement type: full size, and the smallest it may shrink to on a projector. */
const TITLE_MAX = 38
const TITLE_MIN = 22
const TITLE_LEADING = 1.06
/** How far a statement's last line may reach into the header's 12px padding (px). */
const TITLE_SLACK = 4
/** Kept free above the amount when a header grows into the card (px). */
const BODY_GAP = 12

interface TitleFit {
  /** Header height per card: one height per board row, so the yellow rules line up. */
  head: number[]
  /** Font size per card, in board order. */
  font: number[]
  /** Lines to clamp at per card; null when the statement is shown whole. */
  clamp: (number | null)[]
}

const sameFit = (a: TitleFit | null, b: TitleFit | null) =>
  a === b || (!!a && !!b && a.head.join() === b.head.join() && a.font.join() === b.font.join() && a.clamp.join() === b.clamp.join())

/**
 * Sizes the statement headers so every statement is read whole (up to 120
 * characters). In each board row the headers first grow together into the
 * room the cards leave under their winners; a statement that still does not
 * fit shrinks, down to TITLE_MIN, and is clamped only past that (a crowded
 * board, or a row holding a tie of several winners). Short statements keep
 * the resting look. Layout px on the 1920 canvas: the stage scale and the
 * flip-in are transforms, so they do not change what is measured.
 */
function fitTitles(board: HTMLElement, cols: number): TitleFit | null {
  const cards: { head: HTMLElement; title: HTMLElement; body: HTMLElement; names: HTMLElement }[] = []
  for (const card of board.querySelectorAll<HTMLElement>('[data-card]')) {
    const head = card.querySelector<HTMLElement>('[data-head]')
    const title = card.querySelector<HTMLElement>('[data-title]')
    const body = card.querySelector<HTMLElement>('[data-body]')
    const names = card.querySelector<HTMLElement>('[data-names]')
    if (!head || !title || !body || !names) return null
    cards.push({ head, title, body, names })
  }
  if (cards.length === 0) return null

  // Measure from the resting layout, then put back the styles React rendered.
  const saved = cards.map(c => [c.head.style.cssText, c.title.style.cssText])
  try {
    for (const c of cards) c.head.style.height = `${HEAD_H}px`
    const s = getComputedStyle(cards[0].head)
    const pad = parseFloat(s.paddingTop) + parseFloat(s.paddingBottom)
    // A statement's height at `size`; a word wider than the card counts as not fitting.
    const measure = (el: HTMLElement, size: number) => {
      el.style.cssText = `font-size:${size}px;line-height:${TITLE_LEADING};overflow-wrap:normal`
      return el.scrollWidth > el.clientWidth ? Infinity : el.offsetHeight
    }
    const head: number[] = []
    const font: number[] = []
    const clamp: (number | null)[] = []
    for (let start = 0; start < cards.length; start += cols) {
      const row = cards.slice(start, start + cols)
      // The tallest header every card in the row can take without pushing out its winners or amount.
      const room = Math.floor(HEAD_H - BODY_GAP + Math.min(...row.map(c => c.body.clientHeight - c.names.offsetHeight)))
      const tallest = Math.max(0, ...row.map(c => measure(c.title, TITLE_MAX)).filter(Number.isFinite))
      const h = Math.max(HEAD_H, Math.min(Math.ceil(tallest + pad), room))
      const limit = h - pad + TITLE_SLACK
      for (const c of row) {
        let size = TITLE_MAX
        while (size > TITLE_MIN && measure(c.title, size) > limit) size -= 2
        head.push(h)
        font.push(size)
        clamp.push(measure(c.title, size) > limit ? Math.max(1, Math.floor(limit / (size * TITLE_LEADING))) : null)
      }
    }
    return { head, font, clamp }
  } finally {
    cards.forEach((c, i) => { c.head.style.cssText = saved[i][0]; c.title.style.cssText = saved[i][1] })
  }
}

export function WinnersBoard({ results, replayKey = 0 }: WinnersProps) {
  const t = useT(liveDict).results
  const boardRef = useRef<HTMLDivElement>(null)
  const [fit, setFit] = useState<TitleFit | null>(null)
  const cols = 5
  const rows = Math.max(1, Math.ceil(results.length / cols))

  // Before paint, and again once the web font is in (it changes every line break).
  // `t` is a dependency: the "+N more" line changes with the room's language.
  useLayoutEffect(() => {
    const board = boardRef.current
    if (!board) return
    let live = true
    const refit = () => {
      if (!live) return
      const next = fitTitles(board, cols)
      setFit(prev => (sameFit(prev, next) ? prev : next))
    }
    refit()
    document.fonts?.ready.then(refit)
    return () => { live = false }
  }, [results, replayKey, t, cols])

  return (
    <div
      ref={boardRef}
      key={replayKey}
      className="grid min-h-0 gap-[22px] pb-2 pe-2 [perspective:1600px]"
      style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))` }}
    >
      {results.map((r, i) => {
        const names = r.winnerNames
        const shown = names.length > 3 ? [...names.slice(0, 3), t.more(names.length - 3)] : names
        const unsold = names.length === 0
        const lines = fit?.clamp[i] ?? null
        return (
          <article
            key={r.roundId}
            data-card=""
            className="gm-flip flex min-h-0 flex-col overflow-hidden rounded-[26px] border-4 border-ink bg-card text-ink shadow-piece-xl [backface-visibility:hidden]"
            style={{ animationDelay: `${i * 90}ms` }}
          >
            <div data-head="" className="flex shrink-0 flex-col justify-center bg-ink px-5 py-3 text-white" style={{ height: fit?.head[i] ?? HEAD_H }}>
              <span
                data-title=""
                className="shrink-0 break-words font-semibold [text-wrap:balance]"
                style={{
                  fontSize: fit?.font[i] ?? TITLE_MAX,
                  lineHeight: TITLE_LEADING,
                  ...(lines ? { display: '-webkit-box', WebkitBoxOrient: 'vertical', WebkitLineClamp: lines, overflow: 'hidden' } : null),
                }}
              >
                {r.traitTitle}
              </span>
            </div>
            <div className="h-[10px] shrink-0 border-b-4 border-ink bg-sun" />
            <div data-body="" className="min-h-0 flex-1 px-5">
              <div data-names="" className="flex flex-col pt-2">
                {unsold ? (
                  <span className="text-[44px] font-bold leading-none text-ink-3">{t.unsold}</span>
                ) : (
                  shown.map(n => <span key={n} className="text-[44px] font-bold leading-none">{n}</span>)
                )}
              </div>
            </div>
            {!unsold && r.winningAmount !== null && (
              <span className="num mx-5 mb-[14px] mt-1 self-start rounded-[14px] border-[3px] border-ink bg-sun px-4 pb-1 pt-0.5 text-[36px] text-ink">
                {fmt(r.winningAmount)}
              </span>
            )}
          </article>
        )
      })}
    </div>
  )
}

/* ── "What the group values": version A podium + table ─────────────── */

function CountUp({ to, ms, run }: { to: number; ms: number; run: boolean }) {
  const reduce = useReducedMotion()
  const [animated, setAnimated] = useState(0)
  const raf = useRef<number | null>(null)
  useEffect(() => {
    if (!run || reduce) return
    const t0 = performance.now()
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / ms)
      const e = 1 - Math.pow(1 - k, 4)
      setAnimated(k < 1 ? Math.round((to * e) / 10) * 10 : to)
      if (k < 1) raf.current = requestAnimationFrame(step)
    }
    raf.current = requestAnimationFrame(step)
    return () => { if (raf.current) cancelAnimationFrame(raf.current) }
  }, [to, ms, run, reduce])
  const shown = !run ? 0 : reduce ? to : animated
  return <span className="num">{fmt(shown)}</span>
}

interface ValuesProps {
  /** Results ranked as lib/game/allocation computes them (highest total first). */
  ranked: AllocationTraitResult[]
  replayKey?: number
}

// The podium row is 372px. Its text (a statement of up to two lines at
// 40px, the total and the investors) takes up to ~191px plus a 14px gap,
// so the tallest bar stays under 167px: a two-line statement (common in
// English) never runs into the slide title.
const BAR_H: Record<number, number> = { 1: 160, 2: 114, 3: 78 }
/** Height left for the table rows on the values slide (canvas px). */
const TABLE_ROWS_PX = 376
const BAR_CLASS: Record<number, string> = { 1: 'bg-sun', 2: 'bg-sky', 3: 'bg-lilac' }

/** Remounts on every replay, so the reveal always starts from an empty stage. */
export function ValuesSlide({ ranked, replayKey = 0 }: ValuesProps) {
  return <ValuesReveal key={replayKey} ranked={ranked} />
}

function ValuesReveal({ ranked }: { ranked: AllocationTraitResult[] }) {
  const reduce = useReducedMotion()
  const t = useT(liveDict).results
  // Reveal: bars 3, 2, 1 grow 1100ms apart, each info fades after its bar, then the table rows.
  const [stage, setStage] = useState({ bars: new Set<number>(), info: new Set<number>(), rows: 0 })
  const tableRows = ranked.slice(3)
  const tableCount = tableRows.length

  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = []
    const later = (fn: () => void, ms: number) => timers.push(setTimeout(fn, reduce ? 0 : ms))
    ;[3, 2, 1].forEach((r, k) => {
      later(() => {
        setStage(s => ({ ...s, bars: new Set([...s.bars, r]) }))
        later(() => setStage(s => ({ ...s, info: new Set([...s.info, r]) })), 420)
      }, 300 + k * 1100)
    })
    later(() => {
      for (let i = 0; i < tableCount; i++) later(() => setStage(s => ({ ...s, rows: Math.max(s.rows, i + 1) })), i * 70)
    }, 3900)
    return () => timers.forEach(clearTimeout)
  }, [reduce, tableCount])

  const place = (r: number) => ranked[r - 1]
  // Places 4..N share a fixed band of the 1080 canvas (about 376px under the
  // header), so the row height and type shrink with the count and the last
  // row is never cut off. Ten statements give the full 49px rows at 36px.
  const rowH = tableCount > 0 ? Math.min(49, Math.floor(TABLE_ROWS_PX / tableCount)) : 49
  const rowFont = Math.min(36, Math.round(rowH * 0.72))

  return (
    <div className="grid min-h-0 grid-rows-[372px_minmax(0,1fr)] gap-[12px]">
      {/* Podium order 2, 1, 3 from the start side: flex mirrors it with the direction. */}
      <div className="flex h-[372px] items-end justify-center gap-7 border-b-[5px] border-ink">
        {[2, 1, 3].map(r => {
          const item = place(r)
          if (!item) return <div key={r} className="w-[470px]" />
          const grown = stage.bars.has(r)
          const shown = stage.info.has(r)
          return (
            <div key={r} className="flex w-[470px] flex-col items-center gap-[14px]">
              <div
                className={`flex flex-col items-center gap-0.5 text-center transition-[opacity,transform] duration-500 ease-[var(--ease-out-expo)] ${shown ? 'opacity-100' : 'translate-y-4 opacity-0'}`}
                aria-hidden={!shown}
              >
                <span className="line-clamp-2 text-[40px] font-semibold leading-[1.1] text-ink">{item.traitTitle}</span>
                <span className={`text-[52px] font-bold leading-[1.1] ${r === 1 ? 'text-[#c24a2c]' : 'text-ink'}`}>
                  <CountUp to={item.totalAllocated} ms={900} run={shown} />
                </span>
                <span className="text-[28px] text-ink-2">
                  <span className="num">{item.supporterCount}</span> {t.investors(item.supporterCount)}
                </span>
              </div>
              <div
                className={`flex self-stretch justify-center overflow-hidden rounded-t-[24px] border-[5px] border-b-0 border-ink pt-2 text-[64px] font-bold leading-none text-ink transition-[height] duration-[900ms] ease-[var(--ease-out-expo)] ${BAR_CLASS[r]}`}
                style={{ height: grown ? BAR_H[r] : 0 }}
              >
                <span className="num">{r}</span>
              </div>
            </div>
          )
        })}
      </div>
      <div className="flex min-h-0 flex-col overflow-hidden rounded-[24px] border-4 border-ink bg-card shadow-piece-xl" role="table" aria-label={t.tableLabel}>
        <div className="grid h-11 grid-cols-[110px_minmax(0,1fr)_360px_320px] items-center border-b-[3px] border-ink text-[24px] font-semibold text-ink-3" role="row">
          <span className="px-6" role="columnheader">#</span>
          <span className="truncate px-6" role="columnheader">{t.colItem}</span>
          <span className="truncate px-6" role="columnheader">{t.colTotal}</span>
          <span className="truncate px-6" role="columnheader">{t.colInvestors}</span>
        </div>
        {tableRows.map((item, i) => (
          <div
            key={item.roundId}
            role="row"
            style={{ height: rowH, fontSize: rowFont }}
            className={`grid shrink-0 grid-cols-[110px_minmax(0,1fr)_360px_320px] items-center transition-[opacity,transform] duration-[450ms] ease-[var(--ease-out-expo)] ${
              i % 2 === 0 ? 'bg-zebra' : ''
            } ${stage.rows > i ? 'opacity-100' : 'translate-y-2.5 opacity-0'}`}
          >
            <span className="px-6 text-ink-3" role="cell"><span className="num">{i + 4}</span></span>
            <span className="truncate px-6 font-medium text-ink" role="cell">{item.traitTitle}</span>
            <span className="px-6 text-ink" role="cell"><span className="num">{fmt(item.totalAllocated)}</span></span>
            <span className="px-6 text-ink" role="cell"><span className="num">{item.supporterCount}</span></span>
          </div>
        ))}
      </div>
    </div>
  )
}

/* ── "Total invested per item": every statement as a bar ────────────── */

interface ChartProps {
  /** Results ranked as lib/game/allocation computes them (highest total first). */
  ranked: AllocationTraitResult[]
  replayKey?: number
}

/** Height of the chart card's plot area on the 1080 canvas. */
const CHART_PX = 700
/** Room kept after the longest bar for its value label, so every bar shares one scale. */
const LABEL_SLOT_PX = 190

/**
 * One horizontal bar per statement, longest first, growing from the start
 * edge (right in Hebrew, left in English), its rounded data end on the end
 * side. A single measure, so no legend: the slide title names it, and each
 * bar carries its total in ink. Remounts on replay.
 */
export function TotalsChart({ ranked, replayKey = 0 }: ChartProps) {
  return <TotalsBars key={replayKey} ranked={ranked} />
}

function TotalsBars({ ranked }: { ranked: AllocationTraitResult[] }) {
  const reduce = useReducedMotion()
  const t = useT(liveDict).results
  const [grown, setGrown] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setGrown(true), reduce ? 0 : 150)
    return () => clearTimeout(t)
  }, [reduce])

  const max = Math.max(1, ...ranked.map(r => r.totalAllocated))
  const n = Math.max(1, ranked.length)
  const rowH = Math.min(72, Math.floor(CHART_PX / n))
  const barH = Math.max(14, Math.round(rowH * 0.62))
  const font = Math.min(34, Math.max(16, Math.round(rowH * 0.48)))

  return (
    <div className="flex min-h-0 flex-col justify-center rounded-[24px] border-4 border-ink bg-card px-10 py-6 shadow-piece-xl" role="table" aria-label={t.chartLabel}>
      {ranked.map((r, i) => {
        const pct = (r.totalAllocated / max) * 100
        return (
          <div key={r.roundId} role="row" className="grid grid-cols-[480px_minmax(0,1fr)] items-center gap-6" style={{ height: rowH, fontSize: font }}>
            <span role="cell" className="truncate font-medium text-ink">{r.traitTitle}</span>
            <span role="cell" className="flex min-w-0 items-center gap-4">
              <span
                aria-hidden="true"
                className={`block shrink-0 rounded-e-[12px] rounded-s-[4px] border-[3px] border-ink shadow-piece-sm transition-[width] duration-[900ms] ease-[var(--ease-out-expo)] ${i === 0 ? 'bg-sun' : 'bg-sun-tint'}`}
                style={{ height: barH, width: grown ? `max(6px, calc((100% - ${LABEL_SLOT_PX}px) * ${pct / 100}))` : 0, transitionDelay: reduce ? '0ms' : `${i * 70}ms` }}
              />
              <span className="num shrink-0 text-ink">{fmt(r.totalAllocated)}</span>
            </span>
          </div>
        )
      })}
    </div>
  )
}
