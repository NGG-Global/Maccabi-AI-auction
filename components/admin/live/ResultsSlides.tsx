'use client'

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type Dispatch, type SetStateAction } from 'react'
import type { AllocationTraitResult } from '@/lib/game/allocation'
import { fmt } from '@/components/game/units'
import { useReducedMotion } from '@/components/game/useReducedMotion'
import { useT } from '@/lib/i18n/client'
import { liveDict } from '@/lib/i18n/dict/live'

/* ── Fitting statements (shared by the three slides) ───────────────── */
// A statement runs up to 120 characters, and every slide shows it whole.
// Each slide measures before paint in layout px on the 1920 canvas (the
// stage scale and the reveal animations are transforms, so they change
// nothing measured), then keeps the sizes in state. Short statements keep
// each slide's resting look; a longer one gets more room first, then
// smaller type. A statement is cut short (clamped on a card or the podium,
// one line with an ellipsis in the table and the chart) only when the slide
// is crowded past what any size can hold: more than ten statements, or a
// tie of several winners in a row of cards.

/** Smallest statement size on the winner cards and the podium (canvas px). */
const TITLE_MIN = 22
/** Smallest statement size in the table and the chart rows (canvas px). */
const LIST_MIN = 20

/**
 * Runs `measure` now and again once the web font is in (it changes every
 * line break); the state changes only when the result does. Returns the
 * effect's cleanup.
 */
function fitBeforePaint<T>(measure: () => T, set: Dispatch<SetStateAction<NoInfer<T> | null>>): () => void {
  let live = true
  const run = () => {
    if (!live) return
    const next = measure()
    set(prev => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next))
  }
  run()
  document.fonts?.ready.then(run)
  return () => { live = false }
}

/** Runs `fn`, which may set its own inline styles on `els`, then puts back the styles React rendered. */
function measuring<T>(els: HTMLElement[], fn: () => T): T {
  const saved = els.map(el => el.style.cssText)
  try {
    return fn()
  } finally {
    els.forEach((el, i) => { el.style.cssText = saved[i] })
  }
}

/** Height of a statement set at `size` px; Infinity when a word is wider than its box. */
function heightAt(el: HTMLElement, size: number, leading: number): number {
  el.style.cssText = `font-size:${size}px;line-height:${leading};overflow-wrap:normal`
  return el.scrollWidth > el.clientWidth ? Infinity : el.offsetHeight
}

interface TextFit {
  font: number
  /** Lines to clamp at; null when the statement is shown whole. */
  clamp: number | null
}

/** The largest size from `max` down to `min` (2px steps) at which `el` fits `limit` px tall; clamped at `min` if none does. */
function fitText(el: HTMLElement, max: number, min: number, leading: number, limit: number): TextFit {
  let size = max
  while (size > min && heightAt(el, size, leading) > limit) size -= 2
  const clamp = heightAt(el, size, leading) > limit ? Math.max(1, Math.floor(limit / (size * leading))) : null
  return { font: size, clamp }
}

/** The inline style of a statement at its fitted size. */
function textStyle(fit: TextFit, leading: number): CSSProperties {
  return fit.clamp
    ? { fontSize: fit.font, lineHeight: leading, display: '-webkit-box', WebkitBoxOrient: 'vertical', WebkitLineClamp: fit.clamp, overflow: 'hidden' }
    : { fontSize: fit.font, lineHeight: leading }
}

interface ListFit {
  /** Type size of every row. */
  font: number
  /** False only when the rows cannot fit even at LIST_MIN: then each statement is one line, cut with an ellipsis. */
  wrap: boolean
}

/**
 * The largest size, from `max` down to LIST_MIN, at which every row fits in
 * `band` px with its statement wrapping. `rowCss(size)` is a row's inline
 * style at that size (its minimum height, its columns); `cells` are the
 * statement cells, which wrap when their inline style is cleared.
 */
function fitList(rows: HTMLElement[], cells: HTMLElement[], band: number, max: number, rowCss: (size: number) => string): ListFit {
  return measuring([...rows, ...cells], () => {
    for (const c of cells) c.style.cssText = ''
    for (let size = max; size >= Math.min(max, LIST_MIN); size -= 2) {
      for (const r of rows) r.style.cssText = rowCss(size)
      if (rows.reduce((sum, r) => sum + r.offsetHeight, 0) <= band) return { font: size, wrap: true }
    }
    return { font: max, wrap: false }
  })
}

/**
 * One line, cut with an ellipsis: the statement cells of a list too crowded
 * to wrap. Without the cell's padding, so every row keeps its count-based height.
 */
const ONE_LINE: CSSProperties = { whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', paddingBlock: 0 }

/* ── "Winners": version A prize board ──────────────────────────────── */

interface WinnersProps {
  /** Results in the fixed statement order. */
  results: AllocationTraitResult[]
  /** Change to replay the flip-in. */
  replayKey?: number
}

/** Statement header height at rest: two lines at full size (canvas px). */
const HEAD_H = 116
/** Statement type on a card at full size. */
const TITLE_MAX = 38
const TITLE_LEADING = 1.06
/** How far a statement's last line may reach into the header's 12px padding (px). */
const TITLE_SLACK = 4
/** Kept free above the amount when a header grows into the card (px). */
const BODY_GAP = 12

interface BoardFit {
  /** Header height per card: one height per board row, so the yellow rules line up. */
  head: number[]
  /** Statement size per card, in board order. */
  title: TextFit[]
}

/**
 * In each board row the headers first grow together into the room the cards
 * leave under their winners; a statement that still does not fit shrinks,
 * down to TITLE_MIN.
 */
function fitBoard(board: HTMLElement, cols: number): BoardFit | null {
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

  // Measured from the resting header height.
  return measuring(cards.flatMap(c => [c.head, c.title]), () => {
    for (const c of cards) c.head.style.height = `${HEAD_H}px`
    const s = getComputedStyle(cards[0].head)
    const pad = parseFloat(s.paddingTop) + parseFloat(s.paddingBottom)
    const fit: BoardFit = { head: [], title: [] }
    for (let start = 0; start < cards.length; start += cols) {
      const row = cards.slice(start, start + cols)
      // The tallest header every card in the row can take without pushing out its winners or amount.
      const room = Math.floor(HEAD_H - BODY_GAP + Math.min(...row.map(c => c.body.clientHeight - c.names.offsetHeight)))
      const tallest = Math.max(0, ...row.map(c => heightAt(c.title, TITLE_MAX, TITLE_LEADING)).filter(Number.isFinite))
      const h = Math.max(HEAD_H, Math.min(Math.ceil(tallest + pad), room))
      for (const c of row) {
        fit.head.push(h)
        fit.title.push(fitText(c.title, TITLE_MAX, TITLE_MIN, TITLE_LEADING, h - pad + TITLE_SLACK))
      }
    }
    return fit
  })
}

export function WinnersBoard({ results, replayKey = 0 }: WinnersProps) {
  const t = useT(liveDict).results
  const boardRef = useRef<HTMLDivElement>(null)
  const [fit, setFit] = useState<BoardFit | null>(null)
  const cols = 5
  const rows = Math.max(1, Math.ceil(results.length / cols))

  // `t` is a dependency: the "+N more" line changes with the room's language.
  useLayoutEffect(() => {
    const board = boardRef.current
    if (!board) return
    return fitBeforePaint(() => fitBoard(board, cols), setFit)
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
                style={textStyle(fit?.title[i] ?? { font: TITLE_MAX, clamp: null }, TITLE_LEADING)}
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

// The podium row is 372px. Its text (a statement, the total and the
// investors) sits above the bar; with a statement of two lines at 40px it
// takes up to ~191px plus a 14px gap, so the tallest bar stays under 167px.
// A longer statement shrinks to fit above its bar (fitPodium), so it never
// runs into the slide title.
const BAR_H: Record<number, number> = { 1: 160, 2: 114, 3: 78 }
/** Height left for the table rows on the values slide (canvas px). */
const TABLE_ROWS_PX = 376
const BAR_CLASS: Record<number, string> = { 1: 'bg-sun', 2: 'bg-sky', 3: 'bg-lilac' }
/** Podium statement type at full size. */
const PODIUM_TITLE = 40
const PODIUM_LEADING = 1.1
/** Line height of the table and chart rows. */
const ROW_LEADING = 1.15
/** A table row's height for one line at `size`: the count-based height at full size, less as the type shrinks. */
const tableRowMin = (rowH: number, size: number) => Math.min(rowH, Math.round(size / 0.72))

interface ValuesFit {
  /** Statement size per podium place (1..3). */
  podium: Record<number, TextFit>
  table: ListFit
}

/** Each podium statement shrinks until its text block fits above its bar at full height. */
function fitPodium(podium: HTMLElement): Record<number, TextFit> {
  const fits: Record<number, TextFit> = {}
  for (const col of podium.querySelectorAll<HTMLElement>('[data-place]')) {
    const place = Number(col.dataset.place)
    const info = col.querySelector<HTMLElement>('[data-info]')
    const title = col.querySelector<HTMLElement>('[data-title]')
    if (!info || !title) continue
    const room = podium.clientHeight - BAR_H[place] - parseFloat(getComputedStyle(col).rowGap)
    fits[place] = measuring([title], () => {
      const rest = info.offsetHeight - title.offsetHeight
      return fitText(title, PODIUM_TITLE, TITLE_MIN, PODIUM_LEADING, room - rest)
    })
  }
  return fits
}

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
  // A long statement wraps; the type of every row then shrinks together
  // until all rows still fit the band (fitList).
  const rowH = tableCount > 0 ? Math.min(49, Math.floor(TABLE_ROWS_PX / tableCount)) : 49
  const rowFont = Math.min(36, Math.round(rowH * 0.72))

  const podiumRef = useRef<HTMLDivElement>(null)
  const tableRef = useRef<HTMLDivElement>(null)
  const [fit, setFit] = useState<ValuesFit | null>(null)
  useLayoutEffect(() => {
    const podium = podiumRef.current
    const table = tableRef.current
    if (!podium || !table) return
    return fitBeforePaint(() => {
      const rows = Array.from(table.querySelectorAll<HTMLElement>('[data-row]'))
      const cells = Array.from(table.querySelectorAll<HTMLElement>('[data-item]'))
      const head = table.querySelector<HTMLElement>('[data-head]')
      const band = table.clientHeight - (head?.offsetHeight ?? 0)
      return {
        podium: fitPodium(podium),
        table: fitList(rows, cells, band, rowFont, size => `font-size:${size}px;line-height:${ROW_LEADING};min-height:${tableRowMin(rowH, size)}px`),
      }
    }, setFit)
  }, [ranked, rowH, rowFont])

  const listFont = fit?.table.font ?? rowFont
  const wrap = fit?.table.wrap ?? true

  return (
    <div className="grid min-h-0 grid-rows-[372px_minmax(0,1fr)] gap-[12px]">
      {/* Podium order 2, 1, 3 from the start side: flex mirrors it with the direction. */}
      <div ref={podiumRef} className="flex h-[372px] items-end justify-center gap-7 border-b-[5px] border-ink">
        {[2, 1, 3].map(r => {
          const item = place(r)
          if (!item) return <div key={r} className="w-[470px]" />
          const grown = stage.bars.has(r)
          const shown = stage.info.has(r)
          return (
            <div key={r} data-place={r} className="flex w-[470px] flex-col items-center gap-[14px]">
              <div
                data-info=""
                className={`flex flex-col items-center gap-0.5 text-center transition-[opacity,transform] duration-500 ease-[var(--ease-out-expo)] ${shown ? 'opacity-100' : 'translate-y-4 opacity-0'}`}
                aria-hidden={!shown}
              >
                <span
                  data-title=""
                  className="max-w-full shrink-0 break-words font-semibold text-ink [text-wrap:balance]"
                  style={textStyle(fit?.podium[r] ?? { font: PODIUM_TITLE, clamp: null }, PODIUM_LEADING)}
                >
                  {item.traitTitle}
                </span>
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
      <div ref={tableRef} className="flex min-h-0 flex-col overflow-hidden rounded-[24px] border-4 border-ink bg-card shadow-piece-xl" role="table" aria-label={t.tableLabel}>
        <div data-head="" className="grid h-11 shrink-0 grid-cols-[110px_minmax(0,1fr)_360px_320px] items-center border-b-[3px] border-ink text-[24px] font-semibold text-ink-3" role="row">
          <span className="px-6" role="columnheader">#</span>
          <span className="truncate px-6" role="columnheader">{t.colItem}</span>
          <span className="truncate px-6" role="columnheader">{t.colTotal}</span>
          <span className="truncate px-6" role="columnheader">{t.colInvestors}</span>
        </div>
        {tableRows.map((item, i) => (
          <div
            key={item.roundId}
            data-row=""
            role="row"
            style={{ minHeight: tableRowMin(rowH, listFont), fontSize: listFont, lineHeight: ROW_LEADING }}
            className={`grid shrink-0 grid-cols-[110px_minmax(0,1fr)_360px_320px] items-center transition-[opacity,transform] duration-[450ms] ease-[var(--ease-out-expo)] ${
              i % 2 === 0 ? 'bg-zebra' : ''
            } ${stage.rows > i ? 'opacity-100' : 'translate-y-2.5 opacity-0'}`}
          >
            <span className="px-6 text-ink-3" role="cell"><span className="num">{i + 4}</span></span>
            <span data-item="" className="break-words px-6 py-1 font-medium text-ink [text-wrap:pretty]" role="cell" style={wrap ? undefined : ONE_LINE}>
              {item.traitTitle}
            </span>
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
/** Statement column: its resting width, and its width when a statement does not fit on one line at full size. */
const LABEL_W = 480
const LABEL_W_WIDE = 640
/** A chart row's height for one line at `size`: the count-based height at full size, less as the type shrinks. */
const chartRowMin = (rowH: number, size: number) => Math.min(rowH, Math.round(size / 0.48))

interface ChartFit extends ListFit {
  labelW: number
}

/**
 * The label column widens when a statement does not fit on one line at full
 * size; the rows then wrap their statements and shrink together until every
 * row fits the plot area (fitList).
 */
function fitChart(rows: HTMLElement[], labels: HTMLElement[], max: number, rowH: number): ChartFit {
  const cols = (w: number) => `grid-template-columns:${w}px minmax(0,1fr)`
  const wide = measuring([...rows, ...labels], () => {
    for (const r of rows) r.style.cssText = `font-size:${max}px;${cols(LABEL_W)}`
    for (const l of labels) l.style.cssText = 'white-space:nowrap'
    return labels.some(l => l.scrollWidth > l.clientWidth)
  })
  const labelW = wide ? LABEL_W_WIDE : LABEL_W
  return { labelW, ...fitList(rows, labels, CHART_PX, max, size => `font-size:${size}px;line-height:${ROW_LEADING};min-height:${chartRowMin(rowH, size)}px;${cols(labelW)}`) }
}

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
  const font = Math.min(34, Math.max(16, Math.round(rowH * 0.48)))

  const cardRef = useRef<HTMLDivElement>(null)
  const [fit, setFit] = useState<ChartFit | null>(null)
  useLayoutEffect(() => {
    const card = cardRef.current
    if (!card) return
    return fitBeforePaint(() => fitChart(
      Array.from(card.querySelectorAll<HTMLElement>('[data-row]')),
      Array.from(card.querySelectorAll<HTMLElement>('[data-label]')),
      font,
      rowH,
    ), setFit)
  }, [ranked, rowH, font])

  const size = fit?.font ?? font
  const wrap = fit?.wrap ?? true
  const rowMin = chartRowMin(rowH, size)
  const barH = Math.max(14, Math.round(rowMin * 0.62))

  return (
    <div ref={cardRef} className="flex min-h-0 flex-col justify-center rounded-[24px] border-4 border-ink bg-card px-10 py-6 shadow-piece-xl" role="table" aria-label={t.chartLabel}>
      {ranked.map((r, i) => {
        const pct = (r.totalAllocated / max) * 100
        return (
          <div
            key={r.roundId}
            data-row=""
            role="row"
            className="grid shrink-0 items-center gap-6"
            style={{ minHeight: rowMin, fontSize: size, lineHeight: ROW_LEADING, gridTemplateColumns: `${fit?.labelW ?? LABEL_W}px minmax(0, 1fr)` }}
          >
            <span data-label="" role="cell" className="break-words py-2 font-medium text-ink [text-wrap:pretty]" style={wrap ? undefined : ONE_LINE}>
              {r.traitTitle}
            </span>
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
