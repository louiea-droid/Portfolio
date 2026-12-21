// The admin's API, one function (Hobby allows 12): /api/admin?op=login|logout|me|content|upload|messages
// Env: ADMIN_PASSWORD, ADMIN_SECRET, GITHUB_TOKEN (this repo, Contents read/write), GITHUB_REPO (owner/name),
// GITHUB_BRANCH, BLOB_READ_WRITE_TOKEN (Blob store), KV_REST_API_URL/TOKEN (Upstash Redis). See CLAUDE.md.
import { handleUpload } from '@vercel/blob/client'
import { validateContent } from './_content.js'
import { cookie, makeToken, readCookie, samePassword, verifyToken } from './_session.js'
import { MESSAGES, hasRedis, redis } from './_redis.js'

const env = process.env
const MB = 1024 * 1024
// What can be uploaded: by file extension, its content types and size cap.
const FILES = [
  [/\.(jpe?g|png|webp|gif|avif)$/i, ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'], 5 * MB],
  [/\.glb$/i, ['model/gltf-binary', 'application/octet-stream'], 30 * MB],
  // Free Blob transfer is ~10 GB a month; long videos belong on YouTube (a video field also takes an https link).
  [/\.(mp4|webm)$/i, ['video/mp4', 'video/webm'], 25 * MB],
  [/\.pdf$/i, ['application/pdf'], 5 * MB],
]

const missing = (...names) => names.filter((n) => !env[n])
const signedIn = (req) => verifyToken(readCookie(req), env.ADMIN_SECRET)

async function github(method, body) {
  const url = `https://api.github.com/repos/${env.GITHUB_REPO}/contents/src/content.json`
  const r = await fetch(method === 'GET' ? `${url}?ref=${encodeURIComponent(env.GITHUB_BRANCH)}` : url, {
    method,
    headers: {
      Authorization: `Bearer ${env.GITHUB_TOKEN}`, Accept: 'application/vnd.github+json',
      'User-Agent': 'portfolio-admin', 'X-GitHub-Api-Version': '2022-11-28', 'Content-Type': 'application/json',
    },
    body: body && JSON.stringify({ ...body, branch: env.GITHUB_BRANCH }),
  })
  return { status: r.status, json: await r.json().catch(() => ({})) }
}

async function login(req, res) {
  const off = missing('ADMIN_PASSWORD', 'ADMIN_SECRET')
  if (off.length || !hasRedis()) return res.status(503).json({ error: `Set up ${[...off, ...(hasRedis() ? [] : ['Redis'])].join(', ')} on Vercel first.` })
  // 5 wrong passwords lock that address out for 15 minutes.
  const key = `login:${String(req.headers['x-forwarded-for'] ?? 'local').split(',')[0].trim()}`
  if (Number(await redis(['GET', key])) >= 5) return res.status(429).json({ error: 'Too many tries. Wait 15 minutes.' })
  if (!samePassword(req.body?.password, env.ADMIN_PASSWORD)) {
    await redis(['INCR', key])
    await redis(['EXPIRE', key, 900])
    return res.status(401).json({ error: 'Wrong password.' })
  }
  await redis(['DEL', key])
  res.setHeader('Set-Cookie', cookie(makeToken(env.ADMIN_SECRET), 7 * 24 * 3600))
  return res.status(200).json({ ok: true })
}

async function content(req, res) {
  const off = missing('GITHUB_TOKEN', 'GITHUB_REPO', 'GITHUB_BRANCH')
  if (off.length) return res.status(503).json({ error: `Set up ${off.join(', ')} on Vercel first.` })
  if (req.method === 'GET') {
    const { status, json } = await github('GET')
    if (status !== 200) return res.status(502).json({ error: `GitHub answered ${status}: ${json.message ?? ''}` })
    return res.status(200).json({ data: JSON.parse(Buffer.from(json.content, 'base64').toString('utf8')), sha: json.sha })
  }
  if (req.method !== 'PUT') return res.status(405).json({ error: 'Use GET or PUT.' })
  const { error, value } = validateContent(req.body?.data)
  if (error) return res.status(400).json({ error })
  const { status, json } = await github('PUT', {
    message: 'Update content from the admin',
    content: Buffer.from(JSON.stringify(value, null, 2) + '\n').toString('base64'),
    sha: req.body.sha,
  })
  if (status === 409 || status === 422) return res.status(409).json({ error: 'The content changed since you opened it. Reload, then make your edit again.' })
  if (status !== 200 && status !== 201) return res.status(502).json({ error: `GitHub answered ${status}: ${json.message ?? ''}` })
  return res.status(200).json({ sha: json.content.sha, data: value })
}

async function upload(req, res) {
  if (!env.BLOB_READ_WRITE_TOKEN) return res.status(503).json({ error: 'Connect a Blob store on Vercel first.' })
  try {
    // No onUploadCompleted: Blob never calls back, so every request here is the signed-in browser asking for a token.
    const json = await handleUpload({
      body: req.body,
      request: req,
      onBeforeGenerateToken: async (pathname) => {
        const rule = FILES.find(([re]) => re.test(pathname))
        if (!rule) throw new Error('Upload an image, .glb model, .mp4/.webm video or PDF.')
        return { allowedContentTypes: rule[1], maximumSizeInBytes: rule[2], addRandomSuffix: true }
      },
    })
    return res.status(200).json(json)
  } catch (e) {
    return res.status(400).json({ error: e.message })
  }
}

async function messages(req, res) {
  if (!hasRedis()) return res.status(503).json({ error: 'Set up Redis on Vercel first.' })
  const id = String(req.query?.id ?? req.body?.id ?? '')
  if (req.method === 'GET') {
    const flat = (await redis(['HGETALL', MESSAGES])) ?? []
    const list = []
    for (let i = 0; i < flat.length; i += 2) list.push({ ...JSON.parse(flat[i + 1]), id: flat[i] })
    list.sort((a, b) => (a.id < b.id ? 1 : -1))
    // Keep the newest 500.
    if (list.length > 500) await redis(['HDEL', MESSAGES, ...list.splice(500).map((m) => m.id)])
    return res.status(200).json({ messages: list })
  }
  if (req.method === 'PATCH') {
    const raw = await redis(['HGET', MESSAGES, id])
    if (!raw) return res.status(404).json({ error: 'No such message.' })
    await redis(['HSET', MESSAGES, id, JSON.stringify({ ...JSON.parse(raw), read: Boolean(req.body?.read) })])
    return res.status(200).json({ ok: true })
  }
  if (req.method === 'DELETE') {
    await redis(['HDEL', MESSAGES, id])
    return res.status(200).json({ ok: true })
  }
  return res.status(405).json({ error: 'Use GET, PATCH or DELETE.' })
}

export default async function handler(req, res) {
  const op = req.query?.op
  try {
    if (op === 'login') return req.method === 'POST' ? await login(req, res) : res.status(405).json({ error: 'Use POST.' })
    if (op === 'logout') {
      res.setHeader('Set-Cookie', cookie('', 0))
      return res.status(200).json({ ok: true })
    }
    if (!signedIn(req)) return res.status(401).json({ error: 'Log in first.' })
    if (op === 'me') return res.status(200).json({ ok: true })
    if (op === 'content') return await content(req, res)
    if (op === 'upload') return req.method === 'POST' ? await upload(req, res) : res.status(405).json({ error: 'Use POST.' })
    if (op === 'messages') return await messages(req, res)
    return res.status(404).json({ error: 'Unknown action.' })
  } catch (e) {
    console.error(e)
    return res.status(502).json({ error: 'Something went wrong talking to GitHub, Blob or Redis. Try again.' })
  }
}
