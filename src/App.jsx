import { useEffect, useRef, useState } from 'react'
import { profile, chapters, projects, process, stack, experience, about, quotes } from './content.js'
import { CHAPTERS } from './scene/progress.js'
import Stage from './scene/Stage.jsx'
import { GlossVisual, PosterVisual, EditorVisual, ViewportVisual, CodeVisual, DeviceVisual } from './visuals.jsx'

const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches

// Deep links: #work/<project id> opens that case study.
const projectFromHash = () => projects.find((p) => location.hash === `#work/${p.id}`) ?? null

export default function App() {
  const [active, setActive] = useState('intro')
  const [open, setOpen] = useState(projectFromHash)

  // Fade content in as it scrolls into view.
  useEffect(() => {
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) }
    }), { rootMargin: '0px 0px -10% 0px' })
    document.querySelectorAll('.reveal').forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [])

  // Which chapter is in the middle of the viewport.
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: '-45% 0px -50% 0px' },
    )
    CHAPTERS.forEach((id) => io.observe(document.getElementById(id)))
    return () => io.disconnect()
  }, [])

  // Theme the fixed nav from the chapter behind it.
  useEffect(() => { document.documentElement.dataset.chapter = active }, [active])

  // Keep the URL in sync so a single case study can be shared.
  useEffect(() => {
    if (open) history.replaceState(null, '', `#work/${open.id}`)
    else if (location.hash.startsWith('#work/')) history.replaceState(null, '', location.pathname + location.search)
  }, [open])

  useEffect(() => {
    const onHash = () => setOpen(projectFromHash())
    addEventListener('hashchange', onHash)
    return () => removeEventListener('hashchange', onHash)
  }, [])

  const cards = (id) => <ProjectCards list={projects.filter((p) => p.chapter === id)} onOpen={setOpen} />
  const [intro, graphic, image, model, web, ui, contact] = chapters

  return (
    <>
      <a className="skip" href="#graphic">Skip to the work</a>
      <ChapterNav active={active} />
      <Stage />
      <main>
        <section id="intro" className="chapter chapter-intro">
          <div className="chapter-text">
            <p className="intro-role">{profile.role}</p>
            <h1 className="intro-name">{intro.title}</h1>
            <p className="lede">{intro.lede}</p>
            <div className="intro-actions">
              <a className="btn btn-primary" href="#get-in-touch">Start a project</a>
              <p className="availability"><i aria-hidden="true" />{profile.availability}</p>
            </div>
          </div>
          <div className="visual" aria-hidden="true"><GlossVisual /></div>
          <a className="scroll-cue" href="#graphic">Scroll to see the work</a>
        </section>

        <Chapter c={graphic} visual={<PosterVisual />}>{cards('graphic')}</Chapter>
        <Chapter c={image} visual={<EditorVisual />}>
          {cards('image')}
          {projects.filter((p) => p.chapter === 'image' && p.compare).slice(0, 1).map((p) => <Compare key={p.id} {...p.compare} />)}
        </Chapter>
        <Chapter c={model} visual={<ViewportVisual />}>{cards('model')}</Chapter>
        <Chapter c={web} visual={<CodeVisual />}>
          {cards('web')}
          <ul className="stack" aria-label="Tools I use">{stack.map((s) => <li key={s}>{s}</li>)}</ul>
          <ol className="steps">
            {process.map((s) => <li key={s.title}><h3>{s.title}</h3><p>{s.text}</p></li>)}
          </ol>
        </Chapter>
        <Chapter c={ui} visual={<DeviceVisual items={projects.filter((p) => p.chapter === 'ui')} />}>{cards('ui')}</Chapter>

        <section id="contact" className="chapter chapter-contact">
          <div className="chapter-text">
            <h2><span className="num">{contact.number}</span>{contact.title}</h2>
            <div className="about-intro">
              {profile.photo.cutout ? (
                <div className="portrait-cutout">
                  <img src={profile.photo.cutout} alt={profile.photo.alt}
                    width={profile.photo.width} height={profile.photo.height} loading="lazy" decoding="async" />
                </div>
              ) : (
                <img className="portrait" src={profile.photo.src} alt={profile.photo.alt}
                  width={profile.photo.width} height={profile.photo.height} loading="lazy" decoding="async" />
              )}
              <div className="about-text reveal">{about.text.map((t) => <p key={t}>{t}</p>)}</div>
            </div>
            <dl className="facts">{about.facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
            {quotes.length > 0 && (
              <ul className="quotes" aria-label="What people say">
                {quotes.map((q) => (
                  <li key={q.name}>
                    <blockquote><p>{q.text}</p></blockquote>
                    <p className="quote-by"><strong>{q.name}</strong>{q.role}</p>
                  </li>
                ))}
              </ul>
            )}
            <ol className="timeline" aria-label="Experience">
              {experience.map((x) => (
                <li key={x.title}><span className="when">{x.years}</span><strong>{x.title}</strong><span>{x.org}</span></li>
              ))}
            </ol>
            <Contact />
          </div>
          <div className="visual" aria-hidden="true"><GlossVisual /></div>
        </section>
      </main>
      <footer className="footer">© {new Date().getFullYear()} {profile.name}</footer>
      {open && <CaseDialog project={open} onChange={setOpen} onClose={() => setOpen(null)} />}
    </>
  )
}

function Chapter({ c, children, visual }) {
  return (
    <section id={c.id} className={`chapter chapter-${c.id}`}>
      <div className="chapter-text">
        <h2><span className="num">{c.number}</span>{c.title}</h2>
        <p className="lede">{c.lede}</p>
        {children}
      </div>
      <div className="visual">{visual}</div>
    </section>
  )
}

function ChapterNav({ active }) {
  const menu = useRef(null)
  const current = chapters.find((c) => c.id === active && c.number)
  // Phones: the current chapter is a button that opens the full list.
  const closeOnPick = (e) => { if (e.target === e.currentTarget || e.target.closest('a')) menu.current.close() }
  return (
    <nav className="chapter-nav" aria-label="Chapters">
      <a href="#intro" className="nav-mark" aria-label={`${profile.name}, back to top`}>LA</a>
      <button type="button" className="nav-menu" aria-haspopup="dialog" onClick={() => menu.current.showModal()}>
        {current ? <><span className="num">{current.number}</span>{current.nav}</> : 'Chapters'}
        <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
      </button>
      <dialog ref={menu} className="chapter-menu" aria-label="Chapters" onClick={closeOnPick}>
        <ol>
          {chapters.filter((c) => c.number).map((c) => (
            <li key={c.id}><a href={`#${c.id}`} aria-current={active === c.id ? 'true' : undefined}><span className="num">{c.number}</span>{c.title}</a></li>
          ))}
          <li><a href="#get-in-touch">Contact</a></li>
        </ol>
        <form method="dialog"><button className="btn">Close</button></form>
      </dialog>
      <ol>
        {chapters.filter((c) => c.number).map((c) => (
          <li key={c.id}>
            <a href={`#${c.id}`} aria-current={active === c.id ? 'true' : undefined}>
              <span className="num">{c.number}</span><span className="label">{c.nav}</span>
            </a>
          </li>
        ))}
        <li><a href="#get-in-touch" className="nav-contact"><span className="label">Contact</span></a></li>
      </ol>
    </nav>
  )
}

function ProjectCards({ list, onOpen }) {
  if (!list.length) return null
  return (
    <ul className="cards">
      {list.map((p) => (
        <li key={p.id}>
          <button className="card" onClick={() => onOpen(p)} aria-haspopup="dialog">
            {p.image && <img className="media" src={p.image} alt={p.alt ?? ''} loading="lazy" />}
            <span className="card-name">{p.name}<span>{p.year}</span></span>
            <strong>{p.title}</strong>
            <span>{p.summary}</span>
          </button>
        </li>
      ))}
    </ul>
  )
}

function CaseDialog({ project, onChange, onClose }) {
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

function Contact() {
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
function Compare({ before, after, alt }) {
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
