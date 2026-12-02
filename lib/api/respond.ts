import type { PostgrestError } from '@supabase/supabase-js'
import type { Locale } from '@/lib/i18n/locale'
import { apiDict } from '@/lib/i18n/dict/api'

export interface ErrorMapping {
  status: number
  error: string
}

/**
 * Pairs error codes with their HTTP status and their text in one language
 * (apiDict). The status table fixes the keys and their order: the first
 * code found in the database message wins.
 */
export function errorMap<K extends string>(status: Record<K, number>, text: Record<K, string>): Record<K, ErrorMapping> {
  const map = {} as Record<K, ErrorMapping>
  for (const code of Object.keys(status) as K[]) map[code] = { status: status[code], error: text[code] }
  return map
}

/**
 * Maps the error codes raised by the auction RPCs (RAISE EXCEPTION 'code')
 * to HTTP responses. Unknown errors are logged and answered generically.
 */
export function rpcErrorResponse(
  error: PostgrestError,
  map: Record<string, ErrorMapping>,
  fallback: string,
  context: string,
  locale: Locale,
): Response {
  const known = Object.keys(map).find(code => error.message?.includes(code))
  if (known) {
    return Response.json({ error: map[known].error, code: known }, { status: map[known].status })
  }
  // Unique-index violation: a second open auction round for the room.
  if (error.code === '23505') {
    return Response.json({ error: apiDict[locale].roundConflict, code: 'conflict' }, { status: 409 })
  }
  console.error(`${context} error:`, error)
  return Response.json({ error: fallback }, { status: 500 })
}

export function badRequest(message: string): Response {
  return Response.json({ error: message }, { status: 400 })
}

export function unauthorized(locale: Locale): Response {
  return Response.json({ error: apiDict[locale].unauthorized }, { status: 401 })
}

const ROOM_ERROR_STATUS = {
  room_not_found:        404,
  room_not_live:         409,
  room_archived:         409,
  room_has_history:      409,
  room_is_live:          409,
  settings_locked:       409,
  invalid_transition:    409,
  invalid_status:        400,
  invalid_slug:          400,
  slug_taken:            409,
  invalid_title:         400,
  invalid_mode:          400,
  invalid_coins:         400,
  invalid_round_seconds: 400,
  invalid_step:          400,
  invalid_traits:        400,
  invalid_locale:        400,
}

/** The errors every staff route shares, in the given language. */
export function roomErrors(locale: Locale): Record<keyof typeof ROOM_ERROR_STATUS, ErrorMapping> {
  return errorMap(ROOM_ERROR_STATUS, apiDict[locale].room)
}
