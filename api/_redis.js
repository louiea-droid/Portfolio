// Upstash Redis over its REST API (no SDK). Vercel's Upstash integration sets KV_REST_API_URL/TOKEN.
const URL_ = () => process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL
const TOKEN = () => process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN

export const hasRedis = () => Boolean(URL_() && TOKEN())

// redis(['HSET', 'k', 'f', 'v']) → result. Throws when Redis is missing or refuses.
export async function redis(command) {
  if (!hasRedis()) throw new Error('Redis is not set up.')
  const r = await fetch(URL_(), {
    method: 'POST',
    headers: { Authorization: `Bearer ${TOKEN()}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(command),
  })
  const out = await r.json().catch(() => ({}))
  if (!r.ok || out.error) throw new Error(out.error || `Redis answered ${r.status}`)
  return out.result
}

// Contact messages: one hash, field = id (sortable by time), value = the message as JSON.
export const MESSAGES = 'messages'
export const newId = () => `${Date.now().toString(36).padStart(9, '0')}-${Math.random().toString(36).slice(2, 8)}`
