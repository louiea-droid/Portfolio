// The graphic design page as a working graphics editor. Each poster sits on its own artboard
// (from a project's image and gallery in content.js; a project with no artwork yet gets an empty,
// transparent one). Visitors can move artboards, sketch on a layer above them, zoom and pan, hide
// layers, grade everything with an adjustment layer, and step back through the history.
// Selecting an artboard shows its project in Properties (on phones its details sit under it).
// If an onOpen is passed, activating a selected artboard opens the case study (off for now).
// View maths and history live in studio.js (tested).
import { useEffect, useReducer, useRef, useState } from 'react'
import { BOARD, HEAD, layoutBoards, fit, zoomAt, toDoc, erase, historyInit, historyReduce, current, filterOf } from './studio.js'

const TOOLS = [
  { id: 'move', key: 'v', name: 'Move', hint: 'Drag an artboard to move it. Click one to see its project.',
    d: 'M10 2v16M2 10h16M10 2l-3 3M10 2l3 3M10 18l-3-3M10 18l3-3M2 10l3-3M2 10l3 3M18 10l-3-3M18 10l-3 3' },
  { id: 'brush', key: 'b', name: 'Brush', hint: 'Drag to paint on the Sketch layer. [ and ] change the size.',
    d: 'M16 2c1 1 1 3-1 5l-6 6-2-2 6-6c2-2 2-4 3-3zM7 11c-3 0-4 2-4 6 3 0 5-1 6-4' },
  { id: 'eraser', key: 'e', name: 'Eraser', hint: 'Drag across a stroke to erase it.', d: 'M8 17h9M3 12l7-7 6 6-6 6H8z' },
  { id: 'hand', key: 'h', name: 'Hand', hint: 'Drag to pan around the canvas.',
    d: 'M6 10V5a1.5 1.5 0 0 1 3 0v4V3.5a1.5 1.5 0 0 1 3 0V9V5a1.5 1.5 0 0 1 3 0v7c0 3-2 6-6 6-3 0-4-2-6-5l-1-2a1.5 1.5 0 0 1 2.5-1.5z' },
  { id: 'zoom', key: 'z', name: 'Zoom', hint: 'Click to zoom in, Alt-click to zoom out. Ctrl + scroll zooms with any tool.',
    d: 'M8.5 3a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11zM12.5 12.5L18 18' },
]
const COLORS = ['#8b9cff', '#4b5bd6', '#f2b880', '#ff6b8b', '#3fbf9f', '#eceef3', '#141924']
const ADJ = [['b', 'Brightness', -100, 100], ['c', 'Contrast', -100, 100], ['s', 'Saturation', -100, 100], ['h', 'Hue', -180, 180]]
const NO_ADJ = { b: 0, c: 0, s: 0, h: 0 }
const EYE = 'M1 10s3-6 9-6 9 6 9 6-3 6-9 6-9-6-9-6zM10 7a3 3 0 1 0 0 6 3 3 0 0 0 0-6z'
const HANDLES = [[0, 0], [50, 0], [100, 0], [100, 50], [100, 100], [50, 100], [0, 100], [0, 50]]
const narrow = () => matchMedia('(max-width: 720px)').matches

const Icon = ({ d, size = 18 }) => (
  <svg viewBox="0 0 20 20" width={size} height={size} aria-hidden="true"><path d={d} /></svg>
)

// Every image of every project becomes an artboard; a project without any gets one empty artboard.
const boardsOf = (projects) => projects.flatMap((p) => {
  const imgs = [p.image && { src: p.image, alt: p.alt }, ...(p.gallery ?? [])].filter(Boolean)
  const list = imgs.length ? imgs : [{}]
  return list.map((img, i) => ({ ...img, p, key: `${p.id}-${i}`, label: list.length > 1 ? `${p.name} ${i + 1}` : p.name }))
})

const initDoc = (boards) => {
  const at = layoutBoards(boards.length)
  return { pos: Object.fromEntries(boards.map((b, i) => [b.key, at[i]])), strokes: [], hidden: {}, adj: NO_ADJ }
}

// Ruler labels every `step` doc px across what's visible.
function marks(offset, z, length) {
  const step = z < 0.25 ? 500 : z < 0.6 ? 200 : 100
  const out = []
  for (let v = Math.floor(-offset / z / step) * step; v * z + offset < length; v += step) out.push([v, v * z + offset])
  return out
}

export default function Studio({ head, projects, onOpen, active }) {
  const boards = boardsOf(projects)
  const [hist, dispatch] = useReducer(historyReduce, boards, (b) => historyInit(initDoc(b)))
  const doc = current(hist)
  const [tool, setTool] = useState('move')
  const [color, setColor] = useState(COLORS[0])
  const [size, setSize] = useState(8)
  const [vp, setVp] = useState({ w: 900, h: 500 })
  const [view, setView] = useState(null) // null = fit on screen
  const [sel, setSel] = useState(null)
  const [cursor, setCursor] = useState(null)
  const [menu, setMenu] = useState(null)
  const [top, setTop] = useState('layers')
  const [bottom, setBottom] = useState('properties')
  const [rulers, setRulers] = useState(true)
  const vpRef = useRef(null)
  const menuRef = useRef(null)
  const drag = useRef(null)
  const latest = useRef(null)
  const over = useRef(false) // pointer over the editor: only then do Ctrl +/-/0/1 zoom it, not the browser

  const bounds = boards.reduce((b, x) => {
    const p = doc.pos[x.key]
    const r = Math.max(b.x + b.w, p.x + BOARD.w), d = Math.max(b.y + b.h, p.y + BOARD.h)
    const nx = Math.min(b.x, p.x), ny = Math.min(b.y, p.y - 24)
    return { x: nx, y: ny, w: r - nx, h: d - ny }
  }, { x: 0, y: 0, w: HEAD.w, h: HEAD.h })
  const shown = view ?? fit(bounds, vp)
  const pct = Math.round(shown.z * 100)
  const selBoard = boards.find((b) => b.key === sel)
  const t = TOOLS.find((x) => x.id === tool)

  const commit = (label, next, merge) => dispatch({ type: 'commit', label, doc: next, merge })
  const undo = () => dispatch({ type: 'goto', at: hist.at - 1 })
  const redo = () => dispatch({ type: 'goto', at: hist.at + 1 })
  const zoomBy = (f) => setView(zoomAt(shown, f, vp.w / 2, vp.h / 2))
  const actual = () => setView(zoomAt(shown, 1 / shown.z, vp.w / 2, vp.h / 2))
  const toggle = (id, name) => commit(`${doc.hidden[id] ? 'Show' : 'Hide'} ${name}`, { ...doc, hidden: { ...doc.hidden, [id]: !doc.hidden[id] } })
  // Tell the pixel guide (Book) which artwork is selected, so he walks over and talks about it.
  const present = (key) => {
    const b = boards.find((x) => x.key === key)
    const art = b && vpRef.current.querySelector(`[data-key="${key}"] .artboard-art`)
    dispatchEvent(new CustomEvent('guide:present', { detail: art ? { id: b.p.id, label: b.label, rect: art.getBoundingClientRect() } : null }))
  }
  const activate = (b) => {
    if (sel === b.key && onOpen) return onOpen(b.p)
    if (!narrow()) { setSel(b.key); setBottom('properties') }
    present(b.key)
  }

  // Latest view and history for the native listeners below.
  useEffect(() => { latest.current = { shown, at: hist.at } })

  // Viewport size, and Ctrl/⌘ + wheel zoom (non-passive, and kept from Book, which turns pages on wheel).
  useEffect(() => {
    const el = vpRef.current
    const ro = new ResizeObserver(([e]) => setVp({ w: e.contentRect.width, h: e.contentRect.height }))
    ro.observe(el)
    const onWheel = (e) => {
      if (!(e.ctrlKey || e.metaKey) || narrow()) return
      e.preventDefault()
      e.stopPropagation()
      const r = el.getBoundingClientRect()
      setView(zoomAt(latest.current.shown, Math.exp(-e.deltaY / 300), e.clientX - r.left, e.clientY - r.top))
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => { ro.disconnect(); el.removeEventListener('wheel', onWheel) }
  }, [])

  // Shortcuts while this page is showing: tool letters, [ ], undo/redo, zoom.
  useEffect(() => {
    if (!active) return
    const onKey = (e) => {
      if (document.querySelector('dialog[open]') || e.target.closest?.('input, textarea, select')) return
      const k = e.key.toLowerCase()
      const mod = e.ctrlKey || e.metaKey
      const v = latest.current.shown
      const zoom = (f) => setView(zoomAt(v, f, vp.w / 2, vp.h / 2))
      if (mod && ['0', '1', '=', '+', '-'].includes(k) && !over.current) return
      if (mod && ['z', 'y', '0', '1', '=', '+', '-'].includes(k)) e.preventDefault()
      if (mod && k === 'z') dispatch({ type: 'goto', at: latest.current.at + (e.shiftKey ? 1 : -1) })
      else if (mod && k === 'y') dispatch({ type: 'goto', at: latest.current.at + 1 })
      else if (mod && k === '0') setView(null)
      else if (mod && k === '1') zoom(1 / v.z)
      else if (mod && (k === '=' || k === '+')) zoom(1.25)
      else if (mod && k === '-') zoom(0.8)
      else if (mod || e.altKey) return
      else if (k === '[') setSize((s) => Math.max(1, s - 2))
      else if (k === ']') setSize((s) => Math.min(60, s + 2))
      else { const hit = TOOLS.find((x) => x.key === k); if (hit) setTool(hit.id) }
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [active, vp])

  // An open menu closes on a click outside it.
  useEffect(() => {
    if (!menu) return
    const onDown = (e) => { if (!menuRef.current?.contains(e.target)) setMenu(null) }
    addEventListener('pointerdown', onDown)
    return () => removeEventListener('pointerdown', onDown)
  }, [menu])

  const local = (e) => {
    const r = vpRef.current.getBoundingClientRect()
    return [e.clientX - r.left, e.clientY - r.top]
  }

  const onDown = (e) => {
    if (e.button > 1 || narrow()) return
    const [px, py] = local(e)
    const [x, y] = toDoc(shown, px, py)
    const board = e.target.closest('.artboard')
    if (tool === 'zoom' && e.button === 0) return setView(zoomAt(shown, e.altKey ? 1 / 1.6 : 1.6, px, py))
    if (tool === 'hand' || e.button === 1) drag.current = { kind: 'pan', sx: e.clientX, sy: e.clientY, v: shown }
    else if (tool === 'brush') {
      if (doc.hidden.sketch) return
      drag.current = { kind: 'paint', doc, stroke: { color, size, pts: [[Math.round(x), Math.round(y)], [Math.round(x), Math.round(y)]] } }
      dispatch({ type: 'live', doc: { ...doc, strokes: [...doc.strokes, drag.current.stroke] } })
    } else if (tool === 'eraser') drag.current = { kind: 'erase', doc, strokes: doc.strokes }
    else if (board) {
      const key = board.dataset.key
      drag.current = { kind: 'move', key, doc, sx: e.clientX, sy: e.clientY, from: doc.pos[key], moved: false }
    } else {
      if (sel) present(null)
      return setSel(null)
    }
    if (!view) setView(shown) // freeze the fit view, or it would refit around a dragged artboard
    e.preventDefault()
    vpRef.current.setPointerCapture(e.pointerId)
  }

  const onMove = (e) => {
    const [px, py] = local(e)
    const [x, y] = toDoc(shown, px, py)
    setCursor({ px, py, x, y })
    const d = drag.current
    if (!d) return
    if (d.kind === 'pan') setView({ ...d.v, x: d.v.x + e.clientX - d.sx, y: d.v.y + e.clientY - d.sy })
    else if (d.kind === 'paint') {
      d.stroke = { ...d.stroke, pts: [...d.stroke.pts, [Math.round(x), Math.round(y)]] }
      dispatch({ type: 'live', doc: { ...d.doc, strokes: [...d.doc.strokes, d.stroke] } })
    } else if (d.kind === 'erase') {
      d.strokes = erase(d.strokes, x, y, size / 2)
      if (d.strokes !== d.doc.strokes) dispatch({ type: 'live', doc: { ...d.doc, strokes: d.strokes } })
    } else if (d.kind === 'move') {
      const dx = (e.clientX - d.sx) / shown.z, dy = (e.clientY - d.sy) / shown.z
      if (Math.hypot(dx, dy) * shown.z > 3) d.moved = true
      if (d.moved) dispatch({ type: 'live', doc: { ...d.doc, pos: { ...d.doc.pos, [d.key]: { x: Math.round(d.from.x + dx), y: Math.round(d.from.y + dy) } } } })
    }
  }

  const onUp = () => {
    const d = drag.current
    drag.current = null
    if (!d) return
    if (d.kind === 'paint') commit('Brush stroke', doc)
    else if (d.kind === 'erase' && d.strokes !== d.doc.strokes) commit('Eraser', doc)
    else if (d.kind === 'move' && d.moved) { setSel(d.key); commit(`Move ${boards.find((b) => b.key === d.key).label}`, doc) }
    else if (d.kind === 'move') activate(boards.find((b) => b.key === d.key))
  }

  const MENUS = [
    ...(onOpen ? [['File', [['Open project', 'Enter', () => onOpen((selBoard ?? boards[0]).p)]]]] : []),
    ['Edit', [['Undo', 'Ctrl+Z', undo, hist.at > 0], ['Redo', 'Ctrl+Shift+Z', redo, hist.at < hist.list.length - 1],
      ['Clear sketch', '', () => commit('Clear sketch', { ...doc, strokes: [] }), doc.strokes.length > 0]]],
    ['Image', [['Reset adjustments', '', () => commit('Reset adjustments', { ...doc, adj: NO_ADJ }), filterOf(doc.adj) !== 'none']]],
    ['Layer', [['Show all layers', '', () => commit('Show all layers', { ...doc, hidden: {} }), Object.values(doc.hidden).some(Boolean)],
      ['Reset artboard positions', '', () => commit('Reset positions', { ...doc, pos: initDoc(boards).pos })]]],
    ['View', [['Zoom in', 'Ctrl +', () => zoomBy(1.25)], ['Zoom out', 'Ctrl -', () => zoomBy(0.8)], ['Fit on screen', 'Ctrl 0', () => setView(null)],
      ['Actual size', 'Ctrl 1', actual], [rulers ? 'Hide rulers' : 'Show rulers', '', () => setRulers(!rulers)]]],
    ['Help', TOOLS.map((x) => [`${x.name} tool`, x.key.toUpperCase(), () => setTool(x.id)])],
  ]

  // Menus: Escape closes and returns focus, up/down arrows move through the items
  // (and are kept from Book, which turns pages on arrow keys).
  const onMenuKey = (e) => {
    if (!menu) return
    if (e.key === 'Escape') {
      e.stopPropagation()
      menuRef.current.querySelector(`[data-menu="${menu}"]`)?.focus()
      setMenu(null)
    } else if (e.key.startsWith('Arrow')) {
      e.stopPropagation()
      e.preventDefault()
      const items = [...menuRef.current.querySelectorAll('.menu-drop button:not(:disabled)')]
      const i = items.indexOf(document.activeElement)
      if (e.key === 'ArrowDown') items[(i + 1) % items.length]?.focus()
      if (e.key === 'ArrowUp') items[(i < 0 ? items.length : i) - 1]?.focus()
    }
  }

  const eye = (id, name) => (
    <button type="button" className="eye" aria-pressed={!doc.hidden[id]} aria-label={`Show ${name}`} title={doc.hidden[id] ? 'Show layer' : 'Hide layer'}
      onClick={() => toggle(id, name)}><Icon d={EYE} size={14} /></button>
  )

  return (
    <div className="studio" onPointerEnter={() => { over.current = true }} onPointerLeave={() => { over.current = false }}>
      <div className="studio-menu" ref={menuRef} onKeyDown={onMenuKey}
        onBlur={(e) => { if (!menuRef.current.contains(e.relatedTarget)) setMenu(null) }}>
        <span className="studio-logo" aria-hidden="true" />
        {MENUS.map(([name, items]) => (
          <div key={name} className="menu">
            <button type="button" data-menu={name} aria-expanded={menu === name} aria-controls={`menu-${name}`}
              onClick={() => setMenu(menu === name ? null : name)} onPointerEnter={() => menu && setMenu(name)}>{name}</button>
            {menu === name && (
              <div className="menu-drop" id={`menu-${name}`}>
                {items.map(([label, keys, run, ok = true]) => (
                  <button key={label} type="button" disabled={!ok} onClick={() => { setMenu(null); run() }}>
                    <span>{label}</span><kbd>{keys}</kbd>
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="studio-options">
        <Icon d={t.d} size={14} />
        {tool === 'move' && <span>{selBoard ? `${selBoard.label}, ${BOARD.w} × ${BOARD.h} px at ${doc.pos[sel].x}, ${doc.pos[sel].y}` : 'Nothing selected'}</span>}
        {(tool === 'brush' || tool === 'eraser') && (
          <label className="opt-size">Size <input type="range" min="1" max="60" value={size} onChange={(e) => setSize(+e.target.value)} /> <output>{size} px</output></label>
        )}
        {tool === 'brush' && (
          <span className="opt-colors" role="group" aria-label="Brush colour">
            {COLORS.map((c) => (
              <button key={c} type="button" style={{ background: c }} aria-label={c} aria-pressed={color === c} onClick={() => setColor(c)} />
            ))}
            <label className="opt-picker" title="Pick any colour">
              <span className="sr-only">Pick any colour</span>
              <input type="color" value={color} onChange={(e) => setColor(e.target.value)} />
            </label>
          </span>
        )}
        {(tool === 'zoom' || tool === 'hand') && (
          <span className="opt-buttons">
            <button type="button" onClick={() => zoomBy(0.8)}>Zoom out</button>
            <button type="button" onClick={() => zoomBy(1.25)}>Zoom in</button>
            <button type="button" onClick={actual}>100%</button>
            <button type="button" onClick={() => setView(null)}>Fit on screen</button>
          </span>
        )}
      </div>

      <div className="studio-body">
        <div className="studio-tools" role="toolbar" aria-label="Tools" aria-orientation="vertical">
          {TOOLS.map((x) => (
            <button key={x.id} type="button" title={`${x.name} (${x.key.toUpperCase()})`} aria-label={`${x.name} (${x.key.toUpperCase()})`}
              aria-pressed={tool === x.id} onClick={() => setTool(x.id)}><Icon d={x.d} /></button>
          ))}
          <span className="swatches" aria-hidden="true"><i style={{ background: color }} /><i /></span>
        </div>

        <div className="studio-canvas">
          <div className="studio-tab">posters.psd<span className="tab-zoom"> @ {pct}%</span> (RGB/8){hist.at > 0 ? '*' : ''}</div>
          <div ref={vpRef} className={`studio-viewport tool-${tool}`}
            onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
            onPointerLeave={() => setCursor(null)} onTouchStart={(e) => { if (!narrow()) e.stopPropagation() }}>
            <div className="pasteboard" style={{ transform: `translate(${shown.x}px, ${shown.y}px) scale(${shown.z})`, '--z': shown.z,
              '--fx': doc.hidden.adjust ? 'none' : filterOf(doc.adj) }}>
              <div className="studio-head" style={{ width: HEAD.w }}>{head}</div>
              {boards.map((b) => !doc.hidden[b.p.id] && (
                <button key={b.key} type="button" data-key={b.key} className={`artboard${sel === b.key ? ' selected' : ''}`}
                  style={{ left: doc.pos[b.key].x, top: doc.pos[b.key].y, width: BOARD.w }} aria-pressed={sel === b.key}
                  onClick={(e) => { if (e.detail === 0 || narrow()) activate(b) }}>
                  <span className="artboard-name">{b.label}</span>
                  <span className="artboard-art" style={{ height: BOARD.h }}>
                    {b.src ? <img src={b.src} alt={b.alt ?? ''} loading="lazy" draggable="false" /> : <span className="artboard-empty">Artwork coming soon<span className="sr-only">: {b.p.title}</span></span>}
                  </span>
                  <span className="artboard-info"><strong>{b.p.title}</strong>{b.p.summary}</span>
                  {sel === b.key && <span className="handles" aria-hidden="true">
                    {HANDLES.map(([x, y]) => <i key={`${x}-${y}`} style={{ left: `${x}%`, top: `${y}%` }} />)}
                    <em>{BOARD.w} × {BOARD.h}</em>
                  </span>}
                </button>
              ))}
              {!doc.hidden.sketch && (
                <svg className="sketch" aria-hidden="true">
                  {doc.strokes.map((s, i) => <polyline key={i} points={s.pts.join(' ')} stroke={s.color} strokeWidth={s.size} />)}
                </svg>
              )}
            </div>
            {rulers && <>
              <div className="ruler ruler-x" aria-hidden="true">
                {marks(shown.x, shown.z, vp.w).map(([v, at]) => <span key={v} style={{ left: at }}>{v}</span>)}
                {cursor && <i style={{ left: cursor.px }} />}
              </div>
              <div className="ruler ruler-y" aria-hidden="true">
                {marks(shown.y, shown.z, vp.h).map(([v, at]) => <span key={v} style={{ top: at }}>{v}</span>)}
                {cursor && <i style={{ top: cursor.py }} />}
              </div>
            </>}
            {cursor && (tool === 'brush' || tool === 'eraser') && (
              <span className="brush-ring" aria-hidden="true" style={{ left: cursor.px, top: cursor.py, width: size * shown.z, height: size * shown.z }} />
            )}
          </div>
          <div className="studio-status">
            <span>{pct}%</span>
            <span>{cursor ? `X ${Math.round(cursor.x)}  Y ${Math.round(cursor.y)} px` : `${boards.length} artboard${boards.length > 1 ? 's' : ''}`}</span>
            <span className="status-hint">{t.name}: {t.hint}</span>
          </div>
        </div>

        <aside className="studio-panels">
          <section className="studio-panel">
            <div className="panel-tabs">
              {[['layers', 'Layers'], ['history', 'History']].map(([id, name]) => (
                <button key={id} type="button" aria-pressed={top === id} onClick={() => setTop(id)}>{name}</button>
              ))}
            </div>
            {top === 'layers' ? (
              <ul className="layers" aria-label="Layers">
                <li className={doc.hidden.adjust ? 'off' : ''}>
                  {eye('adjust', 'Adjustments')}
                  <button type="button" className="layer-main" onClick={() => setBottom('adjust')}>
                    <span className="layer-thumb adj" /><span className="layer-text"><strong>Adjustments</strong><span>Brightness, contrast, colour</span></span>
                  </button>
                </li>
                <li className={doc.hidden.sketch ? 'off' : ''}>
                  {eye('sketch', 'Sketch')}
                  <button type="button" className="layer-main" onClick={() => setTool('brush')}>
                    <span className="layer-thumb sketch-thumb" /><span className="layer-text"><strong>Sketch</strong><span>{doc.strokes.length} stroke{doc.strokes.length === 1 ? '' : 's'}</span></span>
                  </button>
                </li>
                <li>
                  <span className="eye locked" aria-hidden="true"><Icon d={EYE} size={14} /></span>
                  <span className="layer-main"><span className="layer-thumb text">T</span><span className="layer-text"><strong>Title</strong><span>Text, locked</span></span></span>
                </li>
                {projects.map((p) => {
                  const first = boards.find((b) => b.p === p)
                  return (
                    <li key={p.id} className={`${doc.hidden[p.id] ? 'off' : ''}${selBoard?.p === p ? ' on' : ''}`}>
                      {eye(p.id, p.name)}
                      <button type="button" className="layer-main" onClick={() => { setSel(first.key); setBottom('properties'); present(first.key) }}>
                        <span className="layer-thumb">{p.image && <img src={p.image} alt="" loading="lazy" />}</span>
                        <span className="layer-text"><strong>{p.name}</strong><span>{p.title}</span></span>
                      </button>
                    </li>
                  )
                })}
                <li>
                  <span className="eye locked" aria-hidden="true"><Icon d={EYE} size={14} /></span>
                  <span className="layer-main"><span className="layer-thumb white" /><span className="layer-text"><strong>Background</strong><span>Locked</span></span></span>
                </li>
              </ul>
            ) : (
              <ol className="history" aria-label="History">
                {hist.list.map((h, i) => (
                  <li key={i}><button type="button" className={i > hist.at ? 'undone' : ''} aria-current={i === hist.at ? 'step' : undefined}
                    onClick={() => dispatch({ type: 'goto', at: i })}>{h.label}</button></li>
                ))}
              </ol>
            )}
          </section>

          <section className="studio-panel">
            <div className="panel-tabs">
              {[['properties', 'Properties'], ['adjust', 'Adjustments']].map(([id, name]) => (
                <button key={id} type="button" aria-pressed={bottom === id} onClick={() => setBottom(id)}>{name}</button>
              ))}
            </div>
            {bottom === 'properties' ? (
              selBoard ? (
                <div className="props">
                  <h3>{selBoard.p.title}</h3>
                  <p className="props-meta">{selBoard.p.name}, {selBoard.p.year}</p>
                  <p>{selBoard.p.summary}</p>
                  <dl>
                    <div><dt>W</dt><dd>{BOARD.w}</dd></div><div><dt>H</dt><dd>{BOARD.h}</dd></div>
                    <div><dt>X</dt><dd>{doc.pos[sel].x}</dd></div><div><dt>Y</dt><dd>{doc.pos[sel].y}</dd></div>
                  </dl>
                  {selBoard.p.details && <p>{selBoard.p.details}</p>}
                  {onOpen && <button type="button" className="props-open" aria-haspopup="dialog" onClick={() => onOpen(selBoard.p)}>Open project</button>}
                </div>
              ) : (
                <div className="props">
                  <p>posters.psd, {boards.length} artboard{boards.length > 1 ? 's' : ''}, RGB/8.</p>
                  <p className="props-meta">Select an artboard to see its project.</p>
                </div>
              )
            ) : (
              <div className="props adjust">
                {ADJ.map(([k, name, min, max]) => (
                  <label key={k}>
                    <span>{name}</span><output>{doc.adj[k]}</output>
                    <input type="range" min={min} max={max} value={doc.adj[k]}
                      onChange={(e) => commit(name, { ...doc, adj: { ...doc.adj, [k]: +e.target.value } }, true)} />
                  </label>
                ))}
                <button type="button" disabled={filterOf(doc.adj) === 'none'} onClick={() => commit('Reset adjustments', { ...doc, adj: NO_ADJ })}>Reset</button>
              </div>
            )}
          </section>
        </aside>
      </div>
    </div>
  )
}
