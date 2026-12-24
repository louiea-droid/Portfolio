// Shared pieces of the pages: project cards and the contact form.
import { useState } from 'react'
import { profile } from './content.js'
import { sfx } from './sound.js'

export function ProjectCards({ list }) {
  if (!list.length) return null
  return (
    <ul className="cards">
      {list.map((p) => (
        <li key={p.id}>
          <div className="card">
            {p.image && <img className="media" src={p.image} alt={p.alt ?? ''} loading="lazy" />}
            <span className="card-name">{p.name}<span>{p.year}</span></span>
            <strong>{p.title}</strong>
            <span>{p.summary}</span>
          </div>
        </li>
      ))}
    </ul>
  )
}

export function Contact() {
  const [copied, setCopied] = useState(false)
  const [status, setStatus] = useState({ state: 'idle', note: '' })

  async function copy() {
    try {
      await navigator.clipboard.writeText(profile.email)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      location.href = `mailto:${profile.email}`
    }
  }

  async function send(e) {
    e.preventDefault()
    const form = e.currentTarget
    setStatus({ state: 'sending', note: '' })
    try {
      const r = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.fromEntries(new FormData(form))),
      })
      const data = await r.json().catch(() => ({}))
      if (!r.ok) throw new Error(data.error || 'The message could not be sent.')
      form.reset()
      setStatus({ state: 'sent', note: "Message sent. I'll reply to the email you gave." })
      sfx.coin()
      dispatchEvent(new Event('guide:dance')) // the pixel guide celebrates
    } catch (err) {
      setStatus({ state: 'error', note: `${err.message} Email me directly at ${profile.email}.` })
    }
  }

  return (
    <div className="contact" id="get-in-touch">
      <h3>Have something to make?</h3>
      <p>Tell me what you need: a website, a 3D model, a poster or an edit.</p>

      <form className="contact-form" onSubmit={send}>
        <label>Name<input name="name" autoComplete="name" required maxLength={100} /></label>
        <label>Email<input name="email" type="email" autoComplete="email" required maxLength={200} /></label>
        <label className="wide">What are you working on?<textarea name="message" rows={5} required minLength={10} maxLength={5000} /></label>
        {/* Honeypot for bots; hidden from people and screen readers */}
        <input name="company" tabIndex={-1} autoComplete="off" className="hp" aria-hidden="true" />
        <div className="wide form-end">
          <button className="btn btn-primary" disabled={status.state === 'sending'}>
            {status.state === 'sending' ? 'Sending…' : 'Send message'}
          </button>
          <p className={`form-note ${status.state}`} role="status">{status.note}</p>
        </div>
      </form>

      <div className="contact-alt">
        <span>Or email me directly:</span>
        <a href={`mailto:${profile.email}`}>{profile.email}</a>
        <button className="btn" onClick={copy}>{copied ? 'Email copied' : 'Copy email'}</button>
      </div>
      {profile.links.length > 0 && (
        <ul className="links">
          {profile.links.map((l) => <li key={l.label}><a href={l.url} target="_blank" rel="noreferrer">{l.label}</a></li>)}
        </ul>
      )}
      <span className="sr-only" aria-live="polite">{copied ? 'Email copied to clipboard' : ''}</span>
    </div>
  )
}

