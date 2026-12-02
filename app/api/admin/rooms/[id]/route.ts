import { NextRequest } from 'next/server'
import { createServiceRoleClient } from '@/lib/supabase/server'
import { requireStaff } from '@/lib/auth/staff'
import { getRoomDetail } from '@/lib/rooms/service'
import { parseRoomInput } from '@/lib/rooms/validate'
import { badRequest, roomErrors, rpcErrorResponse, unauthorized } from '@/lib/api/respond'
import { LOGO_BUCKET } from '@/lib/storage/logo'
import { requestLocale } from '@/lib/i18n/server'
import { apiDict } from '@/lib/i18n/dict/api'

type Ctx = { params: Promise<{ id: string }> }

export async function GET(req: NextRequest, ctx: Ctx) {
  const locale = requestLocale(req)
  if (!(await requireStaff())) return unauthorized(locale)
  const { id } = await ctx.params
  const detail = await getRoomDetail(id)
  if (!detail) return Response.json({ error: apiDict[locale].room.room_not_found }, { status: 404 })
  return Response.json(detail)
}

/** Updates settings and statements. Game-shaping settings are refused while the room holds play data. */
export async function PATCH(req: NextRequest, ctx: Ctx) {
  const locale = requestLocale(req)
  const t = apiDict[locale]
  if (!(await requireStaff())) return unauthorized(locale)
  const { id } = await ctx.params

  const body = await req.json().catch(() => null)
  const parsed = parseRoomInput(body, { requireTraits: false }, locale)
  if (!parsed.ok) return badRequest(parsed.error)
  const input = parsed.value

  const supabase = createServiceRoleClient()
  const { error } = await supabase.rpc('update_room', {
    p_room_id: id,
    p_slug: input.slug,
    p_title: input.title,
    p_client_name: input.client_name,
    p_game_mode: input.game_mode,
    p_starting_coins: input.starting_coins,
    p_default_round_seconds: input.default_round_seconds,
    p_bid_step: input.bid_step,
    p_traits: input.traits,
  })
  if (error) return rpcErrorResponse(error, roomErrors(locale), t.fallback.saveRoom, 'update_room', locale)

  // The language is presentation only: it saves even while the game settings are locked.
  if (input.locale) {
    const { error: localeError } = await supabase.rpc('set_room_locale', { p_room_id: id, p_locale: input.locale })
    if (localeError) return rpcErrorResponse(localeError, roomErrors(locale), t.fallback.saveRoomLocale, 'set_room_locale', locale)
  }

  return Response.json({ success: true })
}

/**
 * Deletes a session that is not live, with all its play data and its logo
 * (delete_room, migration 015). A live session is refused (room_is_live).
 * Before 015 is applied the database refuses anything but an unused draft
 * (room_has_history), and that message is returned instead.
 */
export async function DELETE(req: NextRequest, ctx: Ctx) {
  const locale = requestLocale(req)
  const t = apiDict[locale]
  if (!(await requireStaff())) return unauthorized(locale)
  const { id } = await ctx.params

  const supabase = createServiceRoleClient()
  const { data: room } = await supabase.from('rooms').select('logo_path').eq('id', id).maybeSingle()
  if (!room) return Response.json({ error: t.room.room_not_found }, { status: 404 })

  const { error } = await supabase.rpc('delete_room', { p_room_id: id })
  if (error) return rpcErrorResponse(error, roomErrors(locale), t.fallback.deleteRoom, 'delete_room', locale)

  if (room.logo_path) {
    await supabase.storage.from(LOGO_BUCKET).remove([room.logo_path as string]).catch(() => {})
  }
  return Response.json({ success: true })
}
