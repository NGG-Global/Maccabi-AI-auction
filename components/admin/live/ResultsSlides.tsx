'use client'

import { useEffect, useRef, useState } from 'react'
import type { AllocationTraitResult } from '@/lib/game/allocation'
import { fmt } from '@/components/evening/units'
import { useReducedMotion } from '@/components/evening/useReducedMotion'

/* ── "הזוכים": version A prize board ───────────────────────────────── */

interface WinnersProps {
  /** Results in the fixed statement order. */
  results: AllocationTraitResult[]
  /** Change to replay the flip-in. */
  replayKey?: number
}

export function WinnersBoard({ results, replayKey = 0 }: WinnersProps) {
  const cols = 5
  const rows = Math.max(1, Math.ceil(results.length / cols))
  return (
    <div
      key={replayKey}
      className="grid min-h-0 gap-[22px] [perspective:1600px]"
      style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))` }}
    >
      {results.map((r, i) => {
        const names = r.winnerNames
        const shown = names.length > 3 ? [...names.slice(0, 3), `ועוד ${names.length - 3}`] : names
        const unsold = names.length === 0
        return (
          <article
            key={r.roundId}
            className="ev-flip flex min-h-0 flex-col overflow-hidden rounded-[14px] bg-paper text-ink-paper shadow-[var(--shadow-plate)] [backface-visibility:hidden]"
            style={{ animationDelay: `${i * 90}ms` }}
          >
            <div className="flex h-32 shrink-0 flex-col justify-end bg-velvet-2 px-[22px] pb-[14px] pt-3 text-ivory">
              <span className="line-clamp-2 font-display text-[38px] font-bold leading-[1.06]">{r.traitTitle}</span>
            </div>
            <div className="h-2 shrink-0 bg-vermilion" />
            <div className="flex min-h-0 flex-1 flex-col px-[22px] pt-3">
              {unsold ? (
                <span className="font-display text-[44px] font-black leading-[1.02] text-ink-soft">לא נמכרה</span>
              ) : (
                shown.map(n => <span key={n} className="font-display text-[44px] font-black leading-[1.02]">{n}</span>)
              )}
            </div>
            {!unsold && r.winningAmount !== null && (
              <span className="num mx-[22px] mb-4 mt-1.5 self-start rounded-[8px] bg-vermilion px-4 pb-1.5 pt-0.5 text-[36px] text-velvet-0">
                {fmt(r.winningAmount)}
              </span>
            )}
          </article>
        )
      })}
    </div>
  )
}

/* ── "מה הקבוצה מעריכה": version A podium + table ──────────────────── */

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

/*
 * The results slides sit in the area under the 104px slide title:
 * 1080 − 64 − 56 (stage padding) − 56 (meta row) − 22 − 104 − 22 = 756px.
 * The podium and the table share it, so every statement fits on screen
 * (the table used to overflow and hide place 10 of 10).
 */
const SLIDE_H = 756
const PODIUM_H = 340
const PODIUM_GAP = 14
const TABLE_HEAD_H = 40
const TABLE_BODY_H = SLIDE_H - PODIUM_H - PODIUM_GAP - TABLE_HEAD_H
const ROW_MAX_H = 52

const BAR_H: Record<number, number> = { 1: 136, 2: 94, 3: 62 }
const BAR_CLASS: Record<number, string> = { 1: 'bg-vermilion', 2: 'bg-ivory', 3: 'bg-bronze' }

/** Row height and text size for places 4 and on, so the whole table fits the slide. */
function tableRowSize(rows: number): { height: number; font: number } {
  const height = Math.min(ROW_MAX_H, Math.floor(TABLE_BODY_H / Math.max(1, rows)))
  return { height, font: Math.max(14, Math.min(36, Math.floor(height * 0.72))) }
}

/** Remounts on every replay, so the reveal always starts from an empty stage. */
export function ValuesSlide({ ranked, replayKey = 0 }: ValuesProps) {
  return <ValuesReveal key={replayKey} ranked={ranked} />
}

function ValuesReveal({ ranked }: { ranked: AllocationTraitResult[] }) {
  const reduce = useReducedMotion()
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
  const row = tableRowSize(tableCount)

  return (
    <div className="grid min-h-0" style={{ gridTemplateRows: `${PODIUM_H}px minmax(0,1fr)`, rowGap: PODIUM_GAP }}>
      <div className="flex items-end justify-center gap-7 border-b-[3px] border-ivory" style={{ height: PODIUM_H }}>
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
                <span className="line-clamp-2 font-display text-[40px] font-bold leading-[1.1] text-ivory">{item.traitTitle}</span>
                <span className={`font-display text-[52px] font-black leading-[1.1] ${r === 1 ? 'text-vermilion' : 'text-ivory'}`}>
                  <CountUp to={item.totalAllocated} ms={900} run={shown} />
                </span>
                <span className="text-[28px] text-ivory-dim">
                  <span className="num">{item.supporterCount}</span> {item.supporterCount === 1 ? 'משקיע' : 'משקיעים'}
                </span>
              </div>
              <div
                className={`flex self-stretch justify-center overflow-hidden rounded-t-[14px] pt-1.5 font-display text-[52px] font-black leading-none text-velvet-0 transition-[height] duration-[900ms] ease-[var(--ease-out-expo)] ${BAR_CLASS[r]}`}
                style={{ height: grown ? BAR_H[r] : 0 }}
              >
                <span className="num">{r}</span>
              </div>
            </div>
          )
        })}
      </div>
      <div className="flex min-h-0 flex-col overflow-hidden" role="table" aria-label="מקומות 4 ואילך">
        <div className="grid shrink-0 grid-cols-[110px_minmax(0,1fr)_360px_320px] items-center text-[24px] font-semibold text-ivory-mute" style={{ height: TABLE_HEAD_H }} role="row">
          <span className="px-6" role="columnheader">#</span>
          <span className="px-6" role="columnheader">פריט</span>
          <span className="px-6" role="columnheader">סה״כ השקעה</span>
          <span className="px-6" role="columnheader">מספר משקיעים</span>
        </div>
        {tableRows.map((item, i) => (
          <div
            key={item.roundId}
            role="row"
            style={{ height: row.height, fontSize: row.font }}
            className={`grid shrink-0 grid-cols-[110px_minmax(0,1fr)_360px_320px] items-center leading-none transition-[opacity,transform] duration-[450ms] ease-[var(--ease-out-expo)] ${
              i % 2 === 0 ? 'bg-[rgba(255,255,255,.035)]' : ''
            } ${stage.rows > i ? 'opacity-100' : 'translate-y-2.5 opacity-0'}`}
          >
            <span className="px-6 text-ivory-mute" role="cell"><span className="num">{i + 4}</span></span>
            <span className="truncate px-6 font-semibold text-ivory" role="cell">{item.traitTitle}</span>
            <span className="px-6 text-ivory" role="cell"><span className="num">{fmt(item.totalAllocated)}</span></span>
            <span className="px-6 text-ivory" role="cell"><span className="num">{item.supporterCount}</span></span>
          </div>
        ))}
      </div>
    </div>
  )
}

/* ── "איך חולק התקציב": every statement as a column, ranked ───────────── */

interface ChartProps {
  /** Results ranked as lib/game/allocation computes them (highest total first). */
  ranked: AllocationTraitResult[]
  replayKey?: number
}

/** Up to three lines of the statement under each column. */
const CHART_LABEL_H = 132
/** The total above each column: 40px figure plus a 12px gap. */
const CHART_VALUE_H = 52
const CHART_BASELINE = 3
const CHART_PLOT_H = SLIDE_H - CHART_LABEL_H - CHART_BASELINE - CHART_VALUE_H - 12
/** The stage width inside its 96px side padding. */
const CHART_W = 1920 - 2 * 96
/** Columns stay readable up to this many statements; past it the chart is drawn as rows. */
const MAX_COLUMNS = 12

/** Remounts on every replay, so the columns always grow from an empty baseline. */
export function BudgetChart({ ranked, replayKey = 0 }: ChartProps) {
  return <BudgetChartReveal key={replayKey} ranked={ranked} />
}

function BudgetChartReveal({ ranked }: { ranked: AllocationTraitResult[] }) {
  const reduce = useReducedMotion()
  const [grown, setGrown] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setGrown(true), reduce ? 0 : 250)
    return () => clearTimeout(t)
  }, [reduce])

  const max = Math.max(1, ...ranked.map(r => r.totalAllocated))
  if (ranked.length > MAX_COLUMNS) return <BudgetRows ranked={ranked} max={max} grown={grown} reduce={reduce} />

  const n = Math.max(1, ranked.length)
  const colW = Math.min(120, Math.floor((CHART_W / n) * 0.58))
  const valueFont = n <= 10 ? 40 : 34
  const labelFont = n <= 8 ? 30 : n <= 10 ? 27 : 24

  return (
    <ul
      className="m-0 grid h-full min-h-0 list-none p-0"
      style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}
      aria-label="סך ההשקעה בכל פריט, מהגבוה לנמוך"
    >
      {ranked.map((r, i) => {
        const h = Math.round((r.totalAllocated / max) * CHART_PLOT_H)
        const delay = reduce ? 0 : i * 80
        return (
          <li key={r.roundId} className="flex min-w-0 flex-col" aria-label={`${r.traitTitle}: ${fmt(r.totalAllocated)}`}>
            <div
              className="flex flex-col items-center justify-end border-b-ivory"
              style={{ height: SLIDE_H - CHART_LABEL_H, borderBottomWidth: CHART_BASELINE }}
            >
              <span
                className={`num font-display font-black leading-none text-ivory transition-opacity duration-500 ${grown ? 'opacity-100' : 'opacity-0'}`}
                style={{ fontSize: valueFont, transitionDelay: `${delay + 450}ms` }}
              >
                {fmt(r.totalAllocated)}
              </span>
              <div
                className="mt-3 rounded-t-[10px] bg-vermilion transition-[height] duration-[900ms] ease-[var(--ease-out-expo)]"
                style={{ width: colW, height: grown ? h : 0, transitionDelay: `${delay}ms` }}
              />
            </div>
            <span
              className="mt-[14px] line-clamp-3 px-2 text-center font-semibold leading-[1.15] text-ivory"
              style={{ fontSize: labelFont }}
            >
              {r.traitTitle}
            </span>
          </li>
        )
      })}
    </ul>
  )
}

/** The same chart as horizontal rows, for rooms with more statements than columns can hold. */
function BudgetRows({ ranked, max, grown, reduce }: { ranked: AllocationTraitResult[]; max: number; grown: boolean; reduce: boolean }) {
  const rowH = Math.min(64, Math.floor(SLIDE_H / ranked.length))
  const font = Math.max(14, Math.min(32, Math.floor(rowH * 0.6)))
  return (
    <ul className="m-0 flex min-h-0 list-none flex-col p-0" aria-label="סך ההשקעה בכל פריט, מהגבוה לנמוך">
      {ranked.map((r, i) => (
        <li
          key={r.roundId}
          className="grid items-center gap-6"
          style={{ height: rowH, fontSize: font, gridTemplateColumns: '520px minmax(0, 1fr)' }}
          aria-label={`${r.traitTitle}: ${fmt(r.totalAllocated)}`}
        >
          <span className="truncate font-semibold text-ivory">{r.traitTitle}</span>
          <span className="flex min-w-0 items-center gap-4">
            <span
              className="shrink-0 rounded-l-[8px] bg-vermilion transition-[width] duration-[900ms] ease-[var(--ease-out-expo)]"
              style={{ height: Math.max(8, Math.round(rowH * 0.6)), width: grown ? `${(r.totalAllocated / max) * 85}%` : 0, transitionDelay: `${reduce ? 0 : i * 40}ms` }}
            />
            <span className="num shrink-0 leading-none text-ivory">{fmt(r.totalAllocated)}</span>
          </span>
        </li>
      ))}
    </ul>
  )
}
