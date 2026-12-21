// Vercel serverless function: POST /api/contact → emails the message via Resend.
// Needs env vars on Vercel: RESEND_API_KEY (and optionally CONTACT_TO).
import { validate } from './_validate.js'
import { MESSAGES, hasRedis, newId, redis } from './_redis.js'

const TO = process.env.CONTACT_TO || 'eiuol.web@gmail.com'

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Use POST.' })

  const body = req.body ?? {}
  // Honeypot: real visitors never see or fill the "company" field.
  if (body.company) return res.status(200).json({ ok: true })

  const { error, value } = validate(body)
  if (error) return res.status(400).json({ error })

  // Saved first (the admin's inbox), so a failed email never loses a message.
  let saved = false
  if (hasRedis()) {
    try {
      await redis(['HSET', MESSAGES, newId(), JSON.stringify({ ...value, at: new Date().toISOString(), read: false })])
      saved = true
    } catch (e) {
      console.error(e)
    }
  }

  if (!process.env.RESEND_API_KEY) {
    return saved ? res.status(200).json({ ok: true }) : res.status(503).json({ error: 'The contact form is not set up yet.' })
  }

  // ponytail: no rate limiting; add Vercel Firewall rate rules if spam shows up.
  // shortcut: Resend's test sender (onboarding@resend.dev) only delivers to the Resend account's own
  // email, so TO must be that address; verify a domain in Resend and send from it before changing TO.
  let r
  try {
    r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: 'Portfolio <onboarding@resend.dev>',
        to: [TO],
        reply_to: value.email,
        subject: `Portfolio message from ${value.name}`,
        text: `${value.message}\n\n— ${value.name} <${value.email}>`,
      }),
    })
  } catch {
    r = null // Resend unreachable: same answer as a refused send
  }

  if (!r?.ok && !saved) return res.status(502).json({ error: 'The message could not be sent.' })
  return res.status(200).json({ ok: true })
}
