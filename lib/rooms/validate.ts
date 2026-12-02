import { TRAIT_CATEGORIES, type RoomInput, type TraitCategory, type TraitInput } from '@/lib/types'
import type { Locale } from '@/lib/i18n/locale'
import { apiDict } from '@/lib/i18n/dict/api'
import { isValidSlug } from './slug'

/**
 * Shape check for the room form payload before it reaches the database.
 * The RPCs re-validate everything; this only turns malformed JSON into a
 * clear 400 instead of a 500. Messages are in `locale` (Hebrew by default).
 */

type ParseResult = { ok: true; value: RoomInput } | { ok: false; error: string }

export function parseTraits(raw: unknown, locale: Locale = 'he'): { ok: true; value: TraitInput[] } | { ok: false; error: string } {
  const t = apiDict[locale].validate
  if (!Array.isArray(raw)) return { ok: false, error: t.traitsMissing }
  if (raw.length === 0) return { ok: false, error: t.traitsEmpty }
  if (raw.length > 50) return { ok: false, error: t.traitsTooMany }
  const traits: TraitInput[] = []
  for (let i = 0; i < raw.length; i++) {
    const r = raw[i] as Record<string, unknown> | null
    if (!r || typeof r !== 'object') return { ok: false, error: t.traitInvalid }
    const title = typeof r.title === 'string' ? r.title.trim() : ''
    if (title.length < 2 || title.length > 120) return { ok: false, error: t.traitTitle(i + 1) }
    const category = r.category
    if (!TRAIT_CATEGORIES.includes(category as TraitCategory)) return { ok: false, error: t.traitCategory(i + 1) }
    const description = typeof r.description === 'string' ? r.description.trim().slice(0, 500) : ''
    const id = typeof r.id === 'string' && /^[0-9a-f-]{36}$/i.test(r.id) ? r.id : undefined
    traits.push({ id, title, description, category: category as TraitCategory, sort_order: i + 1 })
  }
  return { ok: true, value: traits }
}

export function parseRoomInput(body: unknown, opts: { requireTraits: boolean }, lang: Locale = 'he'): ParseResult {
  const t = apiDict[lang].validate
  const b = (body ?? {}) as Record<string, unknown>
  const title = typeof b.title === 'string' ? b.title.trim() : ''
  if (title.length < 2 || title.length > 120) return { ok: false, error: t.title }

  const slug = typeof b.slug === 'string' ? b.slug.trim().toLowerCase() : ''
  if (!isValidSlug(slug)) return { ok: false, error: t.slug }

  const client_name = typeof b.client_name === 'string' ? b.client_name.trim().slice(0, 120) : ''

  const game_mode = b.game_mode
  if (game_mode !== 'auction' && game_mode !== 'allocation') return { ok: false, error: t.mode }

  const starting_coins = Number(b.starting_coins)
  if (!Number.isInteger(starting_coins) || starting_coins < 1 || starting_coins > 1_000_000) {
    return { ok: false, error: t.coins }
  }

  let default_round_seconds: number | null = null
  if (b.default_round_seconds !== null && b.default_round_seconds !== undefined && b.default_round_seconds !== '') {
    const n = Number(b.default_round_seconds)
    if (!Number.isInteger(n) || n < 10 || n > 3600) return { ok: false, error: t.roundSeconds }
    default_round_seconds = n
  }

  // The step per click: at least 1 and at most half the budget. Missing = the mode's default.
  const defaultStep = Math.min(game_mode === 'allocation' ? 50 : 10, Math.max(1, Math.floor(starting_coins / 2)))
  const bid_step = b.bid_step === null || b.bid_step === undefined || b.bid_step === '' ? defaultStep : Number(b.bid_step)
  if (!Number.isInteger(bid_step) || bid_step < 1 || bid_step * 2 > starting_coins) {
    return { ok: false, error: t.step }
  }

  let traits: TraitInput[] | null = null
  if (b.traits !== null && b.traits !== undefined) {
    const parsed = parseTraits(b.traits, lang)
    if (!parsed.ok) return parsed
    traits = parsed.value
  } else if (opts.requireTraits) {
    return { ok: false, error: t.traitsEmpty }
  }

  // The room's language: presentation only, never locked. Missing = keep it.
  const locale = b.locale === 'he' || b.locale === 'en' ? b.locale : null

  return { ok: true, value: { slug, title, client_name, game_mode, starting_coins, default_round_seconds, bid_step, locale, traits } }
}
