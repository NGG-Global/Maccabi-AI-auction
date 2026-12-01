'use client'

import type { RoundTimer } from '@/lib/hooks/useRoundTimer'
import { useT } from '@/lib/i18n/client'
import { gameDict } from '@/lib/i18n/dict/game'

interface Props {
  timer: RoundTimer
  roundSeconds: number | null
  /** The round is closed: the fill is empty and the time reads "Closed". */
  closed?: boolean
  /** Projector sizes (default) or compact phone sizes. */
  size?: 'projector' | 'phone'
}

/**
 * A white outlined track with a tomato-to-sunflower fill that shrinks over
 * the round's seconds. Closing always stays manual: at 0 the line waits.
 * The fill is anchored to the start edge (right in Hebrew, left in
 * English) and empties from the end; `.fuse i` in globals.css is written
 * for right to left, so the inline-start anchor and the LTR gradient
 * mirror it here.
 */
export default function CountdownLine({ timer, roundSeconds, closed = false, size = 'projector' }: Props) {
  const t = useT(gameDict).countdown
  const hasCountdown = roundSeconds !== null && roundSeconds > 0
  const pct = closed ? 0 : !hasCountdown ? 100 : Math.max(0, Math.min(100, ((timer.remainingSeconds ?? 0) / roundSeconds) * 100))
  const label = closed ? t.closed : hasCountdown ? (timer.overtime ? t.overtime : t.roundTime) : t.roundTime
  const time = closed ? null : hasCountdown ? (timer.overtime ? null : timer.remaining) : timer.elapsed
  const big = size === 'projector'
  return (
    <div>
      <div className={`fuse ${big ? 'mt-[18px]' : 'fuse-sm mt-2'}`} aria-hidden="true">
        <i
          className="start-0 end-auto ltr:bg-[linear-gradient(90deg,var(--color-sun),var(--color-tomato))]"
          style={{ width: `${pct}%` }}
        />
      </div>
      <div className={`flex items-center justify-between ${big ? 'mt-[14px] text-[24px]' : 'mt-2 text-[14px]'} text-ink-2`}>
        <span className={closed ? 'font-bold text-ink' : ''}>{label}</span>
        {time && <span className={`num text-ink ${big ? 'text-[30px]' : 'text-[18px]'}`}>{time}</span>}
      </div>
    </div>
  )
}
