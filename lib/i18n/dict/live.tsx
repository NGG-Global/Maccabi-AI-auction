import type { ReactNode } from 'react'
import type { Dict } from '../locale'

/*
 * The projected screen of a room: the 1920×1080 stage, the facilitator
 * drawer, the overview tab, and the analytics text it shows (insights,
 * load errors). It runs in the room's language. Words every surface
 * shares (the unit, categories, close, cancel) live in common.ts.
 */

/** Text around a count: `n` is the rendered number, `count` picks the plural. */
type CountText = (n: ReactNode, count: number) => ReactNode
/** The lobby subline: the starting coins and the item count, each already wrapped in a `.num` span. */
type LobbySub = (coins: ReactNode, unit: string, items: ReactNode, itemCount: number) => ReactNode

const he = {
  networkError: 'שגיאת רשת',

  /** The page shown instead of the live screen when the room is archived. */
  archived: {
    notice: 'הסשן בארכיון ואינו ניתן להפעלה.',
    back: 'חזרה לרשימת הסשנים',
  },

  /** LiveWrapper: the bar above the stage. */
  shell: {
    navLabel: 'מסך המנחה',
    brand: 'המכירה הפומבית',
    tabStage: 'המופע בחדר',
    tabOverview: 'תמונת מצב',
    controls: 'בקרת המנחה',
    fullscreen: 'מסך מלא',
    exitFullscreen: 'יציאה ממסך מלא',
    settings: 'הגדרות',
    sessions: 'הסשנים',
  },

  /** LiveFrame's drawer and the section titles of both dashboards. */
  drawer: {
    title: 'בקרת המנחה',
    liveWindow: 'חלון ההפעלה',
    status: 'מצב',
    join: 'הצטרפות',
    items: 'פריטי המכירה',
    rehearsal: 'תרגול ואיפוס',
  },

  liveWindow: {
    liveUntil: (time: string) => `חי · עד ${time}`,
    archived: 'בארכיון',
    ended: 'הסתיים',
    inactive: 'לא פעיל',
    timeLeft: (hours: number, minutes: number) => `נשארו ${hours > 0 ? `${hours} שע׳ ו־` : ''}${minutes} דק׳`,
    extend: 'הארכה ל־12 שעות',
    activate: 'הפעלה ל־12 שעות',
    end: 'סיום',
    confirmEnd: 'אישור הסיום',
  },

  /** JoinShare: the QR card on the stage and the drawer's join controls. */
  join: {
    scanToJoin: 'סורקים ונכנסים',
    qrAlt: (url: string) => `קוד QR לקישור ${url}`,
    loadingQr: 'טוענים את הקוד…',
    copied: 'הקישור הועתק',
    copyFailed: 'ההעתקה נכשלה',
    copyLink: 'העתקת קישור ההצטרפות',
    fullscreenQr: 'קוד QR במסך מלא',
    dialogLabel: 'קוד QR להצטרפות',
  },

  reset: {
    failed: 'שגיאה באיפוס',
    resetting: 'מאפסים…',
    button: 'איפוס הסשן',
    title: 'איפוס הסשן',
    warning: 'מוחק את המשתתפים וההצעות של הסשן הזה בלבד. ההגדרות והפריטים נשמרים. אי אפשר לבטל.',
    confirm: 'אישור האיפוס',
    done: 'הסשן אופס',
  },

  /** Words both stages share: buttons, the lobby, the sold sticker. */
  stage: {
    confirm: 'אישור',
    closing: 'סוגרים…',
    opening: 'פותחים…',
    lobbyHeadline: 'המכירה נפתחת',
    lobbySub: ((coins, unit, items) => <>{coins} {unit} לכל אחד, {items} פריטים. מה שווה לכם יותר?</>) as LobbySub,
    joined: 'נכנסו',
    /** The meta row's head count. */
    participants: (n => <>{n} משתתפים</>) as CountText,
    sold: 'נמכר',
    unsold: 'לא נמכרה',
  },

  /** ParticipantWall: one token per participant. */
  wall: {
    empty: 'עדיין לא נכנס אף אחד. הקוד משמאל פתוח.',
    label: 'משתתפים',
    sent: 'שלח',
    notSent: 'טרם שלח',
  },

  /** BidLadder: the latest bids card. */
  ladder: {
    title: 'הצעות אחרונות',
    empty: 'עדיין אין הצעות. הטלפונים פתוחים.',
    you: 'אתם',
  },

  /** LotQueue: the row of item cards under the auction stage. */
  queue: {
    label: 'פריטי המכירה',
    soldFor: (price: string) => `נמכר · ${price}`,
    unsold: 'לא נמכרה',
    live: 'עכשיו על הבמה',
    waiting: 'ממתין',
  },

  /** TraitQueue: the drawer's drag-to-reorder list. */
  traitQueue: {
    title: 'סדר הפריטים הבאים',
    left: (n: number) => `${n} נותרו`,
    allSold: 'כל הפריטים נמכרו',
    sold: 'נמכרו',
    next: 'הבא',
    drag: 'גרירה לסידור מחדש',
  },

  /** AuctionDashboard: one item per round. */
  auction: {
    closeFailed: 'שגיאה בסגירת הסבב',
    closeQuestion: 'לסגור את הסבב? ההצעה הגבוהה תזכה.',
    closeRound: 'סגירת הסבב',
    openNext: 'פתיחת הפריט הבא',
    allSold: 'כל הפריטים נמכרו',
    roundOpen: 'סבב פתוח',
    roundClosed: 'הסבב נסגר',
    waiting: 'ממתינים',
    drawerCounts: (people: number, bids: number) => `${people} משתתפים · ${bids} הצעות`,
    openRoundFor: (title: string) => `פתיחת סבב: ${title}`,
    noItems: 'אין פריטים לפתיחה',
    lobbyNote: 'סורקים את הקוד, נרשמים בשם, וממתינים לפתיחת הפריט הראשון.',
    openRound: 'פתיחת סבב',
    /** The words beside the price token. */
    priceUnsold: 'הפריט נשאר ללא הצעות',
    priceSold: 'מחיר הסגירה',
    priceOvertime: 'הזמן נגמר · ממתינים לסגירת הסבב',
    priceOpen: 'ההצעה הגבוהה',
    leading: 'בראש המכירה',
    leadingTie: 'בראש המכירה · הגיע לסכום ראשון',
    /** The line under "sold" on the sticker. */
    soldTo: (name: string) => `ל${name}`,
    cueOnce: 'פעם ראשונה',
    cueTwice: 'פעם שנייה',
    /** Read out by screen readers when an item is sold. */
    soldAnnouncement: (name: string, price: string, unit: string) => `נמכר ל${name} במחיר ${price} ${unit}`,
  },

  /** AllocationDashboard: every item open at once. */
  allocation: {
    slides: {
      winners: 'הזוכים',
      values: 'מה הקבוצה מעריכה',
      chart: 'סך ההשקעה בכל פריט',
    },
    slidesLabel: 'שקפי התוצאות',
    closeFailed: 'שגיאה בסגירת המכירה',
    saleOpen: 'המכירה פתוחה',
    saleClosed: 'המכירה נסגרה',
    waitingToOpen: 'ממתינים לפתיחה',
    /** `sent` is a number, or a dash before the sale opens. */
    drawerCounts: (people: number, sent: string) => `${people} משתתפים · ${sent} שלחו`,
    replay: 'הפעלת החשיפה מחדש',
    resetToRerun: 'למכירה חוזרת יש לאפס את הסשן.',
    waitingNote: 'כשכולם בפנים, פותחים את המכירה. כל הפריטים ייפתחו יחד.',
    openSale: 'פתיחת המכירה',
    openHeadline: 'המכירה פתוחה',
    /** After the big count: "of 30 sent". `total` is already wrapped in a `.num` span. */
    sentOf: (total: ReactNode): ReactNode => <>מתוך {total} שלחו</>,
    openNote: 'אפשר לסגור גם לפני שכולם שלחו. מי שלא שלח לא נכלל בחישוב.',
    closeQuestion: 'לסגור את המכירה? מי שלא שלח לא נכלל.',
    closeSale: 'סגירת המכירה',
  },

  /** ResultsSlides: the allocation results. */
  results: {
    more: (n: number) => `ועוד ${n}`,
    unsold: 'לא נמכרה',
    investors: (n: number): string => (n === 1 ? 'משקיע' : 'משקיעים'),
    tableLabel: 'מקומות 4 ואילך',
    colItem: 'פריט',
    colTotal: 'סה״כ השקעה',
    colInvestors: 'מספר משקיעים',
    chartLabel: 'סך ההשקעה בכל פריט',
  },

  /** AnalyticsDashboard: the facilitator's overview tab. */
  overview: {
    loadError: 'שגיאה בטעינת הנתונים',
    connectionError: 'שגיאת חיבור. מנסים להתחבר מחדש…',
    connectionLost: 'החיבור החי נותק זמנית. מנסים להתחבר מחדש…',
    waiting: 'ממתין',
    waitingNextRound: 'ממתינים לסבב הבא',
    registered: (n => <>{n} משתתפים רשומים</>) as CountText,
    roundOpen: 'סבב פתוח',
    roundClosed: 'הסבב נסגר',
    participation: 'השתתפות',
    highestBid: 'הצעה גבוהה',
    averageBid: 'ממוצע הצעות',
    median: 'חציון',
    winner: 'הזוכה',
    ofBidders: (n => <>מתוך {n} מציעים</>) as CountText,
    tieRule: 'שוויון: זוכה מי שהציע את הסכום ראשון',
    closedNoBids: 'הסבב נסגר ללא הצעות',
    noBidsInRound: 'לא הוגשו הצעות בסבב זה',
    waitingRoundOpen: 'ממתינים לפתיחת הסבב',
    discussionPoint: 'נקודה לדיון',
    groupBudget: 'תקציב קבוצתי',
    groupRemaining: 'נותר לקבוצה',
    coinsInvested: 'מטבעות שהושקעו',
    averageBalance: 'יתרה ממוצעת',
    startingBudget: 'תקציב התחלתי',
    resultsByItem: 'תוצאות לפי פריט',
    completedRounds: 'סבבים שהסתיימו',
    sessionInsights: 'תובנות מהסשן',
    // The live bids list
    waitingFirstBids: 'ממתינים להצעות הראשונות',
    latestBids: 'הצעות אחרונות',
    bidders: (n => <>{n} מציעים</>) as CountText,
    // Round cards
    trendFlat: 'ללא שינוי',
    trendUp: 'עלייה',
    trendDown: 'ירידה',
    sharedWin: 'שוויון · זכייה משותפת',
    noWinner: 'אין זוכה',
    /** `pct` is the rendered percentage. */
    participationRate: (pct: ReactNode): ReactNode => <>{pct} השתתפות</>,
    average: 'ממוצע',
    // Categories
    categories: 'קטגוריות',
    /** Statements without a category (lib/game/analytics OTHER_CATEGORY). */
    otherCategory: 'אחר',
    itemCount: (n: number) => `${n} פריטים`,
    roundCount: (n: number) => `${n} סבבים`,
    avgParticipation: (pct: number) => `השתתפות ממוצעת ${pct}%`,
    avgWinningBid: (amount: string) => `ממוצע זכייה ${amount}`,
    // Budget
    budget: 'תקציב',
    remaining: 'נותר',
    invested: 'הושקע',
    budgetUsed: 'ניצול תקציב',
    byRound: 'לפי סבב',
    // Allocation overview
    saleOpen: 'המכירה פתוחה',
    saleClosed: 'המכירה נסגרה',
    waitingSaleOpen: 'ממתינים לפתיחת המכירה',
    allocationAllItems: 'חלוקת תקציב · כל הפריטים יחד',
    amountsHidden: 'הסכומים מוסתרים עד סגירת המכירה.',
    registeredParticipants: 'משתתפים רשומים',
    savedAllocation: 'שמרו חלוקה',
    coinsAllocated: 'מטבעות שהוקצו',
    averagePerParticipant: 'ממוצע למשתתף',
  },

  /** useAdminRealtimeAnalytics: load errors, with the database message after them. */
  loadErrors: {
    participants: (m: string) => `שגיאה בטעינת משתתפים: ${m}`,
    bids: (m: string) => `שגיאה בטעינת הצעות: ${m}`,
    roundBids: (m: string) => `שגיאה בטעינת הצעות סבבים: ${m}`,
    allocation: (m: string) => `שגיאה בטעינת החלוקה: ${m}`,
    currentRound: (m: string) => `שגיאה בטעינת סבב נוכחי: ${m}`,
    closedRounds: (m: string) => `שגיאה בטעינת סבבים סגורים: ${m}`,
    resync: 'שגיאה בסנכרון נתונים לאחר ניתוק',
  },

  /** lib/game/analytics: facilitation insights. Amounts arrive already formatted. */
  insights: {
    /** How the current round's item is named in a discussion point. */
    subject: (title: string | null) => title ?? 'תכונה זו',
    discussion: {
      lowParticipation: (count: number, title: string) => `רק ${count} משתתפים הציעו הצעה על ${title}. שווה לשאול — מה מנע מאחרים להצטרף?`,
      limited: (title: string) => `ההשתתפות ב${title} היתה מוגבלת, וההצעות לא גבוהות במיוחד — ייתכן שהקבוצה אינה רואה בתכונה זו עדיפות גבוהה כרגע.`,
      wideShallow: (title: string) => `רבים מהמשתתפים בחרו להגיש הצעה על ${title}, אך ההצעות נמוכות — ייתכן שהתכונה נתפסת כחשובה, אך לא כדחופה מאוד.`,
      focused: (title: string) => `מספר קטן של משתתפים השקיעו מאוד ב${title} — קבוצה ממוקדת שרואה בתכונה זו ערך גבוה במיוחד עבורם.`,
      spread: (title: string) => `פערים ניכרים בין ההצעות על ${title} — יש בקבוצה תפיסות שונות מאוד לגבי הערך של תכונה זו.`,
      highTotal: (total: string, title: string) => `סה"כ ${total} מטבעות הופנו ל${title} — הקבוצה מייחסת לתכונה זו ערך גבוה מאוד.`,
      healthy: (rate: number, title: string) => `${rate}% מהמשתתפים הגישו הצעה על ${title} — מעורבות טובה, ומעניין לבחון מה מניע את הפערים בין ההצעות.`,
    },
    auction: {
      topItem: (title: string, amount: string) => `התכונה המוערכת ביותר היא "${title}" — זכייה בהצעה של ${amount} מטבעות.`,
      mostParticipated: (title: string, rate: number) => `הסבב עם ההשתתפות הגבוהה ביותר היה "${title}" — ${rate}% מהמשתתפים הגישו הצעה.`,
      trendUp: (diff: number) => `מגמת מעורבות עולה — ההשתתפות גדלה בממוצע ב-${diff}% בין המחצית הראשונה למחצית השנייה של המשחק.`,
      trendDown: (diff: number) => `מגמת מעורבות יורדת — ההשתתפות ירדה בממוצע ב-${diff}% בין המחצית הראשונה למחצית השנייה של המשחק.`,
      trendSteady: 'המעורבות נשמרה יציבה לאורך המשחק — ממוצע השתתפות דומה בין המחצית הראשונה לשנייה.',
      topCategory: (category: string, amount: string, rounds: number) => `הקטגוריה עם ההשקעה הגבוהה ביותר היא "${category}" — סה"כ ${amount} מטבעות הושקעו ב-${rounds} סבבים.`,
      budget: (pct: number, spent: string, total: string) => `בסך הכל הוצאה הקבוצה ${pct}% מהתקציב המשותף — ${spent} מתוך ${total} מטבעות.`,
    },
    allocation: {
      topItem: (title: string, amount: string, share: number) => `הכישור שקיבל את ההשקעה הגבוהה ביותר הוא "${title}" — ${amount} מטבעות, ${share}% מכלל המטבעות שהוקצו.`,
      broadest: (title: string, rate: number) => `"${title}" קיבל את התמיכה הרחבה ביותר — ${rate}% מהמשתתפים השקיעו בו.`,
      oneTie: (title: string, count: number) => `"${title}" הסתיים בשוויון — ${count} משתתפים הקצו את אותו סכום גבוה וזכו בו יחד.`,
      manyTies: (n: number) => `${n} כישורים הסתיימו בשוויון וזכייה משותפת — סימן לכך שיש בקבוצה כמה אנשים עם אותו סדר עדיפויות.`,
      lowest: (title: string, amount: string) => `"${title}" קיבל את ההשקעה הנמוכה ביותר (${amount} מטבעות) — שווה לשאול מה הוביל את הקבוצה לוותר עליו.`,
      topCategory: (category: string, amount: string, items: number) => `הקטגוריה שקיבלה את ההשקעה הגבוהה ביותר היא "${category}" — ${amount} מטבעות על פני ${items} כישורים.`,
      budget: (pct: number, spent: string, total: string) => `בסך הכל הקצתה הקבוצה ${pct}% מהתקציב המשותף — ${spent} מתוך ${total} מטבעות.`,
    },
  },
}

export type LiveDict = typeof he

const plural = (n: number, one: string, many: string) => (n === 1 ? one : many)

const en: LiveDict = {
  networkError: 'Network error',

  archived: {
    notice: 'This session is archived and cannot go live.',
    back: 'Back to sessions',
  },

  shell: {
    navLabel: 'Facilitator screen',
    brand: 'The auction',
    tabStage: 'Stage',
    tabOverview: 'Overview',
    controls: 'Facilitator controls',
    fullscreen: 'Full screen',
    exitFullscreen: 'Exit full screen',
    settings: 'Settings',
    sessions: 'Sessions',
  },

  drawer: {
    title: 'Facilitator controls',
    liveWindow: 'Live window',
    status: 'Status',
    join: 'Joining',
    items: 'Items for sale',
    rehearsal: 'Rehearsal and reset',
  },

  liveWindow: {
    liveUntil: time => `Live · until ${time}`,
    archived: 'Archived',
    ended: 'Ended',
    inactive: 'Not live',
    timeLeft: (hours, minutes) => `${hours > 0 ? `${hours} h ` : ''}${minutes} min left`,
    extend: 'Extend to 12 hours',
    activate: 'Go live for 12 hours',
    end: 'End',
    confirmEnd: 'Confirm end',
  },

  join: {
    scanToJoin: 'Scan to join',
    qrAlt: url => `QR code for ${url}`,
    loadingQr: 'Loading the code…',
    copied: 'Link copied',
    copyFailed: 'Copy failed',
    copyLink: 'Copy join link',
    fullscreenQr: 'Full-screen QR code',
    dialogLabel: 'QR code to join',
  },

  reset: {
    failed: 'Reset failed',
    resetting: 'Resetting…',
    button: 'Reset session',
    title: 'Reset session',
    warning: "Deletes this session's participants and bids only. Settings and items are kept. This cannot be undone.",
    confirm: 'Confirm reset',
    done: 'The session was reset',
  },

  stage: {
    confirm: 'Confirm',
    closing: 'Closing…',
    opening: 'Opening…',
    lobbyHeadline: 'Opening soon',
    lobbySub: (coins, unit, items, itemCount) => <>{coins} {unit} each, {items} {plural(itemCount, 'item', 'items')}. What is worth more to you?</>,
    joined: 'joined',
    participants: (n, count) => <>{n} {plural(count, 'participant', 'participants')}</>,
    sold: 'Sold',
    unsold: 'Unsold',
  },

  wall: {
    // The QR card sits at the end side: on the right in English.
    empty: 'No one has joined yet. Scan the code on the right.',
    label: 'Participants',
    sent: 'Sent',
    notSent: 'Not sent yet',
  },

  ladder: {
    title: 'Latest bids',
    empty: 'No bids yet. Phones are open for bidding.',
    you: 'you',
  },

  queue: {
    label: 'Items for sale',
    soldFor: price => `Sold · ${price}`,
    unsold: 'Unsold',
    live: 'Now on stage',
    waiting: 'Waiting',
  },

  traitQueue: {
    title: 'Order of upcoming items',
    left: n => `${n} left`,
    allSold: 'All items sold',
    sold: 'Sold',
    next: 'Next',
    drag: 'Drag to reorder',
  },

  auction: {
    closeFailed: 'Could not close the round',
    closeQuestion: 'Close the round? The highest bid wins.',
    closeRound: 'Close round',
    openNext: 'Open next item',
    allSold: 'All items sold',
    roundOpen: 'Round open',
    roundClosed: 'Round closed',
    waiting: 'Waiting',
    drawerCounts: (people, bids) => `${people} ${plural(people, 'participant', 'participants')} · ${bids} ${plural(bids, 'bid', 'bids')}`,
    openRoundFor: title => `Open round: ${title}`,
    noItems: 'No items to open',
    lobbyNote: 'Scan the code, enter your name and wait for the first item to open.',
    openRound: 'Open round',
    priceUnsold: 'No bids on this item',
    priceSold: 'Final price',
    priceOvertime: 'Time is up · waiting for the round to close',
    priceOpen: 'Highest bid',
    leading: 'In the lead',
    leadingTie: 'In the lead · reached it first',
    soldTo: name => `to ${name}`,
    cueOnce: 'Going once',
    cueTwice: 'Going twice',
    soldAnnouncement: (name, price, unit) => `Sold to ${name} for ${price} ${unit}`,
  },

  allocation: {
    slides: {
      winners: 'Winners',
      values: 'What the group values',
      chart: 'Total invested per item',
    },
    slidesLabel: 'Results slides',
    closeFailed: 'Could not close the sale',
    saleOpen: 'Sale open',
    saleClosed: 'Sale closed',
    waitingToOpen: 'Waiting to open',
    drawerCounts: (people, sent) => `${people} ${plural(people, 'participant', 'participants')} · ${sent} sent`,
    replay: 'Replay the reveal',
    resetToRerun: 'To run the sale again, reset the session.',
    waitingNote: 'Once everyone is in, open the sale. All items open together.',
    openSale: 'Open the sale',
    openHeadline: 'The sale is open',
    sentOf: total => <>of {total} sent</>,
    openNote: "You can close before everyone has sent. Anyone who hasn't sent is not counted.",
    closeQuestion: "Close the sale? Anyone who hasn't sent is not counted.",
    closeSale: 'Close the sale',
  },

  results: {
    more: n => `+${n} more`,
    unsold: 'Unsold',
    investors: n => plural(n, 'investor', 'investors'),
    tableLabel: 'Places 4 and below',
    colItem: 'Item',
    colTotal: 'Total invested',
    colInvestors: 'Number of investors',
    chartLabel: 'Total invested per item',
  },

  overview: {
    loadError: 'Could not load the data',
    connectionError: 'Connection error. Reconnecting…',
    connectionLost: 'The live connection dropped. Reconnecting…',
    waiting: 'Waiting',
    waitingNextRound: 'Waiting for the next round',
    registered: (n, count) => <>{n} registered {plural(count, 'participant', 'participants')}</>,
    roundOpen: 'Round open',
    roundClosed: 'Round closed',
    participation: 'Participation',
    highestBid: 'Highest bid',
    averageBid: 'Average bid',
    median: 'Median',
    winner: 'Winner',
    ofBidders: (n, count) => <>out of {n} {plural(count, 'bidder', 'bidders')}</>,
    tieRule: 'Tie: the first to reach the amount wins',
    closedNoBids: 'The round closed with no bids',
    noBidsInRound: 'No bids were placed in this round',
    waitingRoundOpen: 'Waiting for the round to open',
    discussionPoint: 'Discussion point',
    groupBudget: 'Group budget',
    groupRemaining: 'Left for the group',
    coinsInvested: 'Coins invested',
    averageBalance: 'Average balance',
    startingBudget: 'Starting budget',
    resultsByItem: 'Results by item',
    completedRounds: 'Completed rounds',
    sessionInsights: 'Session insights',
    waitingFirstBids: 'Waiting for the first bids',
    latestBids: 'Latest bids',
    bidders: (n, count) => <>{n} {plural(count, 'bidder', 'bidders')}</>,
    trendFlat: 'No change',
    trendUp: 'Up',
    trendDown: 'Down',
    sharedWin: 'Tie · shared win',
    noWinner: 'No winner',
    participationRate: pct => <>{pct} participation</>,
    average: 'Average',
    categories: 'Categories',
    otherCategory: 'Other',
    itemCount: n => `${n} ${plural(n, 'item', 'items')}`,
    roundCount: n => `${n} ${plural(n, 'round', 'rounds')}`,
    avgParticipation: pct => `Average participation ${pct}%`,
    avgWinningBid: amount => `Average winning bid ${amount}`,
    budget: 'Budget',
    remaining: 'Remaining',
    invested: 'Invested',
    budgetUsed: 'Budget used',
    byRound: 'By round',
    saleOpen: 'The sale is open',
    saleClosed: 'The sale is closed',
    waitingSaleOpen: 'Waiting for the sale to open',
    allocationAllItems: 'Budget allocation · all items at once',
    amountsHidden: 'Amounts stay hidden until the sale closes.',
    registeredParticipants: 'Registered participants',
    savedAllocation: 'Saved an allocation',
    coinsAllocated: 'Coins allocated',
    averagePerParticipant: 'Average per participant',
  },

  loadErrors: {
    participants: m => `Could not load participants: ${m}`,
    bids: m => `Could not load bids: ${m}`,
    roundBids: m => `Could not load the rounds' bids: ${m}`,
    allocation: m => `Could not load the allocation: ${m}`,
    currentRound: m => `Could not load the current round: ${m}`,
    closedRounds: m => `Could not load the closed rounds: ${m}`,
    resync: 'Could not sync the data after a disconnect',
  },

  insights: {
    subject: title => (title ? `"${title}"` : 'this item'),
    discussion: {
      lowParticipation: (count, title) => `Only ${count} ${plural(count, 'participant', 'participants')} bid on ${title}. Worth asking: what kept the others from joining in?`,
      limited: title => `Participation in ${title} was limited and the bids were not particularly high. The group may not see it as a priority right now.`,
      wideShallow: title => `Many participants bid on ${title}, but the bids were low. The group may see it as important, though not urgent.`,
      focused: title => `A small number of participants invested heavily in ${title}: a focused group that places particular value on it.`,
      spread: title => `The bids on ${title} vary widely. The group holds very different views of its value.`,
      highTotal: (total, title) => `A total of ${total} coins went to ${title}. The group places very high value on it.`,
      healthy: (rate, title) => `${rate}% of participants bid on ${title}. Good engagement; worth exploring what drives the gaps between the bids.`,
    },
    auction: {
      topItem: (title, amount) => `The most valued item is "${title}", won with a bid of ${amount} coins.`,
      mostParticipated: (title, rate) => `The round with the highest participation was "${title}": ${rate}% of participants placed a bid.`,
      trendUp: diff => `Engagement is rising: participation grew by ${diff}% on average between the first and second halves of the game.`,
      trendDown: diff => `Engagement is falling: participation dropped by ${diff}% on average between the first and second halves of the game.`,
      trendSteady: 'Engagement held steady throughout the game, with similar average participation in both halves.',
      topCategory: (category, amount, rounds) => `The category with the highest investment is "${category}": ${amount} coins in total across ${rounds} ${plural(rounds, 'round', 'rounds')}.`,
      budget: (pct, spent, total) => `Overall, the group spent ${pct}% of its combined budget: ${spent} of ${total} coins.`,
    },
    allocation: {
      topItem: (title, amount, share) => `The item with the highest investment is "${title}": ${amount} coins, ${share}% of all coins allocated.`,
      broadest: (title, rate) => `"${title}" had the broadest support: ${rate}% of participants invested in it.`,
      oneTie: (title, count) => `"${title}" ended in a tie: ${count} participants allocated the same top amount and share the win.`,
      manyTies: n => `${n} items ended in a tie with a shared win, a sign that several people in the group share the same priorities.`,
      lowest: (title, amount) => `"${title}" received the lowest investment (${amount} coins). Worth asking what led the group to pass on it.`,
      topCategory: (category, amount, items) => `The category with the highest investment is "${category}": ${amount} coins across ${items} ${plural(items, 'item', 'items')}.`,
      budget: (pct, spent, total) => `Overall, the group allocated ${pct}% of its combined budget: ${spent} of ${total} coins.`,
    },
  },
}

export const liveDict: Dict<LiveDict> = { he, en }
