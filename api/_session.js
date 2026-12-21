// The admin's login: a cookie holding an expiry time signed with ADMIN_SECRET (HMAC-SHA256).
// Changing ADMIN_SECRET on Vercel logs every session out.
import { createHmac, timingSafeEqual } from 'node:crypto'

const WEEK = 7 * 24 * 3600 * 1000
const sign = (s, secret) => createHmac('sha256', secret).update(s).digest('base64url')
const same = (a, b) => {
  const h = (x) => createHmac('sha256', 'compare').update(String(x)).digest() // equal lengths for timingSafeEqual
  return timingSafeEqual(h(a), h(b))
}

export const makeToken = (secret, now = Date.now()) => { const exp = String(now + WEEK); return `${exp}.${sign(exp, secret)}` }
export function verifyToken(token, secret, now = Date.now()) {
  const [exp, sig] = String(token ?? '').split('.')
  return Boolean(secret && exp && sig && same(sig, sign(exp, secret)) && Number(exp) > now)
}
export const samePassword = (given, real) => Boolean(real) && same(given ?? '', real)

export const cookie = (token, maxAge) =>
  `admin=${token}; HttpOnly; Secure; SameSite=Strict; Path=/api/admin; Max-Age=${maxAge}`
export const readCookie = (req) => /(?:^|;\s*)admin=([^;]+)/.exec(req.headers?.cookie ?? '')?.[1]
