// The five pages of the folder and what's on each. Each page is a full-screen sheet that
// scrolls inside itself; Book turns them.
import { chapters, projects, profile, process, tools, experience, about, quotes, models3d, reel } from '../content.js'
import { lazy, Suspense, useState, useSyncExternalStore } from 'react'
import { PAGES, ROOM, roomSteps } from './book.js'
import { ACHIEVEMENTS, subscribe, snapshot } from './hud.js'
import { ProjectCards, Contact } from '../work.jsx'
import Camera from './Camera.jsx'
import Studio from './Studio.jsx'
import WebPage from './WebPage.jsx'

const Room = lazy(() => import('../room/Room.jsx'))
// The game's achievements (hud.js), earned ones lit, the rest still to find.
function Achievements() {
  const { earned } = useSyncExternalStore(subscribe, snapshot)
  const all = Object.entries(ACHIEVEMENTS)
  return (
    <section className="panel" aria-label="Achievements">
      <p className="panel-title" aria-hidden="true">Achievements {earned.length} / {all.length}</p>
      <ul className="trophies">
        {all.map(([id, line]) => {
          const [name, how] = line.split(': ')
          const got = earned.includes(id)
          return <li key={id} className={got ? 'got' : undefined}><strong>{name}</strong><span>{how}</span>{!got && <span className="sr-only"> (locked)</span>}</li>
        })}
      </ul>
    </section>
  )
}

const webgl2 = typeof document !== 'undefined' && !!document.createElement('canvas').getContext('webgl2')
// The 3D room: the picked project (a model to spin, or a video), and for an assembly its
// Fusion-style part list (jumps the tutorial) and the step bar.
// room = { model, onModel, step, onStep, active } from Book.
function RoomUI({ model: mi, step, onStep, active, warm }) {
  const m = models3d[mi]
  const steps = roomSteps(m)
  const s = steps[step] ?? steps[0]
  if (m.kind === 'video') return <video key={m.id} className="room-video" src={m.src} poster={m.poster} controls playsInline preload="metadata" />
  return (
    <>
      {warm && webgl2 && <Suspense fallback={null}><Room key={m.id} model={m} focus={s.focus} explode={s.explode} active={active} /></Suspense>}
      {m.kind === 'parts' && <>
      <nav className="parts" aria-label={`${m.name} parts`}>
        <p className="parts-title">Parts</p>
        <button type="button" onClick={() => onStep(1)} aria-current={step === 1 ? 'step' : undefined}>
          <span aria-hidden="true">0</span>All parts
        </button>
        {m.parts.map((p, i) => (
          <button key={p.node} type="button" onClick={() => onStep(i + 2)} aria-current={step === i + 2 ? 'step' : undefined}>
            <span aria-hidden="true">{i + 1}</span>{p.label}
          </button>
        ))}
      </nav>
      <div className="room-steps" aria-hidden="true">{steps.map((_, i) => <i key={i} className={i <= step ? 'on' : ''} />)}</div>
      </>}
    </>
  )
}

const chapter = (id) => chapters.find((c) => c.id === id)
const inChapter = (id) => projects.filter((p) => p.chapter === id)

const Tools = ({ list }) => <ul className="stack" aria-label="Tools I use">{list.map((t) => <li key={t}>{t}</li>)}</ul>

function Head({ id }) {
  const c = chapter(id)
  return (
    <>
      <h2 id={`title-${id}`} tabIndex={-1}>{c.title}</h2>
      {c.lede && <p className="lede">{c.lede}</p>}
    </>
  )
}

function Body({ id, page, room }) {
  const cards = <ProjectCards list={inChapter(id)} />
  switch (id) {
    case 'graphic':
      return <Studio head={<><Head id={id} /><Tools list={tools.graphic} /></>} projects={inChapter(id)} active={PAGES[page] === 'graphic'} />
    case 'image':
      return <><div className="sheet-text"><Head id={id} />{cards}<Tools list={tools.image} /></div><div className="sheet-art"><Camera {...reel} /></div></>
    case 'model':
      return (
        <>
          <div className="room-head">
            {models3d.length > 1 && (
              <div className="kinds" role="group" aria-label="3D projects">
                {models3d.map((x, i) => <button key={x.id} type="button" aria-pressed={i === room.model} onClick={() => room.onModel(i)}>{x.name}</button>)}
              </div>
            )}
            <h2 id={`title-${id}`} tabIndex={-1}>{models3d[room.model].name}</h2>
            <p>{models3d[room.model].subtitle}</p>
            <Tools list={tools.model} />
          </div>
          <RoomUI {...room} />
        </>
      )
    case 'web':
      return <WebPage head={<Head id={id} />} projects={inChapter(id)} tools={tools.web} process={process} />
    case 'contact':
      // A game character sheet: every panel is framed like Louie's dialog box.
      return (
        <div className="about">
          <h2 id={`title-${id}`} tabIndex={-1}>{chapter(id).title}</h2>
          <div className="about-main">
            <section className="panel" aria-label="Character">
              <p className="panel-title" aria-hidden="true">Character</p>
              <div className="profile-card">
                <div className="portrait-cutout">
                  <img src={profile.photo.cutout ?? profile.photo.src} alt={profile.photo.alt}
                    width={profile.photo.width} height={profile.photo.height} loading="lazy" decoding="async" />
                </div>
                <div>
                  <p className="profile-name">{profile.name}</p>
                  <p className="profile-role">{profile.role}</p>
                  <dl className="facts">{about.facts.map(([k, v]) => <div key={k} className={k === 'Status' ? 'status' : undefined}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
                </div>
              </div>
              <div className="about-text">{about.text.map((t) => <p key={t}>{t}</p>)}</div>
            </section>
            <section className="panel" aria-label="Skills">
              <p className="panel-title" aria-hidden="true">Skills</p>
              <dl className="skills">
                {PAGES.filter((p) => tools[p]).map((p) => (
                  <div key={p}>
                    <dt><a href={`#${p}`}>{chapter(p).title}</a></dt>
                    <dd><ul className="stack">{tools[p].map((t) => <li key={t}>{t}</li>)}</ul></dd>
                  </div>
                ))}
              </dl>
            </section>
            {quotes.length > 0 && (
              <ul className="quotes" aria-label="What people say">
                {quotes.map((q) => (
                  <li key={q.name}><blockquote><p>{q.text}</p></blockquote><p className="quote-by"><strong>{q.name}</strong>{q.role}</p></li>
                ))}
              </ul>
            )}
            <section className="panel" aria-label="Experience">
              <p className="panel-title" aria-hidden="true">Quest log</p>
              <ol className="quests">
                {experience.map((x) => (
                  <li key={x.title}>
                    <span className="when">{x.years.split(' to ')[0]}</span>
                    <strong>{x.title}{/now$/.test(x.years) && <em className="ongoing">Ongoing</em>}</strong>
                    <span>{x.org}</span>
                  </li>
                ))}
              </ol>
            </section>
            <Achievements />
          </div>
          <aside className="panel about-side" aria-label="Send a message">
            <p className="panel-title" aria-hidden="true">Send a message</p>
            <Contact />
          </aside>
        </div>
      )
    default:
      return null
  }
}

// page: the current page. Sheets before it are turned, sheets after it wait below; only the current one is live.
// delays: { [index]: ms } staggers a multi-page riffle. sheetRefs collects each sheet for Book (scroll edges).
export default function Pages({ page, delays = {}, room, sheetRefs, className = '' }) {
  // The 3D library (157 kB) and model (~870 kB) load once the visitor reaches the page before the
  // room, so the cover stays light and the room is ready when they arrive.
  const [warm, setWarm] = useState(false)
  if (!warm && page >= ROOM - 1) setWarm(true)
  return (
    <div className={`inside ${className}`}>
      {PAGES.map((id, i) => (
        <section key={id} id={`page-${id}`} aria-labelledby={`title-${id}`}
          className={`sheet sheet-${id}${id === 'model' ? ' room' : id === 'graphic' ? ' studio-page' : ''}${i < page ? ' turned' : i > page ? ' below' : ''}`}
          style={{ zIndex: 100 - i, transitionDelay: `${delays[i] ?? 0}ms` }} inert={i !== page}
          ref={(el) => { if (sheetRefs && el) sheetRefs.current[i] = el }}>
          <Body id={id} page={page} room={{ ...room, warm }} />
        </section>
      ))}
    </div>
  )
}
