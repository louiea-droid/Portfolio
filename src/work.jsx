// Shared pieces of the pages: project cards, the case-study dialog, the contact form, before/after.
import { useEffect, useRef, useState } from 'react'
import { profile, projects } from './content.js'

const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches

export function ProjectCards({ list, onOpen }) {
  if (!list.length) return null
  return (
    <ul className="cards">
      {list.map((p) => (
        <li key={p.id}>
          {/* Without onOpen (the case-study popup is off) a card is plain text. */}
          {(() => {
            const inner = <>
              {p.image && <img className="media" src={p.image} alt={p.alt ?? ''} loading="lazy" />}
              <span className="card-name">{p.name}<span>{p.year}</span></span>
              <strong>{p.title}</strong>
              <span>{p.summary}</span>
            </>
            return onOpen
              ? <button className="card" onClick={() => onOpen(p)} aria-haspopup="dialog">{inner}</button>
              : <div className="card">{inner}</div>
          })()}
        </li>
      ))}
    </ul>
  )
}

export function CaseDialog({ project, onChange, onClose }) {
  const dialog = useRef(null)
  const idx = projects.indexOf(project)
  const go = (d) => onChange(projects[(idx + d + projects.length) % projects.length])

  useEffect(() => { if (!dialog.current.open) dialog.current.showModal() }, [])

  return (
    <dialog
      ref={dialog}
      className="case"
      aria-labelledby="case-title"
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') go(-1)
        if (e.key === 'ArrowRight') go(1)
      }}
    >
      <div className="case-bar">
        <span className="case-count">{idx + 1} of {projects.length}</span>
        <button className="icon-btn" onClick={() => go(-1)} aria-label="Previous project">
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
        </button>
        <button className="icon-btn" onClick={() => go(1)} aria-label="Next project">
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
        </button>
        <form method="dialog">
          <button className="icon-btn" aria-label="Close" autoFocus>
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </form>
      </div>
      <div className="case-inner" key={project.id}>
        {project.video ? (
          <video className="media" src={project.video} poster={project.image} aria-label={project.alt}
            controls muted loop playsInline autoPlay={!reducedMotion()} />
        ) : project.image && (
          <img className="media" src={project.image} alt={project.alt ?? ''} />
        )}
        <div className="case-text">
          <p className="card-name">{project.name}</p>
          <h2 id="case-title">{project.title}</h2>
          <p>{project.details}</p>
          <dl>
            <div><dt>Role</dt><dd>{project.role}</dd></div>
            <div><dt>When</dt><dd>{project.year}</dd></div>
            <div><dt>Result</dt><dd>{project.outcome}</dd></div>
          </dl>
          {project.links?.length > 0 && (
            <p className="case-links">
              {project.links.map((l) => (
                <a key={l.url} className="btn" href={l.url} target="_blank" rel="noreferrer">{l.label}</a>
              ))}
            </p>
          )}
        </div>
        {project.compare && <Compare {...project.compare} />}
        {project.gallery && (
          <div className="gallery">
            {project.gallery.map((g) => <img key={g.src} src={g.src} alt={g.alt} loading="lazy" />)}
          </div>
        )}
      </div>
    </dialog>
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

// Before/after: the "before" image is clipped to the left of the divider. A native range input
// sits on top, so it works with mouse, touch and keyboard.
export function Compare({ before, after, alt }) {
  const [pos, setPos] = useState(50)
  return (
    <figure className="compare" style={{ '--pos': `${pos}%` }}>
      <img src={after} alt={`${alt}, after editing`} loading="lazy" />
      <img className="compare-before" src={before} alt={`${alt}, before editing`} loading="lazy" />
      <span className="compare-tag" aria-hidden="true">Before</span>
      <span className="compare-tag after" aria-hidden="true">After</span>
      <input type="range" min="0" max="100" value={pos} onChange={(e) => setPos(Number(e.target.value))}
        aria-label="Before and after" aria-valuetext={`${pos}% before`} />
    </figure>
  )
}
