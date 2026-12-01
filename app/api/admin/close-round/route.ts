import { NextRequest } from 'next/server'
import { createServiceRoleClient } from '@/lib/supabase/server'
import { requireStaff } from '@/lib/auth/staff'
import { badRequest, errorMap, rpcErrorResponse, unauthorized } from '@/lib/api/respond'
import { requestLocale } from '@/lib/i18n/server'
import { apiDict } from '@/lib/i18n/dict/api'

const STATUS = {
  round_not_open: 409,
}

export async function POST(req: NextRequest) {
  const locale = requestLocale(req)
  const t = apiDict[locale]
  if (!(await requireStaff())) return unauthorized(locale)

  const body = await req.json().catch(() => null)
  if (!body?.roomId || !body?.roundId) return badRequest(t.missingRoomOrRoundId)

  const supabase = createServiceRoleClient()
  // One atomic DB call: locks the round (must belong to the room), closes
  // it, charges the winner, writes the ledger and marks the trait used.
  const { data, error } = await supabase.rpc('close_auction_round', {
    p_room_id: body.roomId,
    p_round_id: body.roundId,
  })
  if (error) return rpcErrorResponse(error, errorMap(STATUS, t.closeRound), t.fallback.closeRound, 'close_auction_round', locale)

  const result = data?.[0] ?? null
  return Response.json({
    success: true,
    winnerId: result?.winner_id ?? null,
    winningAmount: result?.winning_amount ?? null,
    bidderCount: result?.bidder_count ?? 0,
  })
}
