import { NextRequest } from 'next/server'
import { createServiceRoleClient } from '@/lib/supabase/server'
import { requireStaff } from '@/lib/auth/staff'
import { badRequest, errorMap, roomErrors, rpcErrorResponse, unauthorized } from '@/lib/api/respond'
import { requestLocale } from '@/lib/i18n/server'
import { apiDict } from '@/lib/i18n/dict/api'

const STATUS = {
  allocation_not_open: 409,
}

export async function POST(req: NextRequest) {
  const locale = requestLocale(req)
  const t = apiDict[locale]
  if (!(await requireStaff())) return unauthorized(locale)

  const body = await req.json().catch(() => null)
  if (!body?.roomId) return badRequest(t.missingRoomId)

  const supabase = createServiceRoleClient()
  // One atomic DB call: closes every open allocation round of the room,
  // records each trait's winners, charges every allocation, writes the ledger.
  const { data, error } = await supabase.rpc('close_allocation', { p_room_id: body.roomId })
  if (error) {
    const errors = { ...roomErrors(locale), ...errorMap(STATUS, t.closeAllocation) }
    return rpcErrorResponse(error, errors, t.fallback.closeAllocation, 'close_allocation', locale)
  }

  const result = data?.[0] ?? null
  return Response.json({
    success: true,
    roundsClosed: result?.rounds_closed ?? 0,
    participantsCharged: result?.participants_charged ?? 0,
    totalCharged: result?.total_charged ?? 0,
    tiedTraits: result?.tied_traits ?? 0,
  })
}
