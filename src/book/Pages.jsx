// The six pages of the folder and what's on each. Each page is a full-screen sheet that
// scrolls inside itself; Book turns them.
import { chapters, projects, profile, process, stack, experience, about, quotes, model3d } from '../content.js'
import { lazy, Suspense } from 'react'
import { PAGES, roomSteps } from './book.js'
import { ProjectCards, Contact, Compare } from '../work.jsx'
import Studio from './Studio.jsx'
import { EditorVisual, CodeVisual, DeviceVisual } from '../visuals.jsx'

const Room = lazy(() => import('../room/Room.jsx'))
const webgl2 = typeof document !== 'undefined' && !!document.createElement('canvas').getContext('webgl2')
const STEPS = roomSteps(model3d)

// The 3D room's own controls: a Fusion-style part list (jumps the tutorial) and the step bar.
// room = { step, onStep, active } from Book.
function RoomUI({ step, onStep, active }) {
  const s = STEPS[step]
  return (
    <>
      {webgl2 && <Suspense fallback={null}><Room focus={s.focus} explode={s.explode} active={active} /></Suspense>}
      <nav className="parts" aria-label="FLOSR parts">
        <p className="parts-title">Parts</p>
        <button type="button" onClick={() => onStep(1)} aria-current={step === 1 ? 'step' : undefined}>
          <span aria-hidden="true">0</span>All parts
        </button>
        {model3d.parts.map((p, i) => (
          <button key={p.node} type="button" onClick={() => onStep(i + 2)} aria-current={step === i + 2 ? 'step' : undefined}>
            <span aria-hidden="true">{i + 1}</span>{p.label}
          </button>
        ))}
      </nav>
      <div className="room-steps" aria-hidden="true">{STEPS.map((_, i) => <i key={i} className={i <= step ? 'on' : ''} />)}</div>
    </>
  )
}

const chapter = (id) => chapters.find((c) => c.id === id)
const inChapter = (id) => projects.filter((p) => p.chapter === id)

// The photo the grading sliders work on: the first photo project's image, else its "after" shot.
const photo = (() => {
  const p = inChapter('image').find((x) => x.image || x.compare)
  return p ? { src: p.image ?? p.compare.after, alt: p.alt ?? p.compare?.alt } : null
})()

function Head({ id }) {
  const c = chapter(id)
  return (
    <>
      <h2 id={`title-${id}`} tabIndex={-1}>{c.title}</h2>
      {c.lede && <p className="lede">{c.lede}</p>}
    </>
  )
}

function Body({ id, page, onOpen, room }) {
  const cards = <ProjectCards list={inChapter(id)} onOpen={onOpen} />
  switch (id) {
    case 'graphic':
      return <Studio head={<Head id={id} />} projects={inChapter(id)} onOpen={onOpen} active={PAGES[page] === 'graphic'} />
    case 'image': {
      const compare = inChapter('image').find((p) => p.compare)?.compare
      return (
        <>
          <div className="sheet-text"><Head id={id} />{cards}{compare && <Compare {...compare} />}</div>
          {photo && <div className="sheet-art"><EditorVisual {...photo} /></div>}
        </>
      )
    }
    case 'model':
      return (
        <>
          <div className="room-head">
            <h2 id={`title-${id}`} tabIndex={-1}>{model3d.name}</h2>
            <p>{model3d.revision}, modelled in Fusion 360</p>
          </div>
          <RoomUI {...room} />
        </>
      )
    case 'web':
      return (
        <>
          <div className="sheet-text">
            <Head id={id} />
            {cards}
            <ul className="stack" aria-label="Tools I use">{stack.map((s) => <li key={s}>{s}</li>)}</ul>
            <ol className="steps">{process.map((s) => <li key={s.title}><h3>{s.title}</h3><p>{s.text}</p></li>)}</ol>
          </div>
          <div className="sheet-art"><CodeVisual play={PAGES[page] === 'web'} /></div>
        </>
      )
    case 'ui':
      return <><div className="sheet-text"><Head id={id} />{cards}</div><div className="sheet-art"><DeviceVisual items={inChapter('ui')} /></div></>
    case 'contact':
      return (
        <div className="sheet-text about">
          <h2 id={`title-${id}`} tabIndex={-1}>{chapter(id).title}</h2>
          <div className="about-intro">
            <div className="portrait-cutout">
              <img src={profile.photo.cutout ?? profile.photo.src} alt={profile.photo.alt}
                width={profile.photo.width} height={profile.photo.height} loading="lazy" decoding="async" />
            </div>
            <div className="about-text">{about.text.map((t) => <p key={t}>{t}</p>)}</div>
          </div>
          <dl className="facts">{about.facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
          {quotes.length > 0 && (
            <ul className="quotes" aria-label="What people say">
              {quotes.map((q) => (
                <li key={q.name}><blockquote><p>{q.text}</p></blockquote><p className="quote-by"><strong>{q.name}</strong>{q.role}</p></li>
              ))}
            </ul>
          )}
          <ol className="timeline" aria-label="Experience">
            {experience.map((x) => <li key={x.title}><span className="when">{x.years}</span><strong>{x.title}</strong><span>{x.org}</span></li>)}
          </ol>
          <Contact />
        </div>
      )
    default:
      return null
  }
}

// page: the current page. Sheets before it are turned, sheets after it wait below; only the current one is live.
// delays: { [index]: ms } staggers a multi-page riffle. sheetRefs collects each sheet for Book (scroll edges).
export default function Pages({ page, delays = {}, onOpen, room, sheetRefs, className = '' }) {
  return (
    <div className={`inside ${className}`}>
      {PAGES.map((id, i) => (
        <section key={id} id={`page-${id}`} aria-labelledby={`title-${id}`}
          className={`sheet sheet-${id}${id === 'model' ? ' room' : id === 'graphic' ? ' studio-page' : ''}${i < page ? ' turned' : i > page ? ' below' : ''}`}
          style={{ zIndex: 100 - i, transitionDelay: `${delays[i] ?? 0}ms` }} inert={i !== page}
          ref={(el) => { if (sheetRefs && el) sheetRefs.current[i] = el }}>
          <Body id={id} page={page} onOpen={onOpen} room={room} />
        </section>
      ))}
    </div>
  )
}
