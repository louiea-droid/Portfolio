// The regular 2D site: a nav bar and sections you scroll. Section ids are the folder's page ids,
// so #web or #work/<id> lands in the same place in either version.
import { useEffect, useState } from 'react'
import { profile, chapters, projects, models3d, experience, tools, about, reel } from '../content.js'
import { Contact } from '../work.jsx'
import { switchTo } from '../mode.js'
import './flat.css'

const ORDER = ['web', 'model', 'graphic', 'image', 'contact']
const NAV = { web: 'Web', model: '3D', graphic: 'Graphic', image: 'Photo & video', contact: 'About' }
const KINDS = [['website', 'Websites'], ['webapp', 'Web apps'], ['app', 'Apps']]
const RESUME = '/resume.pdf'
const RESUME_NAME = 'Louie Apolinario Resume 2026.pdf'
const chapter = (id) => chapters.find((c) => c.id === id)
const inChapter = (id) => projects.filter((p) => p.chapter === id)

export function ModeSwitch({ mode }) {
  return (
    <div className="mode" role="group" aria-label="Site version">
      {['2d', '3d'].map((m) => (
        <button key={m} type="button" aria-pressed={m === mode} onClick={() => m !== mode && switchTo(m)}>{m.toUpperCase()}</button>
      ))}
    </div>
  )
}

function Head({ id, title }) {
  const c = chapter(id)
  return (
    <header className="f-head">
      <h2>{title ?? c.title}</h2>
      {c.lede && <p>{c.lede}</p>}
    </header>
  )
}

const Tools = ({ list }) => <ul className="f-tools" aria-label="Tools">{list.map((t) => <li key={t}>{t}</li>)}</ul>

const Shots = ({ list }) => list.length > 0 && (
  <div className="f-shots">{list.map((s) => <img key={s.src} src={s.src} alt={s.alt ?? ''} loading="lazy" decoding="async" />)}</div>
)

// A project from a non-web page: what it is, plus its images once there are any.
function Work({ p }) {
  const shots = [p.image && { src: p.image, alt: p.alt }, ...(p.gallery ?? [])].filter(Boolean)
  return (
    <article className="f-work" id={`work/${p.id}`}>
      <h3>{p.title}</h3>
      <p className="f-meta">{p.name}, {p.role}, {p.year}</p>
      <p>{p.details}</p>
      <Shots list={shots} />
    </article>
  )
}

function WebProject({ p }) {
  const shot = p.image ?? p.gallery?.[0]?.src
  return (
    <article className={`f-project${p.kind === 'app' ? ' phone' : ''}`} id={`work/${p.id}`}>
      <div className="f-project-shot">
        {shot ? <img src={shot} alt={p.alt ?? ''} loading="lazy" decoding="async" /> : <span>Screenshots coming soon</span>}
      </div>
      <div className="f-project-text">
        <h4>{p.name}</h4>
        <p className="f-meta">{p.title}. {p.role}, {p.year}</p>
        <p>{p.details}</p>
        {p.features?.length > 0 && <ul className="f-features">{p.features.map((f) => <li key={f}>{f}</li>)}</ul>}
        {p.stack?.length > 0 && <dl className="f-stack">{p.stack.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>}
        {p.links?.length > 0 && (
          <p className="f-links">{p.links.map((l) => <a key={l.url} href={l.url} target="_blank" rel="noreferrer">{l.label}<span className="sr-only"> (opens in a new tab)</span></a>)}</p>
        )}
      </div>
    </article>
  )
}

export default function Flat() {
  const [here, setHere] = useState(null)
  const [menu, setMenu] = useState(false)

  // Highlight the section under the nav.
  useEffect(() => {
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) setHere(e.target.id)
    }, { rootMargin: '-40% 0px -55% 0px' })
    ORDER.forEach((id) => { const el = document.getElementById(id); if (el) io.observe(el) })
    // #work/<id> deep links: the browser looks before React has rendered, so scroll once here.
    if (location.hash.length > 1) document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView()
    return () => io.disconnect()
  }, [])

  const web = inChapter('web')
  const flosr = models3d.find((m) => m.kind === 'parts')
  const photo = profile.photo

  return (
    <div className="flat">
      <a className="skip" href="#main">Skip to content</a>
      <nav className="f-nav" aria-label="Main">
        <a className="f-brand" href="#top" onClick={() => setMenu(false)}>
          {profile.name.split(' ')[0]}<span className="f-last"> {profile.name.split(' ').slice(1).join(' ')}</span>
        </a>
        <button type="button" className="f-menu" aria-expanded={menu} aria-controls="f-links" onClick={() => setMenu(!menu)}>
          {menu ? 'Close' : 'Menu'}
        </button>
        <ul id="f-links" className={menu ? 'open' : undefined}>
          {ORDER.map((id) => (
            <li key={id}><a href={`#${id}`} aria-current={here === id ? 'true' : undefined} onClick={() => setMenu(false)}>{NAV[id]}</a></li>
          ))}
        </ul>
        <ModeSwitch mode="2d" />
        <a className="f-btn f-cta" href="#get-in-touch">Contact</a>
        <a className="f-btn f-primary f-resume" href={RESUME} download={RESUME_NAME}>Résumé<span className="sr-only"> (PDF)</span></a>
      </nav>

      <main id="main">
        <section className="f-hero" id="top">
          <div className="f-hero-text">
            <p className="f-status"><i aria-hidden="true" />{profile.availability}, from {profile.location}</p>
            <h1>{profile.name}</h1>
            <p className="f-role">{profile.role}</p>
            <p className="f-pitch">{profile.pitch}</p>
            <p className="f-actions">
              <a className="f-btn f-primary" href="#web">See my work</a>
              <a className="f-btn" href="#get-in-touch">Get in touch</a>
            </p>
          </div>
          <div className="f-hero-art">
            <img src={photo.cutout ?? photo.src} alt={photo.alt} width={photo.width} height={photo.height} fetchPriority="high" />
          </div>
        </section>

        <section id="web" className="f-section">
          <Head id="web" />
          {KINDS.filter(([k]) => web.some((p) => p.kind === k)).map(([k, label]) => (
            <div key={k} className="f-group">
              <h3>{label}</h3>
              {web.filter((p) => p.kind === k).map((p) => <WebProject key={p.id} p={p} />)}
            </div>
          ))}
          <Tools list={tools.web} />
        </section>

        <section id="model" className="f-section">
          <Head id="model" />
          <div className="f-grid">
            {inChapter('model').map((p) => <Work key={p.id} p={p} />)}
            {flosr && (
              <aside className="f-room">
                <h3>{flosr.name}</h3>
                <p className="f-meta">{flosr.subtitle}</p>
                <ol>{flosr.parts.map((x) => <li key={x.node}>{x.label}</li>)}</ol>
                <button type="button" className="f-btn f-primary" onClick={() => switchTo('3d')}>Take it apart in 3D</button>
                <p className="f-note">Opens the 3D version of this site. Open the folder there and you land on FLOSR.</p>
              </aside>
            )}
          </div>
          <Tools list={tools.model} />
        </section>

        <section id="graphic" className="f-section">
          <Head id="graphic" />
          {inChapter('graphic').map((p) => <Work key={p.id} p={p} />)}
          <Tools list={tools.graphic} />
        </section>

        <section id="image" className="f-section">
          <Head id="image" />
          {inChapter('image').map((p) => <Work key={p.id} p={p} />)}
          <Shots list={reel.photos} />
          {reel.videos.length > 0 && (
            <div className="f-videos">
              {reel.videos.map((v) => (
                <figure key={v.src}><video src={v.src} poster={v.poster} controls playsInline preload="metadata" /><figcaption>{v.title}</figcaption></figure>
              ))}
            </div>
          )}
          <Tools list={tools.image} />
        </section>

        <section id="contact" className="f-section">
          <Head id="contact" />
          <div className="f-about">
            <div>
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
        <p>{profile.name}, {profile.location}</p>
        <p><a href={`mailto:${profile.email}`}>{profile.email}</a></p>
        <p><a href={RESUME} download={RESUME_NAME}>Download my résumé (PDF)</a></p>
        <button type="button" className="f-link" onClick={() => switchTo('3d')}>Explore the 3D version</button>
      </footer>
    </div>
  )
}
