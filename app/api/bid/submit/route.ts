import { NextRequest } from 'next/server'
import { createServiceRoleClient } from '@/lib/supabase/server'
import { badRequest, errorMap, rpcErrorResponse } from '@/lib/api/respond'
import { requestLocale } from '@/lib/i18n/server'
import { apiDict } from '@/lib/i18n/dict/api'

// Error codes raised by the submit_bid stored procedure → HTTP status (text: apiDict.bid).
const BID_STATUS = {
  invalid_session:      401,
  room_mismatch:        403,
  room_not_live:        409,
  round_not_found:      404,
  wrong_mode:           400,
  round_not_open:       400,
  invalid_amount:       400,
  insufficient_balance: 400,
  bid_not_higher:       400,
}

export async function POST(req: NextRequest) {
  // The phone sends its room's language (x-ui-locale): these errors are shown to participants.
  const locale = requestLocale(req)
  const t = apiDict[locale]
  const body = await req.json().catch(() => null)
  if (!body?.sessionToken || !body?.roomId || !body?.roundId || body?.amount == null) {
    return badRequest(t.missingFields)
  }

  const amount = Number(body.amount)
  if (!Number.isInteger(amount) || amount <= 0) return badRequest(t.bid.invalid_amount)

  const supabase = createServiceRoleClient()
  // One atomic DB call: resolves the session, checks it belongs to the
  // room, share-locks the round (serialised against close_auction_round),
  // validates balance and raise, then upserts the bid.
  const { error } = await supabase.rpc('submit_bid', {
    p_session_token: String(body.sessionToken),
    p_room_id: body.roomId,
    p_round_id: body.roundId,
    p_amount: amount,
  })
  if (error) return rpcErrorResponse(error, errorMap(BID_STATUS, t.bid), t.fallback.submitBid, 'submit_bid', locale)

  return Response.json({ success: true, amount })
}
