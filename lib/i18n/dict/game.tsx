import type { Dict } from '../locale'

/*
 * The components/game primitives (LotTicket, WalletBar, CountdownLine,
 * the loading screens). They are rendered on the phones and on the
 * projected screen, so their words live apart from the phone text.
 */

const he = {
  /** LotTicket tab: "פריט 03", "פריט 3 מתוך 12". */
  lot: 'פריט',
  /** "מתוך 12" (LotTicket), "מתוך 1,000" (WalletBar). */
  of: 'מתוך',
  countdown: {
    closed: 'נסגר',
    overtime: 'הזמן נגמר · ממתינים לסגירת הסבב',
    roundTime: 'הזמן בסבב',
  },
  loading: 'טוען',
}

export type GameDict = typeof he

const en: GameDict = {
  lot: 'Item',
  of: 'of',
  countdown: {
    closed: 'Closed',
    overtime: 'Time is up · waiting for the round to close',
    roundTime: 'Round time',
  },
  loading: 'Loading',
}

export const gameDict: Dict<GameDict> = { he, en }
