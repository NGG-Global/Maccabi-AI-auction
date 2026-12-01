import { NextRequest } from 'next/server'
import { randomUUID } from 'crypto'
import { createServiceRoleClient } from '@/lib/supabase/server'
import { badRequest, errorMap, rpcErrorResponse } from '@/lib/api/respond'
import { requestLocale } from '@/lib/i18n/server'
import { apiDict } from '@/lib/i18n/dict/api'

// Error codes raised by register_participant → HTTP status (text: apiDict.register).
const STATUS = {
  room_not_found:  404,
  room_not_live:   409,
  invalid_name:    400,
  invalid_session: 500,
}

export async function POST(req: NextRequest) {
  // The join page sends its room's language (x-ui-locale): these errors are shown to participants.
  const locale = requestLocale(req)
  const t = apiDict[locale]
  const body = await req.json().catch(() => null)
  if (!body?.roomId || !body?.displayName) return badRequest(t.missingFields)

  const displayName = String(body.displayName).trim()
  if (displayName.length < 2 || displayName.length > 40) return badRequest(t.register.invalid_name)

  const sessionToken = randomUUID()
  const supabase = createServiceRoleClient()

  // One atomic DB call: verifies the room is live, creates the participant
  // with the room's starting coins, the private session row and the
  // opening ledger entry.
  const { data, error } = await supabase.rpc('register_participant', {
    p_room_id: body.roomId,
    p_display_name: displayName,
    p_session_token: sessionToken,
  })
  if (error) {
    return rpcErrorResponse(error, errorMap(STATUS, t.register), t.fallback.registerParticipant, 'register_participant', locale)
  }

  const row = data?.[0]
  if (!row?.participant_id) return Response.json({ error: t.fallback.registerParticipant }, { status: 500 })

  return Response.json({
    participantId: row.participant_id,
    sessionToken,
    walletBalance: row.wallet_balance,
  })
}
