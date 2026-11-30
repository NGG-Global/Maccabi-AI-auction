# Performance audit (30.11.2026)

Goal: a smooth live event with ~100 phones and one projected screen per room,
on the shared NGG Supabase project. Scope: the phones (`app/play`), the
projected screen (`components/admin/live`), the route handlers, the database
access paths and what a phone downloads.

## Changed

| Area | Finding | Change |
|---|---|---|
| Phones and projector | A phone that locks its screen, or a laptop whose Wi-Fi drops, misses every realtime change in between. Nothing re-read the state, so the screen stayed on the old round until the next change. | `lib/realtime/sync.ts` `watchForMissedChanges`: re-read when the channel re-joins after a drop (realtime-js reports `SUBSCRIBED` again on every re-join) and when the page becomes visible. Used by both phone screens and both dashboards; the analytics hook re-reads on re-join. |
| Projector | The participant list was re-fetched in full on every participant event, unthrottled. A room scanning the QR together, and closing an allocation (every wallet updates), each sent ~100 events and ~100 full-list queries from one laptop. The auction dashboard also re-read the round and the traits on every event. | Participant list at most once per 400 ms burst; round 150 ms; traits 250 ms (`throttle`). |
| Phones | Every phone gets the same change at the same moment, and each throttle fired after a fixed delay, so ~100 phones hit the database in the same few milliseconds (round stats on each bid; a full reload on open and close). | Random spread on each phone's wait: stats 300–700 ms (was 500), round state 200–700 ms (was 300), allocation reload 200–800 ms (was 300). Same average delay, the burst spread over ~0.5 s. |
| Phones | Two font families were preloaded on every page (~81 KB). Heebo is only a fallback for glyphs Fredoka lacks. | Heebo `preload: false`: phones download ~38 KB of fonts; Heebo loads only if a page needs it. |
| Route handlers | A new service-role Supabase client (auth, realtime and REST clients) was built for every bid, send and join. | One reused client per server instance, with no session storage or token refresh (`lib/supabase/server.ts`). |
| Queries | The dashboards' bids reads were scoped by round only. | Also scoped by `room_id`, per CLAUDE.md. |

Already in place and kept: one RPC per bid / send / join; `get_round_stats`
instead of downloading the room on each bid; throttled bid refreshes on the
dashboards and in the analytics hook; indexes for every query path (bids by
round and amount, by participant and round, by room; rounds by room and
status; participants by room); `using (true)` read policies, which keep
realtime authorisation cheap; a single browser Supabase client.

## Measured

- Fonts preloaded per phone page: 4 files / ~81 KB → 2 files / ~38 KB.
- JavaScript on `/play`: ~190 KB gzipped, almost all React/Next and
  `supabase-js`; the game screens are a separate chunk. Nothing cheap to cut.
- With the database unreachable, `supabase-js` retries a read three times
  (about 7 s) before the phone shows its error screen. Useful on unstable hall
  Wi-Fi; no change.

## Not changed (recommendations)

- **Realtime fan-out in auction mode.** Every bid is a `postgres_changes`
  event delivered to every phone in the room, and each phone then calls
  `get_round_stats`. At peak bidding that is up to ~100 small RPCs per burst.
  The spread above smooths it; the structural fix is to broadcast the round
  stats once from the server (Supabase Broadcast) so phones need no query.
  Worth doing only if auction mode stays in use (see the simplification
  proposal).
- **Analytics view ("תמונת מצב").** Once opened it stays mounted and repeats
  the dashboard's queries for the rest of the event. Open it only when needed,
  or unmount it when the tab is left.
- **Lint.** `npm run lint` still reports the pre-existing error and two
  warnings in `lib/hooks/useAdminRealtimeAnalytics.ts`.

## Verification

- `npm run typecheck`, `npm test` (32 unit tests, 5 new for `lib/realtime/sync.ts`)
  and `npm run build` pass.
- Production build smoke test at 390 px: `/`, `/join`, `/play` load with no
  page errors; only the two Fredoka files are requested.
- Not verified here: the realtime flow against Supabase (no backend in this
  environment). Run the pre-event checklist, including the new section 7א
  (locked phone, dropped laptop connection), with real phones before an event.
