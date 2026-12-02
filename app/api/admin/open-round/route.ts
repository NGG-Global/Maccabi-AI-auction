import { NextRequest } from 'next/server'
import { createServiceRoleClient } from '@/lib/supabase/server'
import { requireStaff } from '@/lib/auth/staff'
import { badRequest, errorMap, roomErrors, rpcErrorResponse, unauthorized } from '@/lib/api/respond'
import { requestLocale } from '@/lib/i18n/server'
import { apiDict } from '@/lib/i18n/dict/api'

const STATUS = {
  wrong_mode:        409,
  trait_unavailable: 409,
}

export async function POST(req: NextRequest) {
  const locale = requestLocale(req)
  const t = apiDict[locale]
  if (!(await requireStaff())) return unauthorized(locale)

  const body = await req.json().catch(() => null)
  if (!body?.roomId || !body?.traitId) return badRequest(t.missingFields)

  const supabase = createServiceRoleClient()
  // One atomic DB call: checks the room is live, locks the trait, marks it
  // used, inserts the round and updates current_round_id.
  const { data, error } = await supabase.rpc('open_auction_round', {
    p_room_id: body.roomId,
    p_trait_id: body.traitId,
  })
  if (error) {
    const errors = { ...roomErrors(locale), ...errorMap(STATUS, t.openRound) }
    return rpcErrorResponse(error, errors, t.fallback.openRound, 'open_auction_round', locale)
  }

  const roundId = data?.[0]?.round_id ?? null
  if (!roundId) return Response.json({ error: t.fallback.openRound }, { status: 500 })
  return Response.json({ success: true, roundId })
}
