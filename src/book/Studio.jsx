// The graphic design page laid out like a graphics editor: menu bar, tools, a dark workspace
// where each poster sits on its own artboard, and a Layers panel listing the projects.
// Artboards show a project's image and gallery from content.js; a project with no artwork yet
// shows an empty (transparent) artboard. Clicking an artboard or a layer opens the case study.

const MENU = ['File', 'Edit', 'Image', 'Layer', 'Type', 'Select', 'Filter', 'View', 'Window', 'Help']

// Tool icons, 20 x 20 strokes: move, marquee, lasso, crop, eyedropper, brush, eraser, gradient, pen, type, shape, hand, zoom.
const TOOLS = [
  'M10 2v16M2 10h16M10 2l-3 3M10 2l3 3M10 18l-3-3M10 18l3-3M2 10l3-3M2 10l3 3M18 10l-3-3M18 10l-3 3',
  'M3 3h4M9 3h2M13 3h4v4M17 9v2M17 13v4h-4M11 17H9M7 17H3v-4M3 11V9M3 7V3',
  'M6 15c-3-2-4-7 0-10s11-2 11 3-6 6-9 5c-1 2 0 4 1 5',
  'M5 1v14h14M1 5h14v14',
  'M14 2l4 4-9 9H5v-4zM3 17l2-2',
  'M16 2c1 1 1 3-1 5l-6 6-2-2 6-6c2-2 2-4 3-3zM7 11c-3 0-4 2-4 6 3 0 5-1 6-4',
  'M8 17h9M3 12l7-7 6 6-6 6H8z',
  'M3 3h14v14H3zM3 17L17 3',
  'M10 2l5 9-5 7-5-7zM10 2v9',
  'M4 4h12M10 4v13M7 17h6',
  'M3 3h14v14H3z',
  'M6 10V5a1.5 1.5 0 0 1 3 0v4V3.5a1.5 1.5 0 0 1 3 0V9V5a1.5 1.5 0 0 1 3 0v7c0 3-2 6-6 6-3 0-4-2-6-5l-1-2a1.5 1.5 0 0 1 2.5-1.5z',
  'M8.5 3a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11zM12.5 12.5L18 18',
]

const Icon = ({ d, size = 18 }) => (
  <svg viewBox="0 0 20 20" width={size} height={size} aria-hidden="true"><path d={d} /></svg>
)

// Every image of every project becomes an artboard; a project without any gets one empty artboard.
const artboardsOf = (p) => {
  const imgs = [p.image && { src: p.image, alt: p.alt }, ...(p.gallery ?? [])].filter(Boolean)
  return imgs.length ? imgs.map((img, i) => ({ ...img, label: imgs.length > 1 ? `${p.name} ${i + 1}` : p.name })) : [{ label: p.name }]
}

export default function Studio({ head, projects, onOpen }) {
  return (
    <div className="studio">
      <div className="studio-menu" aria-hidden="true">
        <span className="studio-logo" />
        {MENU.map((m) => <span key={m}>{m}</span>)}
      </div>
      <div className="studio-options" aria-hidden="true">
        <Icon d={TOOLS[0]} size={14} />
        <span>Auto-select: Layer</span>
        <span>Show transform controls</span>
      </div>

      <div className="studio-body">
        <div className="studio-tools" aria-hidden="true">
          {TOOLS.map((d, i) => <span key={i} className={i === 0 ? 'on' : ''}><Icon d={d} /></span>)}
          <span className="swatches"><i /><i /></span>
        </div>

        <div className="studio-canvas">
          <div className="studio-tab" aria-hidden="true">posters.psd @ 66% (RGB/8)</div>
          <div className="studio-doc">
            <div className="studio-head">{head}</div>
            <div className="artboards">
              {projects.flatMap((p) => artboardsOf(p).map((a) => (
                <button key={a.label} type="button" className="artboard" onClick={() => onOpen(p)} aria-haspopup="dialog">
                  <span className="artboard-name">{a.label}</span>
                  <span className="artboard-art">
                    {a.src ? <img src={a.src} alt={a.alt ?? ''} loading="lazy" /> : <span className="sr-only">{p.title}, artwork not added yet</span>}
                  </span>
                </button>
              )))}
            </div>
          </div>
        </div>

        <aside className="studio-panels">
          <section aria-label="Layers">
            <p className="panel-tabs" aria-hidden="true"><b>Layers</b><span>Channels</span><span>Paths</span></p>
            <ul className="layers">
              {projects.map((p) => (
                <li key={p.id}>
                  <button type="button" onClick={() => onOpen(p)} aria-haspopup="dialog">
                    <Icon d="M1 10s3-6 9-6 9 6 9 6-3 6-9 6-9-6-9-6zM10 7a3 3 0 1 0 0 6 3 3 0 0 0 0-6z" size={14} />
                    <span className="layer-thumb">{p.image && <img src={p.image} alt="" loading="lazy" />}</span>
                    <span className="layer-text"><strong>{p.title}</strong><span>{p.name}, {p.year}</span></span>
                  </button>
                </li>
              ))}
              <li className="layer-bg" aria-hidden="true"><Icon d="M1 10s3-6 9-6 9 6 9 6-3 6-9 6-9-6-9-6z" size={14} /><span className="layer-thumb white" /><span>Background</span></li>
            </ul>
          </section>
          <section className="properties" aria-label="About these projects">
            <p className="panel-tabs" aria-hidden="true"><b>Properties</b></p>
            {projects.map((p) => <p key={p.id}>{p.summary}</p>)}
          </section>
        </aside>
      </div>
    </div>
  )
}
