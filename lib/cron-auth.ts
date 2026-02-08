import { timingSafeEqual } from 'crypto'

/**
 * Verifies the request is authorized with the CRON_SECRET (Bearer token).
 * Uses timing-safe comparison to avoid timing attacks.
 */
export function verifyCronSecret(request: Request): boolean {
  const authHeader = request.headers.get('authorization')
  const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null
  const secret = process.env.CRON_SECRET
  if (!secret || !token) return false
  if (token.length !== secret.length) return false
  const a = Buffer.from(token, 'utf8')
  const b = Buffer.from(secret, 'utf8')
  return a.length === b.length && timingSafeEqual(a, b)
}
