import type { ReactNode } from 'react'
import type { Dict } from '../locale'
import type { RoomStatus, TraitCategory } from '@/lib/types'

/*
 * The participant's phone: the join page, the play screens (auction and
 * allocation) and the end-of-game profile. Words every surface shares
 * (the unit, categories, network error) live in common.ts.
 */

/** The phone's full-screen errors, held as keys so they render in the room's language. */
export type PlayErrorKey =
  | 'noSession'
  | 'loadFailed'
  | 'roomNotFound'
  | 'noParticipant'
  | 'participantGone'
  | 'profileRoomNotFound'
  | 'profileNoParticipant'
  | 'profileParticipantNotFound'
  | 'unexpected'

/** The profile's summary of where a participant put their coins. */
export interface Archetype {
  title: string
  desc: string
  /** The letter on the profile token. */
  mark: string
}

/** Text around a count: `n` is the rendered number, `count` picks the plural. */
type CountText = (n: ReactNode, count: number) => ReactNode

const he = {
  join: {
    // Shown before any room is known, so the page prints both languages.
    missingSlug: 'קוד הסשן חסר. סרקו את קוד ה־QR מחדש.',
    serverConfig: 'שגיאת הגדרות שרת.',
    roomNotFound: 'הסשן לא נמצא. בדקו את קוד ה־QR.',
    notLive: {
      draft: 'הסשן עדיין לא הופעל. המתינו שהמנחה יפעיל אותו ונסו שוב.',
      active: 'חלון ההפעלה של הסשן הסתיים. המנחה יכול להפעיל אותו מחדש.',
      ended: 'המכירה בסשן הזה הסתיימה. תודה על ההשתתפות.',
      archived: 'הסשן הועבר לארכיון ואינו פעיל.',
    } as Record<RoomStatus, string>,
    registerFailed: 'שגיאה בהרשמה',
    alreadyJoined: 'כבר נרשמתם מהטלפון הזה. חזרה למכירה',
    nameLabel: 'השם שלכם',
    namePlaceholder: 'כפי שיופיע על המסך',
    joining: 'נרשמים…',
    joinAnotherName: 'הרשמה בשם אחר',
    joinCta: 'כניסה למכירה',
  },

  // The phone frame (PlayShell)
  errorTitle: 'משהו השתבש',
  backToStart: 'חזרה לדף הכניסה',
  roomPaused: 'הסשן אינו פעיל כרגע. המתינו שהמנחה יפעיל אותו.',
  errors: {
    noSession: 'לא נמצא סשן. סרקו את קוד ה־QR מחדש.',
    loadFailed: 'שגיאה בטעינת הנתונים. רעננו את הדף.',
    roomNotFound: 'הסשן לא נמצא. סרקו את קוד ה־QR מחדש.',
    noParticipant: 'לא נמצאו פרטי משתתף לסשן זה. סרקו את קוד ה־QR והירשמו.',
    participantGone: 'המשתתף לא נמצא (ייתכן שהסשן אופס). סרקו את קוד ה־QR והירשמו מחדש.',
    profileRoomNotFound: 'הסשן לא נמצא.',
    profileNoParticipant: 'לא נמצאו פרטי משתתף לסשן זה.',
    profileParticipantNotFound: 'המשתתף לא נמצא.',
    unexpected: 'שגיאה לא צפויה',
  } as Record<PlayErrorKey, string>,

  // Shared by the play screens and the profile
  profileLink: 'הפרופיל האישי שלכם',
  sending: 'שולחים…',
  tieRule: 'שוויון: זוכה מי שהציע את הסכום ראשון',
  /** `n` is the count, already wrapped in a `.num` span. */
  wonItems: (n: ReactNode, count: number): ReactNode => <>זכית ב־{n} {count === 1 ? 'פריט' : 'פריטים'}</>,
  sharedWinWith: (names: string) => `זכייה משותפת עם ${names}`,
  yourAllocation: 'ההקצאה שלך',
  bidsThatLost: 'הצעות שלא זכו',
  /** WalletBar label on the result screens. */
  remainingBalance: 'נשאר לך',

  auction: {
    walletLabel: 'נשארו לך',
    waitingTitle: 'ממתינים להתחלה',
    nextSoon: 'הפריט הבא ייפתח בקרוב',
    soldToYou: 'נמכר לך',
    sold: 'נמכר',
    unsold: 'לא נמכרה',
    youWonItem: (lot: string) => `זכית בפריט ${lot}`,
    soldTo: (name: string) => `ל${name}`,
    deducted: (n: ReactNode, unit: string): ReactNode => <>{n} {unit} ירדו מהיתרה שלך.</>,
    soldFor: (n: ReactNode, unit: string): ReactNode => <>במחיר {n} {unit}. לא הוצאת כלום בסבב הזה.</>,
    noBidsOnItem: 'לא נשלחו הצעות על הפריט הזה.',
    noBidsYet: 'עדיין אין הצעות',
    beFirst: 'פתחו את המכירה',
    yourBid: 'ההצעה שלך',
    isHighest: 'היא הגבוהה כרגע',
    highestBid: 'ההצעה הגבוהה',
    leading: 'אתם מובילים',
    outbid: 'עקפו אותך',
    notBidYet: 'טרם הצעתם',
    /** `n` is the count, already wrapped in a `.num` span; Hebrew needs no plural here. */
    bidders: (n => <>{n} שלחו הצעה בסבב הזה</>) as CountText,
    noBidders: 'אף אחד עדיין לא שלח הצעה בסבב הזה',
    notEnough: (unit: string) => `אין מספיק ${unit}`,
    placeBid: (amount: string, unit: string) => `שליחת הצעה · ${amount} ${unit}`,
    amountLabel: 'סכום ההצעה',
    lowerBy: (step: string, unit: string) => `הורדה ב־${step} ${unit}`,
    raiseBy: (step: string, unit: string) => `העלאה ב־${step} ${unit}`,
    bidSent: 'ההצעה נשלחה',
  },

  allocation: {
    walletLabel: 'נשארו לך לחלק',
    waitingTitle: 'ממתינים לפתיחת המכירה',
    allOpenTogether: 'כל הפריטים ייפתחו יחד',
    sendFailed: 'שגיאה בשליחה',
    unsentChanges: 'יש שינויים שעוד לא נשלחו',
    bidsSent: 'ההצעות נשלחו',
    allocateAtLeast: (n: string) => `חלקו לפחות ${n}`,
    sendBids: 'שליחת ההצעות',
    saleClosed: 'המכירה נסגרה',
    amountFor: (unit: string, title: string) => `${unit} עבור ${title}`,
    removeFrom: (step: string, unit: string, title: string) => `הורדת ${step} ${unit} מ${title}`,
    addTo: (step: string, unit: string, title: string) => `הוספת ${step} ${unit} ל${title}`,
    /** `n` is the total, already wrapped in a `.num` span. */
    youAllocated: (n: ReactNode, count: number): ReactNode => <>חילקת {n} בין {count} {count === 1 ? 'פריט' : 'פריטים'}.</>,
    resultWhenClosed: 'התוצאה תופיע כאן כשהמנחה תסגור את המכירה.',
    changeBids: 'שינוי ההצעות',
    notHighest: 'הפעם ההקצאות שלך לא היו הגבוהות ביותר. המטבעות שהקצית ירדו מהיתרה.',
    allocatedNothing: 'לא הקצית מטבעות במכירה הזאת, והיתרה נשארה מלאה.',
  },

  profile: {
    header: 'הפרופיל האישי',
    noWins: 'לא זכית בפריטים הפעם',
    noRounds: 'עדיין לא השתתפת בסבבים',
    yourProfile: 'הפרופיל שלך',
    closingPrice: 'מחיר הסגירה',
    /** Keyed by the stored (Hebrew) category values: the category the participant spent most on. */
    archetypes: {
      'יחסים': { title: 'מנהל יחסים', desc: 'משקיעים בקשרים האנושיים ובאמון.', mark: 'י' },
      'מנהיגות': { title: 'מנהיג חזון', desc: 'מובילים עם השראה ואומץ.', mark: 'מ' },
      'שיפוט': { title: 'מקבל החלטות', desc: 'מצטיינים בשיקול דעת בתנאי אי־ודאות.', mark: 'ש' },
      'למידה': { title: 'מנהל צמיחה', desc: 'משקיעים בלמידה ובהתפתחות מתמדת.', mark: 'ל' },
    } as Record<TraitCategory, Archetype>,
    /** No single category stands out. */
    balanced: { title: 'מנהל מאוזן', desc: 'מפזרים את ההשקעה על פני מגוון פריטים.', mark: 'א' } as Archetype,
  },
}

export type PlayDict = typeof he

const en: PlayDict = {
  join: {
    missingSlug: 'The session code is missing. Scan the QR code again.',
    serverConfig: 'Server configuration error.',
    roomNotFound: 'Session not found. Check the QR code.',
    notLive: {
      draft: 'This session is not live yet. Wait for the facilitator to start it, then try again.',
      active: 'The live window for this session has ended. The facilitator can start it again.',
      ended: 'The sale in this session has ended. Thank you for taking part.',
      archived: 'This session has been archived and is no longer active.',
    },
    registerFailed: 'Could not join',
    alreadyJoined: 'You already joined from this phone. Back to the sale',
    nameLabel: 'Your name',
    namePlaceholder: 'As it will appear on the screen',
    joining: 'Joining…',
    joinAnotherName: 'Join under another name',
    joinCta: 'Join the sale',
  },

  errorTitle: 'Something went wrong',
  backToStart: 'Back to the start page',
  roomPaused: 'The session is not active right now. Wait for the facilitator to start it.',
  errors: {
    noSession: 'No session found. Scan the QR code again.',
    loadFailed: 'Could not load the data. Refresh the page.',
    roomNotFound: 'Session not found. Scan the QR code again.',
    noParticipant: 'No participant details found for this session. Scan the QR code and join.',
    participantGone: 'Participant not found (the session may have been reset). Scan the QR code and join again.',
    profileRoomNotFound: 'Session not found.',
    profileNoParticipant: 'No participant details found for this session.',
    profileParticipantNotFound: 'Participant not found.',
    unexpected: 'Unexpected error',
  },

  profileLink: 'Your personal profile',
  sending: 'Sending…',
  tieRule: 'Tie: whoever bid this amount first wins',
  wonItems: (n, count) => <>You won {n} {count === 1 ? 'item' : 'items'}</>,
  sharedWinWith: names => `Shared win with ${names}`,
  yourAllocation: 'Your allocation',
  bidsThatLost: 'Bids that did not win',
  remainingBalance: 'Remaining balance',

  auction: {
    walletLabel: 'Left to spend',
    waitingTitle: 'Waiting to start',
    nextSoon: 'The next item opens soon',
    soldToYou: 'Sold to you',
    sold: 'Sold',
    unsold: 'Unsold',
    youWonItem: lot => `You won item ${lot}`,
    soldTo: name => `To ${name}`,
    deducted: (n, unit) => <>{n} {unit} were deducted from your balance.</>,
    soldFor: (n, unit) => <>For {n} {unit}. You spent nothing this round.</>,
    noBidsOnItem: 'No bids were placed on this item.',
    noBidsYet: 'No bids yet',
    beFirst: 'Be the first to bid',
    yourBid: 'Your bid',
    isHighest: 'is the highest right now',
    highestBid: 'has the highest bid',
    leading: 'You are in the lead',
    outbid: 'You have been outbid',
    notBidYet: 'You have not bid yet',
    bidders: (n, count) => <>{n} {count === 1 ? 'participant has' : 'participants have'} bid this round</>,
    noBidders: 'No one has bid this round yet',
    notEnough: unit => `Not enough ${unit}`,
    placeBid: (amount, unit) => `Place bid · ${amount} ${unit}`,
    amountLabel: 'Bid amount',
    lowerBy: (step, unit) => `Lower by ${step} ${unit}`,
    raiseBy: (step, unit) => `Raise by ${step} ${unit}`,
    bidSent: 'Bid placed',
  },

  allocation: {
    walletLabel: 'Left to allocate',
    waitingTitle: 'Waiting for the sale to open',
    allOpenTogether: 'All items open at the same time',
    sendFailed: 'Could not send your bids',
    unsentChanges: 'You have changes you have not sent',
    bidsSent: 'Bids sent',
    allocateAtLeast: n => `Allocate at least ${n}`,
    sendBids: 'Send bids',
    saleClosed: 'The sale is closed',
    amountFor: (unit, title) => `${unit} for ${title}`,
    removeFrom: (step, unit, title) => `Remove ${step} ${unit} from ${title}`,
    addTo: (step, unit, title) => `Add ${step} ${unit} to ${title}`,
    youAllocated: (n, count) => <>You allocated {n} {count === 1 ? 'to 1 item' : `across ${count} items`}.</>,
    resultWhenClosed: 'Your result will appear here when the facilitator closes the sale.',
    changeBids: 'Change bids',
    notHighest: 'This time your allocations were not the highest. The coins you allocated have been deducted from your balance.',
    allocatedNothing: 'You did not allocate any coins in this sale, so your full balance remains.',
  },

  profile: {
    header: 'Personal profile',
    noWins: 'You did not win any items this time',
    noRounds: 'You have not taken part in any rounds yet',
    yourProfile: 'Your profile',
    closingPrice: 'Closing price',
    archetypes: {
      'יחסים': { title: 'Relationship builder', desc: 'You invest in people and in trust.', mark: 'R' },
      'מנהיגות': { title: 'Visionary leader', desc: 'You lead with inspiration and courage.', mark: 'V' },
      'שיפוט': { title: 'Decision maker', desc: 'You excel at sound judgement under uncertainty.', mark: 'D' },
      'למידה': { title: 'Growth leader', desc: 'You invest in learning and continuous development.', mark: 'G' },
    },
    balanced: { title: 'Balanced leader', desc: 'You spread your investment across a range of items.', mark: 'B' },
  },
}

export const playDict: Dict<PlayDict> = { he, en }
