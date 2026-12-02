import { NextRequest } from 'next/server'
import { createServiceRoleClient } from '@/lib/supabase/server'
import { requireStaff } from '@/lib/auth/staff'
import { badRequest, errorMap, roomErrors, rpcErrorResponse, unauthorized } from '@/lib/api/respond'
import { requestLocale } from '@/lib/i18n/server'
import { apiDict } from '@/lib/i18n/dict/api'

const STATUS = {
  wrong_mode:              409,
  allocation_already_open: 409,
  no_traits:               409,
}

export async function POST(req: NextRequest) {
  const locale = requestLocale(req)
  const t = apiDict[locale]
  if (!(await requireStaff())) return unauthorized(locale)

  const body = await req.json().catch(() => null)
  if (!body?.roomId) return badRequest(t.missingRoomId)

  const supabase = createServiceRoleClient()
  const { data, error } = await supabase.rpc('open_allocation', { p_room_id: body.roomId })
  if (error) {
    const errors = { ...roomErrors(locale), ...errorMap(STATUS, t.openAllocation) }
    return rpcErrorResponse(error, errors, t.fallback.openAllocation, 'open_allocation', locale)
  }

  return Response.json({ success: true, roundCount: data?.[0]?.round_count ?? 0 })
}
