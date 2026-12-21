// The web page as a browser with developer tools. Visitors pick Websites, Web apps or Apps, then
// a project; the window shows it (with a link to the live site) and the panel under it lists what it
// runs on and what it does. A #work/<id> link opens with that project picked.
import { useState } from 'react'

const KINDS = [['website', 'Websites'], ['webapp', 'Web apps'], ['app', 'Apps']]

function pickedFromHash(projects) {
  const id = location.hash.match(/^#work\/(.+)$/)?.[1]
  return (projects.find((p) => p.id === id) ?? projects[0]).id
}

export default function WebPage({ head, projects, tools, process }) {
  const [id, setPicked] = useState(() => pickedFromHash(projects))
  // Louie walks over to the panel and says what's in it (Book listens for guide:present).
  const setId = (next) => { setPicked(next); dispatchEvent(new CustomEvent('guide:present', { detail: { id: next } })) }
  const p = projects.find((x) => x.id === id)
  const kinds = KINDS.filter(([k]) => projects.some((x) => x.kind === k))
  const list = projects.filter((x) => x.kind === p.kind)
  const link = p.links?.[0]
  const shots = [p.image && { src: p.image, alt: p.alt }, ...(p.gallery ?? [])].filter(Boolean)

  return (
    <>
      <div className="sheet-text">
        {head}
        <div className="kinds" role="group" aria-label="Project type">
          {kinds.map(([k, label]) => (
            <button key={k} type="button" aria-pressed={p.kind === k} onClick={() => setId(projects.find((x) => x.kind === k).id)}>
              {label}<span>{projects.filter((x) => x.kind === k).length}</span>
            </button>
          ))}
        </div>
        <ul className="picks" aria-label={KINDS.find(([k]) => k === p.kind)[1]}>
          {list.map((x) => (
            <li key={x.id}>
              <button type="button" aria-pressed={x.id === id} onClick={() => setId(x.id)}>
                <strong>{x.name}</strong><span>{x.title}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div className="sheet-art">
        <div className="window">
          <div className="window-bar">
            <span className="window-dots" aria-hidden="true"><i /><i /><i /></span>
            <span className="window-url">{link ? new URL(link.url).host : 'Not online yet'}</span>
            {link && <a className="window-open" href={link.url} target="_blank" rel="noreferrer">{link.label}<span className="sr-only">: {p.name} (opens in a new tab)</span></a>}
          </div>
          <div className={`window-view${p.kind === 'app' ? ' phones' : ''}`} key={p.id}>
            {shots.length
              ? shots.map((s) => <img key={s.src} src={s.src} alt={s.alt ?? ''} loading="lazy" decoding="async" />)
              : <p className="window-empty">Screenshots coming soon</p>}
          </div>
        </div>
        <section className="devtools" aria-label={`${p.name} details`}>
          <h3>{p.name}<span>{p.role}, {p.year}</span></h3>
          <p>{p.details}</p>
          <dl>{p.stack.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
          <ul className="features">{p.features.map((f) => <li key={f}>{f}</li>)}</ul>
        </section>
      </div>

      {/* After the window on phones (one column); under the picker on wide screens (the art spans both rows). */}
      <div className="sheet-text">
        <ul className="stack" aria-label="Tools I use">{tools.map((t) => <li key={t}>{t}</li>)}</ul>
        <ol className="steps">{process.map((s) => <li key={s.title}><h3>{s.title}</h3><p>{s.text}</p></li>)}</ol>
      </div>
    </>
  )
}
