import { NextRequest } from 'next/server'
import { createServiceRoleClient } from '@/lib/supabase/server'
import { requireStaff } from '@/lib/auth/staff'
import { listRooms } from '@/lib/rooms/service'
import { parseRoomInput } from '@/lib/rooms/validate'
import { badRequest, roomErrors, rpcErrorResponse, unauthorized } from '@/lib/api/respond'
import { getStaffLocale, requestLocale } from '@/lib/i18n/server'
import { apiDict } from '@/lib/i18n/dict/api'

export async function GET() {
  const locale = await getStaffLocale()
  if (!(await requireStaff())) return unauthorized(locale)
  try {
    return Response.json({ rooms: await listRooms() })
  } catch (err) {
    console.error(err)
    return Response.json({ error: apiDict[locale].fallback.loadRooms }, { status: 500 })
  }
}

/** Creates a draft room with its settings and statements. */
export async function POST(req: NextRequest) {
  const locale = requestLocale(req)
  const t = apiDict[locale]
  const staff = await requireStaff()
  if (!staff) return unauthorized(locale)

  const body = await req.json().catch(() => null)
  const parsed = parseRoomInput(body, { requireTraits: true }, locale)
  if (!parsed.ok) return badRequest(parsed.error)
  const input = parsed.value

  const supabase = createServiceRoleClient()
  const { data, error } = await supabase.rpc('create_room', {
    p_slug: input.slug,
    p_title: input.title,
    p_client_name: input.client_name,
    p_game_mode: input.game_mode,
    p_starting_coins: input.starting_coins,
    p_default_round_seconds: input.default_round_seconds,
    p_bid_step: input.bid_step,
    p_created_by_email: staff.email,
    p_traits: input.traits ?? [],
  })
  if (error) return rpcErrorResponse(error, roomErrors(locale), t.fallback.createRoom, 'create_room', locale)
  const roomId = data as string

  // A new room starts in Hebrew (the column default); set English separately (migration 014).
  if (input.locale && input.locale !== 'he') {
    const { error: localeError } = await supabase.rpc('set_room_locale', { p_room_id: roomId, p_locale: input.locale })
    if (localeError) return rpcErrorResponse(localeError, roomErrors(locale), t.fallback.saveRoomLocale, 'set_room_locale', locale)
  }

  return Response.json({ success: true, roomId }, { status: 201 })
}
