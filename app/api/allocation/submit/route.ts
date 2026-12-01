import { NextRequest } from 'next/server'
import { createServiceRoleClient } from '@/lib/supabase/server'
import { badRequest, errorMap, rpcErrorResponse } from '@/lib/api/respond'
import { requestLocale } from '@/lib/i18n/server'
import { apiDict } from '@/lib/i18n/dict/api'

// Error codes raised by the submit_allocation stored procedure → HTTP status (text: apiDict.allocation).
const ALLOCATION_STATUS = {
  invalid_session:      401,
  room_mismatch:        403,
  room_not_live:        409,
  allocation_not_open:  409,
  round_not_open:       400,
  invalid_amount:       400,
  insufficient_balance: 400,
}

export async function POST(req: NextRequest) {
  // The phone sends its room's language (x-ui-locale): these errors are shown to participants.
  const locale = requestLocale(req)
  const t = apiDict[locale]
  const body = await req.json().catch(() => null)

  const allocations = body?.allocations
  if (!body?.sessionToken || !body?.roomId || !allocations || typeof allocations !== 'object' || Array.isArray(allocations)) {
    return badRequest(t.missingFields)
  }
  if (Object.keys(allocations).length > 100) return badRequest(t.allocation.invalid_amount)
  for (const amount of Object.values(allocations)) {
    if (!Number.isInteger(amount) || (amount as number) < 0) return badRequest(t.allocation.invalid_amount)
  }

  const supabase = createServiceRoleClient()
  const { data, error } = await supabase.rpc('submit_allocation', {
    p_session_token: String(body.sessionToken),
    p_room_id: body.roomId,
    p_allocations: allocations,
  })
  if (error) {
    return rpcErrorResponse(error, errorMap(ALLOCATION_STATUS, t.allocation), t.fallback.submitAllocation, 'submit_allocation', locale)
  }

  return Response.json({ success: true, totalAllocated: data?.[0]?.total_allocated ?? 0 })
}
