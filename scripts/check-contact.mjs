// Run: npm test
import assert from 'node:assert/strict'
import { validate } from '../api/_validate.js'

const ok = { name: 'Ana', email: 'ana@example.com', message: 'We need a dashboard redesign.' }
assert.deepEqual(validate(ok).value, ok)
assert.deepEqual(validate({ ...ok, name: '  Ana  ' }).value.name, 'Ana')
assert.ok(validate({ ...ok, name: '' }).error)
assert.ok(validate({ ...ok, email: 'not-an-email' }).error)
assert.ok(validate({ ...ok, message: 'hi' }).error)
assert.ok(validate({ ...ok, message: 'x'.repeat(5001) }).error)
assert.ok(validate(undefined).error)

// The function itself: honeypot, method, missing key, Resend down, success. fetch is stubbed.
const { default: handler } = await import('../api/contact.js')
const call = async (req) => {
  const out = {}
  const res = { status(c) { out.code = c; return this }, json(b) { out.body = b; return this } }
  await handler(req, res)
  return out
}
let sent = 0
globalThis.fetch = async () => { sent++; return { ok: true } }
delete process.env.RESEND_API_KEY
assert.equal((await call({ method: 'GET' })).code, 405)
assert.equal((await call({ method: 'POST', body: ok })).code, 503)
process.env.RESEND_API_KEY = 'test'
assert.equal((await call({ method: 'POST', body: { ...ok, company: 'Acme' } })).code, 200)
assert.equal(sent, 0, 'a honeypot hit must not send')
assert.equal((await call({ method: 'POST', body: { ...ok, email: 'x' } })).code, 400)
assert.equal((await call({ method: 'POST', body: ok })).code, 200)
assert.equal(sent, 1)
globalThis.fetch = async () => { throw new Error('offline') }
assert.equal((await call({ method: 'POST', body: ok })).code, 502)
console.log('contact validation: ok')
