import { NextRequest } from 'next/server'
import { createServiceRoleClient } from '@/lib/supabase/server'
import { requireStaff } from '@/lib/auth/staff'
import { badRequest, roomErrors, rpcErrorResponse, unauthorized } from '@/lib/api/respond'
import { requestLocale } from '@/lib/i18n/server'
import { apiDict } from '@/lib/i18n/dict/api'

/**
 * Resets ONE room: its participants, bids, rounds, winners and ledger are
 * deleted in a single transaction and its statements are marked unused.
 * Other rooms are untouched; settings and status of this room are kept.
 */
export async function POST(req: NextRequest) {
  const locale = requestLocale(req)
  const t = apiDict[locale]
  if (!(await requireStaff())) return unauthorized(locale)

  const body = await req.json().catch(() => null)
  if (!body?.roomId) return badRequest(t.missingRoomId)

  const supabase = createServiceRoleClient()
  const { data, error } = await supabase.rpc('reset_room', { p_room_id: body.roomId })
  if (error) return rpcErrorResponse(error, roomErrors(locale), t.fallback.resetRoom, 'reset_room', locale)

  const result = data?.[0] ?? null
  return Response.json({
    success: true,
    participantsRemoved: result?.participants_removed ?? 0,
    roundsRemoved: result?.rounds_removed ?? 0,
  })
}
