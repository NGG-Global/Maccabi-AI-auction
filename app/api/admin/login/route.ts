import { NextRequest } from 'next/server'
import { isNggStaffEmail, normalizeEmail, secretsMatch } from '@/lib/auth/staff-core'
import { setStaffCookie, staffAuthConfigured } from '@/lib/auth/staff'
import { checkLoginRateLimit, clientIp, recordFailedLogin } from '@/lib/auth/rate-limit'
import { requestLocale } from '@/lib/i18n/server'
import { apiDict } from '@/lib/i18n/dict/api'

/**
 * Staff login: e-mail on the NGG domain + the shared staff password.
 * The password check is constant-time; failures are rate-limited per IP
 * and answered with one generic message, so nothing reveals which part
 * was wrong.
 */
export async function POST(req: NextRequest) {
  const t = apiDict[requestLocale(req)].login
  if (!staffAuthConfigured()) {
    return Response.json({ error: t.notConfigured }, { status: 503 })
  }

  const ip = clientIp(req)
  const limit = await checkLoginRateLimit(ip)
  if (!limit.allowed) {
    return Response.json(
      { error: t.tooManyAttempts(Math.ceil(limit.retryAfterSeconds / 60)) },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } },
    )
  }

  const body = await req.json().catch(() => null)
  const email = normalizeEmail(body?.email)
  const password = typeof body?.password === 'string' ? body.password : ''

  const emailOk = isNggStaffEmail(email)
  // Always run the comparison so timing does not depend on the e-mail check.
  const passwordOk = await secretsMatch(password, process.env.NGG_STAFF_PASSWORD!)

  if (!emailOk || !passwordOk || password.length === 0) {
    await recordFailedLogin(ip)
    return Response.json({ error: t.badCredentials }, { status: 401 })
  }

  const session = await setStaffCookie(email)
  return Response.json({ success: true, email: session.email })
}
