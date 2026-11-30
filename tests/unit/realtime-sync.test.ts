import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { throttle, watchForMissedChanges } from '@/lib/realtime/sync'

describe('throttle', () => {
  beforeEach(() => { vi.useFakeTimers() })
  afterEach(() => { vi.useRealTimers() })

  it('coalesces a burst into one call after the wait', () => {
    const fn = vi.fn()
    const t = throttle(fn, 250)
    for (let i = 0; i < 100; i++) t.run()
    vi.advanceTimersByTime(249)
    expect(fn).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(fn).toHaveBeenCalledTimes(1)
  })

  it('does not let a steady stream postpone the call', () => {
    const fn = vi.fn()
    const t = throttle(fn, 250)
    for (let ms = 0; ms < 1000; ms += 50) { t.run(); vi.advanceTimersByTime(50) }
    expect(fn).toHaveBeenCalledTimes(4)
  })

  it('adds the random spread to the wait', () => {
    const fn = vi.fn()
    const t = throttle(fn, 200, 600, () => 0.5)
    t.run()
    vi.advanceTimersByTime(499)
    expect(fn).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(fn).toHaveBeenCalledTimes(1)
  })

  it('cancel drops the waiting call and allows a new one', () => {
    const fn = vi.fn()
    const t = throttle(fn, 100)
    t.run()
    t.cancel()
    vi.advanceTimersByTime(500)
    expect(fn).not.toHaveBeenCalled()
    t.run()
    vi.advanceTimersByTime(100)
    expect(fn).toHaveBeenCalledTimes(1)
  })
})

describe('watchForMissedChanges', () => {
  it('resyncs on a re-join, not on the first join or other statuses', () => {
    const resync = vi.fn()
    const w = watchForMissedChanges(resync)
    w.onStatus('SUBSCRIBED')
    expect(resync).not.toHaveBeenCalled()
    w.onStatus('CHANNEL_ERROR')
    w.onStatus('TIMED_OUT')
    expect(resync).not.toHaveBeenCalled()
    w.onStatus('SUBSCRIBED')
    expect(resync).toHaveBeenCalledTimes(1)
    w.stop()
  })
})
