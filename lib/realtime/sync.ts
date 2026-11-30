/**
 * When a realtime screen re-reads the database. Realtime only says that
 * something changed (the DB is the source of truth); these helpers decide
 * when to read again, so ~100 phones and the projector stay current
 * without hitting the shared Supabase project all at once.
 */

export interface Throttled {
  /** Asks for a call. A call already waiting absorbs this one. */
  run: () => void
  /** Drops a waiting call (on unmount). */
  cancel: () => void
}

/**
 * At most one call per burst: the first event starts the wait and the
 * events that follow join it, so a steady stream of changes still
 * refreshes on time instead of postponing it.
 *
 * `spreadMs` adds a random 0..spreadMs to each wait. Every phone in the
 * room receives the same change at the same moment; without the spread
 * they would all query the database within the same few milliseconds.
 */
export function throttle(fn: () => void, waitMs: number, spreadMs = 0, random: () => number = Math.random): Throttled {
  let timer: ReturnType<typeof setTimeout> | null = null
  return {
    run() {
      if (timer) return
      timer = setTimeout(() => {
        timer = null
        fn()
      }, waitMs + Math.floor(random() * spreadMs))
    },
    cancel() {
      if (timer) clearTimeout(timer)
      timer = null
    },
  }
}

export interface MissedChangesWatch {
  /** Pass to channel.subscribe(). */
  onStatus: (status: string) => void
  /** Removes the listener (on unmount). */
  stop: () => void
}

/**
 * Realtime delivers changes only while the socket is up. A phone that
 * locks its screen between rounds, or a laptop whose wifi drops, misses
 * every change in between and would keep showing a stale round until the
 * next one. This calls `resync` when the channel joins again after a drop
 * (realtime-js reports SUBSCRIBED on every successful re-join) and when
 * the page comes back to the foreground.
 */
export function watchForMissedChanges(resync: () => void): MissedChangesWatch {
  let joined = false
  const onVisibility = () => {
    if (document.visibilityState === 'visible') resync()
  }
  const hasDocument = typeof document !== 'undefined'
  if (hasDocument) document.addEventListener('visibilitychange', onVisibility)
  return {
    onStatus(status) {
      if (status !== 'SUBSCRIBED') return
      if (joined) resync()
      joined = true
    },
    stop() {
      if (hasDocument) document.removeEventListener('visibilitychange', onVisibility)
    },
  }
}
