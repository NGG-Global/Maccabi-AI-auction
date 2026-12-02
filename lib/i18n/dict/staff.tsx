import type { ReactNode } from 'react'
import type { Dict } from '../locale'

/*
 * The staff screens: login, sessions list, room form, header, and the
 * root landing page. A room is a "session" here (glossary).
 *
 * `preview` is the room form's mock of the projected screen and the
 * phone: it is read in the ROOM's language, not the staff language.
 */

const he = {
  appName: 'המכירה הפומבית',
  /** toLocaleDateString locale for dates on the staff screens. */
  dateLocale: 'he-IL',
  networkError: 'שגיאת רשת',

  languageSwitch: {
    label: 'שפת הממשק',
  },

  header: {
    subtitle: 'ניהול הסשנים · NGG',
    logout: 'התנתקות',
  },

  login: {
    subtitle: 'כניסת צוות NGG לניהול הסשנים',
    email: 'דוא״ל',
    password: 'סיסמת הצוות',
    submit: 'כניסה',
    submitting: 'נכנסים…',
    failed: 'הכניסה נכשלה',
  },

  /** The root page (/): no room and maybe no cookie, so it shows both languages. */
  landing: {
    participants: 'משתתפים: סורקים את קוד ה־QR שמוצג על המסך כדי להיכנס למכירה.',
    staffLink: 'כניסת צוות NGG',
  },

  pages: {
    supabaseMissing: 'הגדירו את משתני הסביבה של Supabase.',
    backToSessions: 'חזרה לסשנים',
    newSession: 'סשן חדש',
    created: (date: string): string => `נוצר ${date}`,
    createdBy: (email: string): string => ` על ידי ${email}`,
  },

  /** Status pills (sessions list and room page). */
  status: {
    live: (until: string): string => `חי · עד ${until}`,
    ended: (date: string): string => `הסתיים · ${date}`,
    archived: 'בארכיון',
    expired: 'חלון ההפעלה הסתיים',
    draft: 'טיוטה',
  },

  list: {
    title: 'הסשנים',
    intro: 'כל צוות NGG רואה את כל הסשנים. כל סשן הוא מכירה נפרדת, עם מסך מוקרן וקישור הצטרפות משלו.',
    newSession: 'סשן חדש',
    filters: {
      all: 'הכל',
      live: 'חיים עכשיו',
      draft: 'טיוטות',
      ended: 'הסתיימו',
      archived: 'ארכיון',
    },
    filterLabel: 'סינון לפי מצב',
    searchLabel: 'חיפוש סשן',
    searchPlaceholder: 'חיפוש לפי שם או לקוח',
    emptyNone: 'עדיין אין סשנים. צרו סשן חדש כדי להתחיל.',
    emptyArchive: 'אין סשנים בארכיון.',
    emptySearch: 'אין סשנים שמתאימים לחיפוש. נסו מילה אחרת או בחרו "הכל".',
    tableLabel: 'רשימת הסשנים',
    columns: {
      session: 'סשן',
      mode: 'סוג משחק',
      budget: 'תקציב למשתתף',
      items: 'פריטים',
      participants: 'משתתפים',
      status: 'מצב',
      actions: 'פעולות',
    },
    logo: 'לוגו',
    noClient: 'ללא לקוח',
    itemsInline: 'פריטים ',
    participantsInline: 'משתתפים ',
    englishMarker: 'סשן באנגלית',
    view: 'צפייה',
    projectedScreen: 'מסך מוקרן',
    edit: 'עריכה',
    results: 'תוצאות',
    reactivate: 'הפעלה מחדש',
    completeAndActivate: 'השלמה והפעלה',
    moreActions: 'פעולות נוספות',
    duplicate: 'שכפול לסשן חדש',
    archive: 'העברה לארכיון',
    archiveAfterEnd: 'סשן פעיל אפשר להעביר לארכיון אחרי סיומו.',
    liveNote: 'סשן חי אפשר להעביר לארכיון או למחוק אחרי סיומו.',
    delete: 'מחיקת הסשן',
    deleted: 'הסשן נמחק.',
    duplicated: 'נוצר עותק כטיוטה. אפשר לערוך אותו לפני ההפעלה.',
    archived: 'הסשן הועבר לארכיון. אפשר למצוא אותו תחת "ארכיון".',
    error: 'שגיאה',
  },

  form: {
    /** Sample statements for a new session (the first two are the minimum). */
    defaultTraits: [
      'להניע אנשים וצוותים',
      'לפתח אנשים',
      'ליצור מרחב בטוח לחשיבה משותפת',
      'להניע ללא סמכות פורמלית',
      'למפות',
      'לתעדף',
      'לייצר בסיס להחלטה',
    ],
    /** Round timer options by seconds (0 = no countdown). */
    timer: {
      0: 'ללא ספירה לאחור',
      30: '30 שניות',
      45: '45 שניות',
      60: 'דקה',
      90: 'דקה וחצי',
      120: 'שתי דקות',
      180: 'שלוש דקות',
    },
    timerSeconds: (n: number): string => `${n} שניות`,

    errors: {
      titleMissing: 'חסר שם לסשן.',
      titleLength: 'השם צריך להכיל 2 עד 120 תווים.',
      slugMissing: 'חסרה כתובת לסשן. היא תופיע בקישור ההצטרפות.',
      slugInvalid: 'הכתובת צריכה להכיל 3 עד 60 אותיות לטיניות קטנות, ספרות או מקפים.',
      coins: 'התקציב צריך להיות מספר שלם בין 1 ל־1,000,000.',
      step: 'הקפיצה צריכה להיות לפחות 1 ולכל היותר חצי מהתקציב.',
      timer: 'משך הסבב צריך להיות בין 10 ל־3,600 שניות.',
      traitsFew: 'צריך לפחות שני פריטים עם טקסט.',
      traitsIncomplete: 'לכל פריט צריך טקסט (לפחות 2 תווים) וקטגוריה.',
    },
    fieldsToFix: (count: number): string => (count === 1 ? 'יש שדה אחד שצריך לתקן.' : `יש ${count} שדות שצריך לתקן.`),

    saveFailed: 'השמירה נכשלה.',
    savedButActivationFailed: 'הסשן נשמר, אבל ההפעלה נכשלה.',
    changesSaved: 'השינויים נשמרו.',
    draftSaved: 'הטיוטה נשמרה.',
    error: 'שגיאה',
    duplicateFailed: 'השכפול נכשל.',

    ruleAuction: (coins: string, unit: string, step: string): string =>
      `כל משתתף מקבל ${coins} ${unit}. בכל סבב מוצג פריט אחד, ההצעות עולות בקפיצות של ${step}, ורק הזוכה משלם.`,
    ruleAllocation: (coins: string, unit: string, count: number, step: string): string =>
      `כל משתתף מחלק ${coins} ${unit} בין ${count || 'כל'} הפריטים, בקפיצות של ${step}. כל אחד משלם את מה שהקצה.`,

    archivedNotice: 'הסשן בארכיון ומוצג לצפייה בלבד. אפשר לשכפל אותו לסשן חדש.',
    detailsTitle: 'פרטי הסשן',
    titleLabel: 'שם הסשן',
    titleHint: 'יוצג בראש המסך המוקרן ובטלפונים.',
    titlePlaceholder: 'למשל: תכונות של עובד אחזקה מצוין',
    clientLabel: 'לקוח וקבוצה',
    clientPlaceholder: 'למשל: סורוקה · מערך אחזקה והנדסה',
    slugLabel: 'כתובת הסשן',
    slugHint: 'אותיות לטיניות קטנות, ספרות ומקפים, 3 עד 60 תווים.',
    localeLabel: 'שפת החדר',
    localeHint: 'הטלפונים, דף ההצטרפות והמסך המוקרן יוצגו בשפה זו. הפריטים אינם מתורגמים אוטומטית.',

    modeTitle: 'סוג המשחק',
    modeDesc: {
      auction: 'פריט אחד בכל סבב. ההצעה הגבוהה זוכה, ורק הזוכה משלם.',
      allocation: 'כל הפריטים פתוחים יחד. כל משתתף מחלק את התקציב שלו, וההקצאה הגבוהה זוכה.',
    },

    budgetTitle: 'תקציב ומטבעות',
    coinsLabel: 'תקציב לכל משתתף',
    coinsHint: (unit: string): string => `היחידה היא ${unit}.`,
    stepLabel: 'קפיצה בכל לחיצה',
    stepHint: 'כמה מוסיף או מוריד כל לחיצה על − ו־+ בטלפון.',
    timerLabel: 'זמן לכל סבב',
    timerHint: 'הסגירה נשארת תמיד בידי המנחה.',

    itemsTitle: 'פריטי המכירה',
    itemsCount: (n: number): string => `${n} ${n === 1 ? 'פריט' : 'פריטים'}`,
    itemsHint: 'הסדר כאן הוא הסדר במסך ובטלפונים. הקטגוריה קובעת את הפרופיל האישי של המשתתף.',

    lockedBar: (isLive: boolean, participants: number, rounds: number): string =>
      `הסשן ${isLive ? 'חי' : 'הופעל'} ויש בו ${participants} משתתפים${rounds > 0 ? ` ו־${rounds} סבבים` : ''}, לכן הגדרות המשחק והפריטים נעולים. אפשר לשנות שם, לקוח, לוגו ושפה.`,
    saving: 'שומרים…',
    saveDraft: 'שמירה כטיוטה',
    saveChanges: 'שמירת השינויים',
    saveAndActivate: 'שמירה והפעלה ל־12 שעות',

    previewLabel: 'תצוגה מקדימה',
    previewScreen: 'כך זה ייראה במסך המוקרן',
    previewPhone: 'וכך בטלפון של המשתתף',
    joinLinkHint: 'קישור ההצטרפות וקוד ה־QR נוצרים ברגע שהסשן נשמר.',

    moreActions: 'פעולות נוספות',
    toProjectedScreen: 'למסך המוקרן',
    activateWithoutSaving: 'הפעלה ל־12 שעות בלי לשמור',
    duplicate: 'שכפול לסשן חדש',
    confirmEnd: 'אישור סיום הסשן',
    end: 'סיום הסשן',
    confirmArchive: 'אישור ההעברה לארכיון',
    delete: 'מחיקת הסשן',
    archive: 'העברה לארכיון',
  },

  /** The form's preview of the projected screen and the phone, in the room's language. */
  deleteDialog: {
    title: (name: string): string => `למחוק את "${name}"?`,
    body: 'הסשן, ההיגדים והלוגו שלו יימחקו לצמיתות.',
    playData: (participants: number, rounds: number): string =>
      `יימחקו גם ${participants === 1 ? 'משתתף אחד' : `${participants} משתתפים`}, ההצעות שלהם והתוצאות${rounds > 0 ? ` של ${rounds === 1 ? 'סבב אחד' : `${rounds} סבבים`}` : ''}.`,
    noUndo: 'אי אפשר לבטל את הפעולה.',
    typeName: 'כדי לאשר, הקלידו את שם הסשן:',
    confirm: 'מחיקה לצמיתות',
    deleting: 'מוחקים…',
    cancel: 'ביטול',
  },

  preview: {
    sessionName: 'שם הסשן',
    lotOf: (total: string): string => `פריט 01 מתוך ${total}`,
    firstItem: 'הפריט הראשון יופיע כאן',
    saleOpen: 'המכירה פתוחה',
    highestBid: (unit: string): string => `${unit} · ההצעה הגבוהה`,
    perPerson: (coins: ReactNode, unit: string, n: number): ReactNode => (
      <>{coins} {unit} לכל אחד, {n} {n === 1 ? 'פריט' : 'פריטים'}</>
    ),
    walletAuction: 'נשארו לך',
    walletAllocation: 'נשארו לך לחלק',
    sampleName: 'דנה',
  },

  traits: {
    drag: (n: number): string => `גרירת פריט ${n} לסידור מחדש`,
    text: (n: number): string => `טקסט פריט ${n}`,
    textPlaceholder: 'למשל: הקשבה',
    category: (n: number): string => `קטגוריה של פריט ${n}`,
    categoryPlaceholder: 'קטגוריה',
    moveUp: (n: number): string => `הזזת פריט ${n} למעלה`,
    moveDown: (n: number): string => `הזזת פריט ${n} למטה`,
    remove: (n: number): string => `הסרת פריט ${n}`,
    description: (n: number): string => `תיאור קצר של פריט ${n}`,
    descriptionPlaceholder: 'תיאור קצר (לא חובה)',
    add: 'הוספת פריט',
  },

  logo: {
    tooLarge: 'הלוגו גדול מ־2MB.',
    badType: 'מותרים רק קובצי PNG, JPG או WEBP.',
    uploadFailed: 'ההעלאה נכשלה.',
    removeFailed: 'ההסרה נכשלה.',
    alt: 'לוגו הלקוח',
    placeholder: 'לוגו הלקוח',
    choose: 'בחירת קובץ לוגו',
    uploading: 'מעלים…',
    replace: 'החלפת הלוגו',
    upload: 'העלאת לוגו',
    remove: 'הסרת הלוגו',
    hint: 'PNG, JPG או WEBP, עד 2MB. יוצג בפינת המסך המוקרן ובטלפונים.',
    saveFirst: 'שומרים את הסשן פעם אחת, ואז אפשר להעלות לוגו.',
  },
}

export type StaffDict = typeof he

const en: StaffDict = {
  appName: 'The Auction',
  dateLocale: 'en-GB',
  networkError: 'Network error',

  languageSwitch: {
    label: 'Interface language',
  },

  header: {
    subtitle: 'Session management · NGG',
    logout: 'Sign out',
  },

  login: {
    subtitle: 'NGG staff sign-in to manage sessions',
    email: 'Email',
    password: 'Staff password',
    submit: 'Sign in',
    submitting: 'Signing in…',
    failed: 'Sign-in failed',
  },

  landing: {
    participants: 'Participants: scan the QR code on the screen to join the sale.',
    staffLink: 'NGG staff sign-in',
  },

  pages: {
    supabaseMissing: 'Set the Supabase environment variables.',
    backToSessions: 'Back to sessions',
    newSession: 'New session',
    created: date => `Created ${date}`,
    createdBy: email => ` by ${email}`,
  },

  status: {
    live: until => `Live · until ${until}`,
    ended: date => `Ended · ${date}`,
    archived: 'Archived',
    expired: 'Live window ended',
    draft: 'Draft',
  },

  list: {
    title: 'Sessions',
    intro: 'All NGG staff see every session. Each session runs on its own, with its own projected screen and join link.',
    newSession: 'New session',
    filters: {
      all: 'All',
      live: 'Live now',
      draft: 'Drafts',
      ended: 'Ended',
      archived: 'Archive',
    },
    filterLabel: 'Filter by status',
    searchLabel: 'Search sessions',
    searchPlaceholder: 'Search by name or client',
    emptyNone: 'No sessions yet. Create a new session to get started.',
    emptyArchive: 'No archived sessions.',
    emptySearch: 'No sessions match your search. Try another word or choose "All".',
    tableLabel: 'Session list',
    columns: {
      session: 'Session',
      mode: 'Game type',
      budget: 'Budget per participant',
      items: 'Items',
      participants: 'Participants',
      status: 'Status',
      actions: 'Actions',
    },
    logo: 'Logo',
    noClient: 'No client',
    itemsInline: 'Items ',
    participantsInline: 'Participants ',
    englishMarker: 'English session',
    view: 'View',
    projectedScreen: 'Projected screen',
    edit: 'Edit',
    results: 'Results',
    reactivate: 'Go live again',
    completeAndActivate: 'Finish and go live',
    moreActions: 'More actions',
    duplicate: 'Duplicate as a new session',
    archive: 'Move to archive',
    archiveAfterEnd: 'A live session can be archived once it has ended.',
    liveNote: 'A live session can be archived or deleted once it has ended.',
    delete: 'Delete session',
    deleted: 'The session was deleted.',
    duplicated: 'A copy was created as a draft. You can edit it before going live.',
    archived: 'The session was archived. You can find it under "Archive".',
    error: 'Error',
  },

  form: {
    defaultTraits: [
      'Motivating people and teams',
      'Developing people',
      'Creating a safe space for shared thinking',
      'Influencing without formal authority',
      'Mapping',
      'Prioritising',
      'Building the basis for a decision',
    ],
    timer: {
      0: 'No countdown',
      30: '30 seconds',
      45: '45 seconds',
      60: '1 minute',
      90: '90 seconds',
      120: '2 minutes',
      180: '3 minutes',
    },
    timerSeconds: n => `${n} seconds`,

    errors: {
      titleMissing: 'The session needs a name.',
      titleLength: 'The name must be 2 to 120 characters.',
      slugMissing: 'The session needs an address. It appears in the join link.',
      slugInvalid: 'The address must be 3 to 60 lowercase Latin letters, digits or hyphens.',
      coins: 'The budget must be a whole number between 1 and 1,000,000.',
      step: 'The step must be at least 1 and at most half the budget.',
      timer: 'Round length must be between 10 and 3,600 seconds.',
      traitsFew: 'Add at least two items with text.',
      traitsIncomplete: 'Each item needs text (at least 2 characters) and a category.',
    },
    fieldsToFix: count => (count === 1 ? 'One field needs fixing.' : `${count} fields need fixing.`),

    saveFailed: 'Save failed.',
    savedButActivationFailed: 'The session was saved, but going live failed.',
    changesSaved: 'Changes saved.',
    draftSaved: 'Draft saved.',
    error: 'Error',
    duplicateFailed: 'Duplication failed.',

    ruleAuction: (coins, unit, step) =>
      `Each participant gets ${coins} ${unit}. Each round shows one item, bids rise in steps of ${step}, and only the winner pays.`,
    ruleAllocation: (coins, unit, count, step) =>
      `Each participant splits ${coins} ${unit} across ${count === 0 ? 'all the items' : count === 1 ? 'the one item' : `the ${count} items`}, in steps of ${step}. Everyone pays what they allocated.`,

    archivedNotice: 'This session is archived and read-only. You can duplicate it as a new session.',
    detailsTitle: 'Session details',
    titleLabel: 'Session name',
    titleHint: 'Shown at the top of the projected screen and on phones.',
    titlePlaceholder: 'e.g. Traits of an excellent maintenance employee',
    clientLabel: 'Client and group',
    clientPlaceholder: 'e.g. Soroka · Maintenance and Engineering',
    slugLabel: 'Session address',
    slugHint: 'Lowercase Latin letters, digits and hyphens, 3 to 60 characters.',
    localeLabel: 'Room language',
    localeHint: 'Phones, the join page and the projected screen use this language. Items are not translated automatically.',

    modeTitle: 'Game type',
    modeDesc: {
      auction: 'One item per round. The highest bid wins, and only the winner pays.',
      allocation: 'All items open at once. Each participant splits their budget, and the highest allocation wins.',
    },

    budgetTitle: 'Budget and coins',
    coinsLabel: 'Budget per participant',
    coinsHint: unit => `The unit is ${unit}.`,
    stepLabel: 'Step per click',
    stepHint: 'How much each tap on − and + adds or removes on the phone.',
    timerLabel: 'Time per round',
    timerHint: 'The facilitator always closes the round.',

    itemsTitle: 'Items for sale',
    itemsCount: n => `${n} ${n === 1 ? 'item' : 'items'}`,
    itemsHint: 'The order here is the order on the screen and on phones. The category shapes each participant’s personal profile.',

    lockedBar: (isLive, participants, rounds) =>
      `The session ${isLive ? 'is live' : 'has been live'} and has ${participants} ${participants === 1 ? 'participant' : 'participants'}${rounds > 0 ? ` and ${rounds} ${rounds === 1 ? 'round' : 'rounds'}` : ''}, so the game settings and items are locked. You can still change the name, client, logo and language.`,
    saving: 'Saving…',
    saveDraft: 'Save as draft',
    saveChanges: 'Save changes',
    saveAndActivate: 'Save and go live for 12 hours',

    previewLabel: 'Preview',
    previewScreen: 'How it will look on the projected screen',
    previewPhone: 'And on a participant’s phone',
    joinLinkHint: 'The join link and QR code are created once the session is saved.',

    moreActions: 'More actions',
    toProjectedScreen: 'Open the projected screen',
    activateWithoutSaving: 'Go live for 12 hours without saving',
    duplicate: 'Duplicate as a new session',
    confirmEnd: 'Confirm ending the session',
    end: 'End the session',
    confirmArchive: 'Confirm moving to archive',
    delete: 'Delete session',
    archive: 'Move to archive',
  },

  deleteDialog: {
    title: name => `Delete "${name}"?`,
    body: 'The session, its statements and its logo will be deleted permanently.',
    playData: (participants, rounds) =>
      `Its ${participants === 1 ? 'participant' : `${participants} participants`}, their bids and the results${rounds > 0 ? ` of ${rounds === 1 ? 'one round' : `${rounds} rounds`}` : ''} will be deleted too.`,
    noUndo: 'This cannot be undone.',
    typeName: 'To confirm, type the session name:',
    confirm: 'Delete permanently',
    deleting: 'Deleting…',
    cancel: 'Cancel',
  },

  preview: {
    sessionName: 'Session name',
    lotOf: total => `Item 01 of ${total}`,
    firstItem: 'The first item will appear here',
    saleOpen: 'The sale is open',
    highestBid: unit => `${unit} · highest bid`,
    perPerson: (coins, unit, n) => (
      <>{coins} {unit} each, {n} {n === 1 ? 'item' : 'items'}</>
    ),
    walletAuction: 'Left to spend',
    walletAllocation: 'Left to allocate',
    sampleName: 'Dana',
  },

  traits: {
    drag: n => `Drag item ${n} to reorder`,
    text: n => `Item ${n} text`,
    textPlaceholder: 'e.g. Listening',
    category: n => `Item ${n} category`,
    categoryPlaceholder: 'Category',
    moveUp: n => `Move item ${n} up`,
    moveDown: n => `Move item ${n} down`,
    remove: n => `Remove item ${n}`,
    description: n => `Short description of item ${n}`,
    descriptionPlaceholder: 'Short description (optional)',
    add: 'Add item',
  },

  logo: {
    tooLarge: 'The logo is larger than 2MB.',
    badType: 'Only PNG, JPG or WEBP files are allowed.',
    uploadFailed: 'Upload failed.',
    removeFailed: 'Could not remove the logo.',
    alt: 'Client logo',
    placeholder: 'Client logo',
    choose: 'Choose a logo file',
    uploading: 'Uploading…',
    replace: 'Replace logo',
    upload: 'Upload logo',
    remove: 'Remove logo',
    hint: 'PNG, JPG or WEBP, up to 2MB. Shown in the corner of the projected screen and on phones.',
    saveFirst: 'Save the session once, then you can upload a logo.',
  },
}

export const staffDict: Dict<StaffDict> = { he, en }
