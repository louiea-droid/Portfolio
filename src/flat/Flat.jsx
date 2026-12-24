// The classic site: a nav bar and sections you scroll. Section ids are the folder's page ids,
// so #web or #work/<id> lands in the same place in either version.
import { useEffect, useRef, useState } from 'react'
import { profile, chapters, projects, models3d, experience, tools, about, reel } from '../content.js'
import { Contact } from '../work.jsx'
import { leave } from '../portal.js'
import Logo from './Logo.jsx'
import Pixel from './Pixel.jsx'
import Field from './Field.jsx'
import './flat.css'

const RESUME = '/resume.pdf'
const RESUME_NAME = 'Louie Apolinario Resume 2026.pdf'
// [section id, nav label, link target]. About is the top of the contact section.
const NAV = [['web', 'Web', '#web'], ['model', '3D', '#model'], ['graphic', 'Graphic', '#graphic'], ['image', 'Photo & video', '#image'], ['contact', 'About', '#about']]
const KIND = { website: 'Website', webapp: 'Web app', app: 'Android app' }
const chapter = (id) => chapters.find((c) => c.id === id)
const inChapter = (id) => projects.filter((p) => p.chapter === id)
const shotsOf = (p) => [p.image && { src: p.image, alt: p.alt }, ...(p.gallery ?? [])].filter(Boolean)
const allTools = [...new Set(Object.values(tools).flat())]

// The two versions of the site, as the switch names and explains them.
const VERSIONS = [
  ['classic', 'Classic site', 'Classic site: everything on one scrolling page'],
  ['folder', 'Play the game', 'Game version: press start and pixel Louie walks you through it'],
]

// One button that says where it goes: the game from Classic, the Classic site from the game.
const ICONS = {
  folder: <><path d="M4.5 5h7a3 3 0 0 1 3 3v1.5a2.5 2.5 0 0 1-4.5 1.5L9 10H7l-1 1a2.5 2.5 0 0 1-4.5-1.5V8a3 3 0 0 1 3-3z" /><path d="M5 7v2M4 8h2" /><path d="M11 7.5h.01M10 8.5h.01" /></>,
  classic: <><path d="M3.5 2h9v12h-9z" /><path d="M5.5 5h5M5.5 8h5M5.5 11h3" /></>,
}
export function ModeSwitch({ mode }) {
  const [to, label, about] = VERSIONS.find(([m]) => m !== mode)
  return (
    <button type="button" className="mode" title={about} onClick={() => leave(to)}>
      <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round">{ICONS[to]}</svg>
      {label}
    </button>
  )
}

function Head({ id, lede }) {
  const c = chapter(id)
  return (
    <header className="f-head">
      <h2>{c.title}</h2>
      {(lede ?? c.lede) && <p>{lede ?? c.lede}</p>}
    </header>
  )
}

const Links = ({ p }) => p.links?.length > 0 && (
  <p className="f-links">{p.links.map((l) => <a key={l.url} href={l.url} target="_blank" rel="noreferrer">{l.label}<span className="sr-only">: {p.name} (opens in a new tab)</span></a>)}</p>
)

// Stack and features open in a pop-up (native <dialog>: traps focus, Esc closes), so the page never shifts.
function More({ p }) {
  const box = useRef(null)
  if (!p.stack?.length && !p.features?.length) return null
  const close = () => box.current.close()
  return (
    <>
      <button type="button" className="f-btn f-small" aria-haspopup="dialog" onClick={() => box.current.showModal()}>
        Stack and features<span className="sr-only">: {p.name}</span>
      </button>
      <dialog className="f-pop" ref={box} aria-labelledby={`pop-${p.id}`} onClick={(e) => { if (e.target === box.current) close() }}>
        <header className="f-pop-head">
          <div>
            <p className="f-kind">{KIND[p.kind]}, {p.year}</p>
            <h3 id={`pop-${p.id}`}>{p.name}</h3>
          </div>
          <button type="button" className="f-pop-close" onClick={close} aria-label="Close">✕</button>
        </header>
        <div className="f-pop-body">
          {p.features?.length > 0 && <><h4>What it does</h4><ul className="f-features">{p.features.map((f) => <li key={f}>{f}</li>)}</ul></>}
          {p.stack?.length > 0 && <><h4>What it runs on</h4><dl className="f-stack">{p.stack.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl></>}
        </div>
        {p.links?.length > 0 && <footer className="f-pop-foot"><Links p={p} /></footer>}
      </dialog>
    </>
  )
}

const Actions = ({ p }) => <div className="f-row"><More p={p} /><Links p={p} /></div>

// A web project with screenshots: shown in a browser window (phones for apps).
function Featured({ p }) {
  const shots = shotsOf(p)
  const host = p.links?.[0] ? new URL(p.links[0].url).host : p.name.toLowerCase()
  return (
    <article className={`f-project k-${p.kind}${p.kind === 'app' ? ' is-app' : ''}`} id={`work/${p.id}`}>
      {p.kind === 'app'
        ? <div className="f-phones">{shots.slice(0, 2).map((s) => <img key={s.src} src={s.src} alt={s.alt ?? ''} loading="lazy" decoding="async" />)}</div>
        : (
          <div className="f-window">
            <div className="f-window-bar" aria-hidden="true"><i /><i /><i /><span>{host}</span></div>
            <img src={shots[0].src} alt={shots[0].alt ?? ''} loading="lazy" decoding="async" />
          </div>
        )}
      <div className="f-project-text">
        <p className="f-kind"><span className="f-tag">{KIND[p.kind]}</span>{p.year}</p>
        <h3>{p.name}</h3>
        <p className="f-title">{p.title}</p>
        <p>{p.details}</p>
        <Actions p={p} />
      </div>
    </article>
  )
}

// A web project without screenshots yet: a title card instead of an empty box.
function Compact({ p }) {
  return (
    <article className={`f-compact k-${p.kind}`} id={`work/${p.id}`}>
      <div className="f-card-top"><span>{KIND[p.kind]}</span><strong>{p.name}</strong></div>
      <div className="f-compact-text">
        <p className="f-title">{p.title}, {p.year}</p>
        <p>{p.details}</p>
        <Actions p={p} />
      </div>
    </article>
  )
}

// A project from a non-web page: what it is, plus its images once there are any.
function Work({ p }) {
  const shots = shotsOf(p)
  return (
    <article className="f-work" id={`work/${p.id}`}>
      <h3>{p.title}</h3>
      <p className="f-kind">{p.role}, {p.year}</p>
      <p>{p.details}</p>
      {shots.length > 0 && <div className="f-shots">{shots.map((s) => <img key={s.src} src={s.src} alt={s.alt ?? ''} loading="lazy" decoding="async" />)}</div>}
    </article>
  )
}

function Ticker() {
  const [paused, setPaused] = useState(false)
  const row = (hidden) => <ul aria-hidden={hidden || undefined}>{allTools.map((t) => <li key={t}>{t}</li>)}</ul>
  return (
    <div className={`f-ticker${paused ? ' paused' : ''}`}>
      <p className="sr-only">Tools I use: {allTools.join(', ')}</p>
      <div className="f-ticker-view"><div className="f-ticker-track" aria-hidden="true">{row(true)}{row(true)}</div></div>
      <button type="button" className="f-ticker-btn" aria-pressed={paused} onClick={() => setPaused(!paused)}>
        {paused ? 'Play' : 'Pause'}<span className="sr-only"> the moving list of tools</span>
      </button>
    </div>
  )
}

export default function Flat() {
  const [here, setHere] = useState(null)
  const [menu, setMenu] = useState(false)

  useEffect(() => {
    // Highlight the section under the nav.
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) setHere(e.target.id)
    }, { rootMargin: '-40% 0px -55% 0px' })
    NAV.forEach(([id]) => { const el = document.getElementById(id); if (el) io.observe(el) })
    // #work/<id> deep links: the browser looks before React has rendered, so scroll once here.
    if (location.hash.length > 1) document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView()
    return () => io.disconnect()
  }, [])

  const web = inChapter('web')
  const flosr = models3d.find((m) => m.kind === 'parts')
  const photo = profile.photo
  const [first, ...rest] = profile.name.split(' ')
  const close = () => setMenu(false)

  return (
    <div className="flat">
      <a className="skip" href="#main">Skip to content</a>
      <nav className="f-nav" aria-label="Main">
        <a className="f-brand" href="#top" aria-label={`${profile.name}, back to top`} onClick={close}><Logo /></a>
        <button type="button" className="f-menu" aria-expanded={menu} aria-controls="f-links" onClick={() => setMenu(!menu)}>
          <span aria-hidden="true">{menu ? '✕' : '☰'}</span><span className="sr-only">Menu</span>
        </button>
        <ul id="f-links" className={menu ? 'open' : undefined}>
          {NAV.map(([id, label, href]) => (
            <li key={id}><a href={href} aria-current={here === id ? 'true' : undefined} onClick={close}>{label}</a></li>
          ))}
        </ul>
        <ModeSwitch mode="classic" />
        <a className="f-btn f-cta" href="#get-in-touch">Contact</a>
        <a className="f-btn f-primary" href={RESUME} download={RESUME_NAME}>Résumé<span className="sr-only"> (PDF)</span></a>
        <span className="f-progress" aria-hidden="true" />
      </nav>

      <main id="main">
        <section className="f-hero" id="top">
          <div className="f-hero-text">
            <p className="f-status"><i aria-hidden="true" />{profile.availability}, from {profile.location}</p>
            <h1>
              <span className="f-line"><span>{first}</span></span>
              <span className="f-line"><span>{rest.join(' ')}</span></span>
            </h1>
            <p className="f-role">{profile.role}</p>
            <p className="f-pitch">{profile.pitch}</p>
            <p className="f-actions">
              <a className="f-btn f-primary" href="#web">See my work</a>
              <a className="f-btn" href="#get-in-touch">Get in touch</a>
            </p>
          </div>
          <div className="f-hero-art">
            <img src={photo.cutout ?? photo.src} alt={`${photo.alt}. Play the game version`} width={photo.width} height={photo.height} fetchPriority="high"
              role="button" tabIndex={0} title="Play the game version"
              onClick={() => leave('folder')}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); leave('folder') } }} />
            <Pixel />
          </div>
        </section>

        <Ticker />

        <section id="web" className="f-section f-web">
          <Head id="web" lede="Websites, web apps and an Android app, with what each one does and runs on." />
          <div className="f-featured">{web.filter((p) => shotsOf(p).length).map((p) => <Featured key={p.id} p={p} />)}</div>
          <div className="f-compacts">{web.filter((p) => !shotsOf(p).length).map((p) => <Compact key={p.id} p={p} />)}</div>
        </section>

        <section id="model" className="f-section f-dark">
          <Field />
          <Head id="model" />
          <div className="f-grid">
            {inChapter('model').map((p) => <Work key={p.id} p={p} />)}
            {flosr && (
              <aside className="f-room">
                <h3>{flosr.name}</h3>
                <p className="f-kind">{flosr.subtitle}</p>
                <ol>{flosr.parts.map((x) => <li key={x.node}>{x.label}</li>)}</ol>
                <button type="button" className="f-btn f-warm" onClick={() => leave('folder')}>Take it apart in 3D</button>
                <p className="f-note">Opens the game version of this site. Press start and you land on FLOSR.</p>
              </aside>
            )}
          </div>
        </section>

        <div className="f-duo">
          <section id="graphic" className="f-section f-rose">
            <Head id="graphic" />
            {inChapter('graphic').map((p) => <Work key={p.id} p={p} />)}
          </section>
          <section id="image" className="f-section f-sage">
            <Head id="image" />
            {inChapter('image').map((p) => <Work key={p.id} p={p} />)}
            {reel.photos.length > 0 && <div className="f-shots">{reel.photos.map((s) => <img key={s.src} src={s.src} alt={s.alt ?? ''} loading="lazy" decoding="async" />)}</div>}
            {reel.videos.map((v) => (
              <figure key={v.src} className="f-video"><video src={v.src} poster={v.poster} controls playsInline preload="metadata" /><figcaption>{v.title}</figcaption></figure>
            ))}
          </section>
        </div>

        <section id="contact" className="f-section f-soft">
          <div className="f-about" id="about">
            <div>
              <h2>{chapter('contact').title}</h2>
              {about.text.map((t) => <p key={t}>{t}</p>)}
              <dl className="f-facts">{about.facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
            </div>
            <div>
              <h3>Experience</h3>
              <ol className="f-timeline">
                {experience.map((x) => (
                  <li key={x.title + x.org}><span>{x.years}</span><strong>{x.title}</strong>{x.org}</li>
                ))}
              </ol>
            </div>
          </div>
          <Contact />
        </section>
      </main>

      <footer className="f-foot">
        <div className="f-foot-in">
          <div className="f-foot-me">
            <Logo />
            <p className="f-foot-pitch">Computer engineer. {profile.pitch}</p>
            <p className="f-foot-where">{profile.location}</p>
          </div>
          <nav aria-label="Footer">
            <h2>Sections</h2>
            <ul>{NAV.map(([id, label, href]) => <li key={id}><a href={href}>{label}</a></li>)}</ul>
          </nav>
          <div>
            <h2>Get in touch</h2>
            <ul>
              <li><a href={`mailto:${profile.email}`}>{profile.email}</a></li>
              <li><a href={RESUME} download={RESUME_NAME}>Download my résumé (PDF)</a></li>
            </ul>
            <ModeSwitch mode="classic" />
          </div>
        </div>
        <div className="f-foot-base">
          <p>© {new Date().getFullYear()} {profile.name}</p>
          <a href="#top">Back to top</a>
        </div>
      </footer>
    </div>
  )
}
