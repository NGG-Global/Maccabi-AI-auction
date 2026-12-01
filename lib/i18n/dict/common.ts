import type { Dict } from '../locale'
import type { GameMode, TraitCategory } from '@/lib/types'

/*
 * Words every surface shares. Area-specific text lives in its own
 * namespace (play, live, staff, api), so a phone only downloads its own.
 */

const he = {
  /** The budget unit after an amount: "1,000 מטבעות". */
  unit: 'מטבעות',
  /** The four fixed statement categories are stored in Hebrew (migration 010); this is their label. */
  categories: {
    'מנהיגות': 'מנהיגות',
    'יחסים': 'יחסים',
    'שיפוט': 'שיפוט',
    'למידה': 'למידה',
  } as Record<TraitCategory, string>,
  gameModes: {
    auction: 'מכירה פומבית',
    allocation: 'חלוקת תקציב',
  } as Record<GameMode, string>,
  languages: { he: 'עברית', en: 'English' },
  networkError: 'שגיאת רשת. נסו שוב.',
  genericError: 'שגיאה',
  close: 'סגירה',
  cancel: 'ביטול',
}

export type CommonDict = typeof he

const en: CommonDict = {
  unit: 'coins',
  categories: {
    'מנהיגות': 'Leadership',
    'יחסים': 'Relationships',
    'שיפוט': 'Judgement',
    'למידה': 'Learning',
  },
  gameModes: {
    auction: 'Auction',
    allocation: 'Budget allocation',
  },
  languages: { he: 'עברית', en: 'English' },
  networkError: 'Network error. Please try again.',
  genericError: 'Error',
  close: 'Close',
  cancel: 'Cancel',
}

export const commonDict: Dict<CommonDict> = { he, en }
