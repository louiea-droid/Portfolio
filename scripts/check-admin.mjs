// Run: npm test. The admin: content rules, the login cookie, saved contact messages, the API's gate.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { validateContent } from '../api/_content.js'
import { makeToken, verifyToken, samePassword, readCookie } from '../api/_session.js'

// The committed content passes, unchanged.
const data = JSON.parse(readFileSync(new URL('../src/content.json', import.meta.url), 'utf8'))
const ok = validateContent(data)
assert.equal(ok.error, undefined, ok.error)
assert.deepEqual(ok.value, data, 'content.json is already in the shape the admin saves')

// Broken content is refused with the field's path.
const bad = (change, where) => {
  const d = structuredClone(data)
  change(d)
  const { error } = validateContent(d)
  assert.ok(error?.includes(where), `expected an error at ${where}, got ${error}`)
}
bad((d) => { delete d.projects[0].name }, 'projects[0].name')
bad((d) => { d.projects[1].id = d.projects[0].id }, 'projects[1].id')
bad((d) => { d.projects.find((p) => p.links).links[0].url = 'javascript:alert(1)' }, '.links[0].url')
bad((d) => { d.projects[0].image = '//evil.example/x.png' }, 'projects[0].image')
bad((d) => { d.projects[0].extra = 1 }, 'projects[0].extra')
bad((d) => { d.models3d[0].kind = 'game' }, 'models3d[0].kind')
bad((d) => { d.reel.videos.push({ src: '/x.mp4' }) }, 'reel.videos[0].title')
bad((d) => { delete d.projects.find((p) => p.chapter === 'web').stack }, 'a web project needs')
// Empty optional fields are dropped; a résumé link to an uploaded PDF or mailto is fine.
const d = structuredClone(data)
d.projects[0].image = ''
d.profile.links = [{ label: 'Résumé (PDF)', url: 'https://x.public.blob.vercel-storage.com/resume.pdf' }, { label: 'Email', url: 'mailto:a@b.co' }]
const kept = validateContent(d)
assert.equal(kept.error, undefined, kept.error)
assert.equal('image' in kept.value.projects[0], false)
console.log('content rules: ok')

// Login cookie: signed expiry; tampering, the wrong secret and expiry all fail.
const t = makeToken('s3cret', 1000)
assert.ok(verifyToken(t, 's3cret', 2000))
assert.ok(!verifyToken(t, 'other', 2000))
assert.ok(!verifyToken(t.replace(/^\d+/, '9'.repeat(15)), 's3cret', 2000))
assert.ok(!verifyToken(t, 's3cret', 1000 + 8 * 24 * 3600 * 1000))
assert.ok(!verifyToken(undefined, 's3cret') && !verifyToken(t, undefined, 2000))
assert.ok(samePassword('pw', 'pw') && !samePassword('pw', 'pW') && !samePassword(undefined, 'pw') && !samePassword('', ''))
assert.equal(readCookie({ headers: { cookie: 'a=1; admin=abc.def; b=2' } }), 'abc.def')
console.log('admin login: ok')

// A fake Upstash Redis (its REST API takes one command as a JSON array).
const store = new Map()
const redisApi = (cmd) => {
  const [op, key, ...rest] = cmd
  const h = store.get(key) ?? new Map()
  if (op === 'HSET') { h.set(rest[0], rest[1]); store.set(key, h); return 1 }
  if (op === 'HGET') return h.get(rest[0]) ?? null
  if (op === 'HGETALL') return [...h].flat()
  if (op === 'HDEL') { rest.forEach((f) => h.delete(f)); return 1 }
  if (op === 'GET') return store.get(key) ?? null
  if (op === 'INCR') { store.set(key, Number(store.get(key) ?? 0) + 1); return store.get(key) }
  if (op === 'DEL') { store.delete(key); return 1 }
  return 1 // EXPIRE
}
let resendUp = false
globalThis.fetch = async (url, init) => {
  if (url === 'https://redis.test') return { ok: true, json: async () => ({ result: redisApi(JSON.parse(init.body)) }) }
  if (String(url).includes('resend')) { if (!resendUp) throw new Error('offline'); return { ok: true } }
  throw new Error(`unexpected fetch ${url}`)
}
process.env.KV_REST_API_URL = 'https://redis.test'
process.env.KV_REST_API_TOKEN = 't'
const call = async (handler, req) => {
  const out = { headers: {} }
  const res = {
    status(c) { out.code = c; return this },
    json(b) { out.body = b; return this },
    setHeader(k, v) { out.headers[k] = v },
  }
  await handler({ headers: {}, query: {}, ...req }, res)
  return out
}

// Contact: saved even when the email fails.
const { default: contact } = await import('../api/contact.js')
process.env.RESEND_API_KEY = 'x'
const msg = { name: 'Ana', email: 'ana@example.com', message: 'We need a dashboard redesign.' }
assert.equal((await call(contact, { method: 'POST', body: msg })).code, 200)
assert.equal(store.get('messages').size, 1)
resendUp = true
assert.equal((await call(contact, { method: 'POST', body: { ...msg, company: 'spam' } })).code, 200)
assert.equal(store.get('messages').size, 1, 'honeypot messages are not saved')
console.log('saved messages: ok')

// Admin API: nothing without the cookie; 5 wrong passwords lock out; the inbox reads, marks and deletes.
const { default: admin } = await import('../api/admin.js')
process.env.ADMIN_PASSWORD = 'right'
process.env.ADMIN_SECRET = 'secret'
assert.equal((await call(admin, { method: 'GET', query: { op: 'messages' } })).code, 401)
assert.equal((await call(admin, { method: 'GET', query: { op: 'content' } })).code, 401)
assert.equal((await call(admin, { method: 'POST', query: { op: 'upload' } })).code, 401)
const login = (password) => call(admin, { method: 'POST', query: { op: 'login' }, headers: { 'x-forwarded-for': '1.2.3.4' }, body: { password } })
const good = await login('right')
assert.equal(good.code, 200)
const session = { cookie: good.headers['Set-Cookie'].split(';')[0] }
for (let i = 0; i < 5; i++) assert.equal((await login('wrong')).code, 401)
assert.equal((await login('right')).code, 429, 'locked out after 5 wrong tries')
const inbox = await call(admin, { method: 'GET', query: { op: 'messages' }, headers: session })
assert.equal(inbox.code, 200)
const [m] = inbox.body.messages
assert.equal(m.name, 'Ana')
assert.equal(m.read, false)
await call(admin, { method: 'PATCH', query: { op: 'messages' }, headers: session, body: { id: m.id, read: true } })
assert.equal((await call(admin, { method: 'GET', query: { op: 'messages' }, headers: session })).body.messages[0].read, true)
await call(admin, { method: 'DELETE', query: { op: 'messages', id: m.id }, headers: session })
assert.equal(store.get('messages').size, 0)
// Publishing refuses bad content before it reaches GitHub.
process.env.GITHUB_TOKEN = 'g'
process.env.GITHUB_REPO = 'o/r'
process.env.GITHUB_BRANCH = 'main'
const pub = await call(admin, { method: 'PUT', query: { op: 'content' }, headers: session, body: { data: { ...data, projects: 'x' }, sha: 'a' } })
assert.equal(pub.code, 400)
console.log('admin api: ok')
