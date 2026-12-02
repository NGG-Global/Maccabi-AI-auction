import type { Dict } from '../locale'

/*
 * Server messages: every `error` text a route handler returns, and the
 * validation messages of lib/rooms/validate.ts, lib/storage/logo.ts and
 * lib/game/validation.ts. Routes pick the half with requestLocale(req).
 *
 * The keys under room, openRound, closeRound, openAllocation,
 * closeAllocation, bid, allocation and register are the error codes the
 * database functions raise (RAISE EXCEPTION 'code'); lib/api/respond.ts
 * pairs them with their HTTP status.
 *
 * Staff-facing messages call a room a "session" in English, as the staff
 * screens do; messages a phone shows call it a "room".
 */

const he = {
  unauthorized: 'נדרשת כניסת צוות',
  /** Unique-index violation: a second open auction round in the room. */
  roundConflict: 'יש כבר סבב פתוח בחדר זה. סגרו אותו לפני פתיחת סבב חדש.',
  missingFields: 'חסרים שדות חובה',
  missingRoomId: 'חסר מזהה חדר',
  missingRoomOrRoundId: 'חסר מזהה חדר או סבב',

  /** Errors shared by the staff routes (ROOM_ERRORS). */
  room: {
    room_not_found: 'החדר לא נמצא',
    room_not_live: 'החדר אינו פעיל. לחצו "הפעלה ל־12 שעות" במסך הניהול.',
    room_archived: 'החדר בארכיון ואינו ניתן לעריכה',
    room_has_history: 'בחדר זה נוהל משחק. אפשר להעביר אותו לארכיון בלבד.',
    room_is_live: 'הסשן חי כרגע. סיימו אותו לפני המחיקה.',
    settings_locked: 'הגדרות המשחק נעולות כל עוד יש בחדר משתתפים או סבבים. אפסו את החדר כדי לערוך.',
    invalid_transition: 'מעבר הסטטוס אינו אפשרי מהמצב הנוכחי',
    invalid_status: 'סטטוס לא תקין',
    invalid_slug: 'כתובת ההצטרפות (slug) חייבת להכיל אותיות לטיניות קטנות, ספרות ומקפים, 3 עד 60 תווים',
    slug_taken: 'כתובת ההצטרפות כבר בשימוש בחדר אחר',
    invalid_title: 'הכותרת חייבת להכיל 2 עד 120 תווים',
    invalid_mode: 'סוג משחק לא תקין',
    invalid_coins: 'מספר המטבעות ההתחלתי חייב להיות בין 1 ל-1,000,000',
    invalid_round_seconds: 'משך הסבב חייב להיות בין 10 ל-3,600 שניות',
    invalid_step: 'הקפיצה בכל לחיצה חייבת להיות לפחות 1 ולכל היותר חצי מהתקציב',
    invalid_traits: 'רשימת ההיגדים אינה תקינה: לכל היגד נדרשים טקסט (2 עד 120 תווים) וקטגוריה',
    invalid_locale: 'שפת החדר אינה תקינה',
  },

  /** Answers to errors no map knows (logged on the server). */
  fallback: {
    loadRooms: 'שגיאה בטעינת החדרים',
    createRoom: 'שגיאה ביצירת החדר',
    saveRoom: 'שגיאה בשמירת החדר',
    saveRoomLocale: 'שגיאה בשמירת שפת החדר',
    deleteRoom: 'שגיאה במחיקת החדר',
    duplicateRoom: 'שגיאה בשכפול החדר',
    updateStatus: 'שגיאה בעדכון הסטטוס',
    resetRoom: 'שגיאה באיפוס החדר',
    openRound: 'שגיאה בפתיחת הסבב',
    closeRound: 'שגיאה בסגירת הסבב',
    openAllocation: 'שגיאה בפתיחת החלוקה',
    closeAllocation: 'שגיאה בסגירת החלוקה',
    submitBid: 'שגיאה בשמירת ההצעה',
    submitAllocation: 'שגיאה בשמירת החלוקה',
    registerParticipant: 'שגיאה ביצירת המשתתף',
  },

  openRound: {
    wrong_mode: 'החדר במצב חלוקת תקציב',
    trait_unavailable: 'היגד זה כבר שימש בסבב קודם',
  },
  closeRound: {
    round_not_open: 'הסבב אינו פתוח',
  },
  openAllocation: {
    wrong_mode: 'החדר אינו במצב חלוקת תקציב',
    allocation_already_open: 'החלוקה כבר פתוחה',
    no_traits: 'כל ההיגדים כבר חולקו. אפסו את החדר כדי להתחיל מחדש.',
  },
  closeAllocation: {
    allocation_not_open: 'החלוקה אינה פתוחה',
  },

  /** Phone: submit_bid. */
  bid: {
    invalid_session: 'פגישה לא תקינה. סרקו את קוד ה-QR מחדש.',
    room_mismatch: 'ההצעה אינה שייכת לחדר זה',
    room_not_live: 'החדר אינו פעיל כרגע',
    round_not_found: 'הסבב לא נמצא',
    wrong_mode: 'המשחק במצב חלוקת תקציב',
    round_not_open: 'הסבב אינו פתוח',
    invalid_amount: 'סכום ההצעה חייב להיות מספר שלם חיובי',
    insufficient_balance: 'אין מספיק מטבעות ביתרה',
    bid_not_higher: 'הצעה חדשה חייבת להיות גבוהה מהקודמת',
  },
  /** Phone: submit_allocation. */
  allocation: {
    invalid_session: 'פגישה לא תקינה. סרקו את קוד ה-QR מחדש.',
    room_mismatch: 'החלוקה אינה שייכת לחדר זה',
    room_not_live: 'החדר אינו פעיל כרגע',
    allocation_not_open: 'החלוקה סגורה',
    round_not_open: 'אחד ההיגדים אינו פתוח לחלוקה',
    invalid_amount: 'הסכומים חייבים להיות מספרים שלמים, 0 ומעלה',
    insufficient_balance: 'סך החלוקה גבוה מהיתרה שלך',
  },
  /** Phone: register_participant (the join page). */
  register: {
    room_not_found: 'החדר לא נמצא. בדקו את קוד ה-QR.',
    room_not_live: 'החדר אינו פעיל כרגע. המתינו שהמנחה יפעיל אותו.',
    invalid_name: 'שם חייב להכיל 2–40 תווים',
    invalid_session: 'שגיאה ביצירת המשתתף',
  },

  login: {
    notConfigured: 'כניסת הצוות אינה מוגדרת בשרת (NGG_STAFF_PASSWORD / NGG_SESSION_SECRET)',
    tooManyAttempts: (minutes: number): string => `יותר מדי ניסיונות כניסה. נסו שוב בעוד ${minutes} דקות.`,
    badCredentials: 'כתובת המייל או הסיסמה שגויים',
  },

  logo: {
    empty: 'הקובץ ריק',
    tooLarge: 'הלוגו גדול מ-2MB',
    badType: 'מותרים רק קובצי PNG, JPG או WEBP',
    noFile: 'לא נבחר קובץ',
    uploadFailed: 'העלאת הלוגו נכשלה. ודאו שה-bucket auction-logos קיים.',
    saveFailed: 'שמירת הלוגו נכשלה',
    removeFailed: 'הסרת הלוגו נכשלה',
  },

  /** A duplicated room's title when none is given (in the source room's language). */
  copyTitle: (title: string): string => `${title} (עותק)`,

  /** lib/rooms/validate.ts */
  validate: {
    traitsMissing: 'רשימת ההיגדים חסרה',
    traitsEmpty: 'יש להוסיף לפחות היגד אחד',
    traitsTooMany: 'עד 50 היגדים לחדר',
    traitInvalid: 'היגד לא תקין',
    traitTitle: (n: number): string => `היגד ${n}: הטקסט חייב להכיל 2 עד 120 תווים`,
    traitCategory: (n: number): string => `היגד ${n}: יש לבחור קטגוריה`,
    title: 'הכותרת חייבת להכיל 2 עד 120 תווים',
    slug: 'כתובת ההצטרפות (slug) חייבת להכיל אותיות לטיניות קטנות, ספרות ומקפים, 3 עד 60 תווים',
    mode: 'יש לבחור סוג משחק',
    coins: 'מספר המטבעות ההתחלתי חייב להיות מספר שלם בין 1 ל-1,000,000',
    roundSeconds: 'משך הסבב חייב להיות בין 10 ל-3,600 שניות',
    step: 'הקפיצה בכל לחיצה חייבת להיות מספר שלם, לפחות 1 ולכל היותר חצי מהתקציב',
  },
}

export type ApiDict = typeof he

const en: ApiDict = {
  unauthorized: 'Staff sign-in required',
  roundConflict: 'A round is already open in this session. Close it before opening a new one.',
  missingFields: 'Required fields are missing',
  missingRoomId: 'Missing session ID',
  missingRoomOrRoundId: 'Missing session or round ID',

  room: {
    room_not_found: 'Session not found',
    room_not_live: 'The session is not live. Click "Go live for 12 hours" on the staff screen.',
    room_archived: 'The session is archived and cannot be edited',
    room_has_history: 'A game was played in this session. It can only be archived.',
    room_is_live: 'The session is live. End it before deleting it.',
    settings_locked: 'Game settings are locked while the session has participants or rounds. Reset the session to edit them.',
    invalid_transition: 'This status change is not possible from the current state',
    invalid_status: 'Invalid status',
    invalid_slug: 'The join address (slug) must be 3 to 60 characters: lowercase Latin letters, digits and hyphens',
    slug_taken: 'This join address is already used by another session',
    invalid_title: 'The title must be 2 to 120 characters',
    invalid_mode: 'Invalid game type',
    invalid_coins: 'Starting coins must be between 1 and 1,000,000',
    invalid_round_seconds: 'Round length must be between 10 and 3,600 seconds',
    invalid_step: 'The step per click must be at least 1 and at most half the budget',
    invalid_traits: 'The statement list is invalid: each statement needs text (2 to 120 characters) and a category',
    invalid_locale: 'Invalid session language',
  },

  fallback: {
    loadRooms: 'Could not load the sessions',
    createRoom: 'Could not create the session',
    saveRoom: 'Could not save the session',
    saveRoomLocale: 'Could not save the session language',
    deleteRoom: 'Could not delete the session',
    duplicateRoom: 'Could not duplicate the session',
    updateStatus: 'Could not update the status',
    resetRoom: 'Could not reset the session',
    openRound: 'Could not open the round',
    closeRound: 'Could not close the round',
    openAllocation: 'Could not open the allocation',
    closeAllocation: 'Could not close the allocation',
    submitBid: 'Could not save your bid',
    submitAllocation: 'Could not save your allocation',
    registerParticipant: 'Could not register you',
  },

  openRound: {
    wrong_mode: 'This session is in budget allocation mode',
    trait_unavailable: 'This statement was already used in an earlier round',
  },
  closeRound: {
    round_not_open: 'The round is not open',
  },
  openAllocation: {
    wrong_mode: 'This session is not in budget allocation mode',
    allocation_already_open: 'The allocation is already open',
    no_traits: 'All statements have already been allocated. Reset the session to start again.',
  },
  closeAllocation: {
    allocation_not_open: 'The allocation is not open',
  },

  bid: {
    invalid_session: 'Your session is no longer valid. Scan the QR code again.',
    room_mismatch: 'This bid does not belong to this room',
    room_not_live: 'The room is not live right now',
    round_not_found: 'Round not found',
    wrong_mode: 'The game is in budget allocation mode',
    round_not_open: 'The round is not open',
    invalid_amount: 'Your bid must be a positive whole number',
    insufficient_balance: 'You do not have enough coins',
    bid_not_higher: 'A new bid must be higher than your previous one',
  },
  allocation: {
    invalid_session: 'Your session is no longer valid. Scan the QR code again.',
    room_mismatch: 'This allocation does not belong to this room',
    room_not_live: 'The room is not live right now',
    allocation_not_open: 'The allocation is closed',
    round_not_open: 'One of the items is not open for allocation',
    invalid_amount: 'Amounts must be whole numbers, 0 or more',
    insufficient_balance: 'Your total is more than your balance',
  },
  register: {
    room_not_found: 'Room not found. Check the QR code.',
    room_not_live: 'The room is not live right now. Wait for the facilitator to open it.',
    invalid_name: 'Your name must be 2–40 characters',
    invalid_session: 'Could not register you',
  },

  login: {
    notConfigured: 'Staff sign-in is not configured on the server (NGG_STAFF_PASSWORD / NGG_SESSION_SECRET)',
    tooManyAttempts: minutes => `Too many sign-in attempts. Try again in ${minutes} ${minutes === 1 ? 'minute' : 'minutes'}.`,
    badCredentials: 'Incorrect email or password',
  },

  logo: {
    empty: 'The file is empty',
    tooLarge: 'The logo is larger than 2MB',
    badType: 'Only PNG, JPG or WEBP files are allowed',
    noFile: 'No file selected',
    uploadFailed: 'Logo upload failed. Check that the auction-logos bucket exists.',
    saveFailed: 'Could not save the logo',
    removeFailed: 'Could not remove the logo',
  },

  copyTitle: title => `${title} (copy)`,

  validate: {
    traitsMissing: 'The statement list is missing',
    traitsEmpty: 'Add at least one statement',
    traitsTooMany: 'Up to 50 statements per session',
    traitInvalid: 'Invalid statement',
    traitTitle: n => `Statement ${n}: the text must be 2 to 120 characters`,
    traitCategory: n => `Statement ${n}: choose a category`,
    title: 'The title must be 2 to 120 characters',
    slug: 'The join address (slug) must be 3 to 60 characters: lowercase Latin letters, digits and hyphens',
    mode: 'Choose a game type',
    coins: 'Starting coins must be a whole number between 1 and 1,000,000',
    roundSeconds: 'Round length must be between 10 and 3,600 seconds',
    step: 'The step per click must be a whole number, at least 1 and at most half the budget',
  },
}

export const apiDict: Dict<ApiDict> = { he, en }
