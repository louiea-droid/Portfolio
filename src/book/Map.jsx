// The map: a pixel overworld with one landmark per page, joined by a trail in page order.
// Picking a place sets the hash; Book's hashchange handler plays that page's own way in.
// A native <dialog>: it traps focus, Esc closes it, and Book and Studio ignore keys while it's open.
import { useEffect, useRef } from 'react'
import { PAGES } from './book.js'
import { chapters, places } from '../content.js'
import { M, draw } from '../guide/player.js'
import { achieve } from './hud.js'
import { sfx } from '../sound.js'

const W = 200, H = 120 // the map's pixel grid

// Landmarks, drawn from rects [x, y, w, h, colour] relative to the building's top-left. at = its bottom centre.
const SPOTS = {
  graphic: { at: [32, 38], h: 16, rects: [
    [1, 7, 16, 9, '#d9d4c4'], [2, 2, 14, 2, '#6f80e6'], [0, 4, 18, 3, '#8b9cff'],
    [3, 9, 3, 3, '#f2b880'], [12, 9, 3, 3, '#5be0c4'], [8, 11, 3, 5, '#3b3f52'],
  ] },
  image: { at: [96, 32], h: 16, rects: [
    [1, 6, 16, 10, '#cfc8b6'], [0, 4, 18, 2, '#3b3f52'], [4, 0, 10, 5, '#2a2e3a'], [7, 1, 4, 3, '#8b9cff'],
    [12, 1, 1, 1, '#ffffff'], [3, 9, 3, 3, '#f4f1e6'], [12, 9, 3, 3, '#f4f1e6'], [8, 11, 3, 5, '#3b3f52'],
  ] },
  model: { at: [166, 41], h: 16, rects: [
    [0, 6, 18, 10, '#8a6f55'], [2, 4, 14, 2, '#f2b880'], [5, 2, 8, 2, '#f2b880'], [8, 0, 2, 2, '#f2b880'],
    [5, 9, 8, 7, '#3b3f52'], [5, 11, 8, 1, '#5a5f73'], [5, 13, 8, 1, '#5a5f73'],
  ] },
  web: { at: [137, 99], h: 26, rects: [
    [8, 0, 1, 4, '#9aa6b8'], [5, 4, 8, 22, '#24303f'], [4, 24, 10, 2, '#1a2330'],
    ...[0, 1, 2, 3, 4, 5].flatMap((i) => [[7, 7 + i * 3, 1, 1, '#5be0c4'], [10, 7 + i * 3, 1, 1, '#5be0c4']]),
  ] },
  contact: { at: [48, 100], h: 16, rects: [
    [2, 7, 14, 9, '#e8dcc4'], [13, 0, 2, 4, '#7a4a3c'], [5, 1, 8, 2, '#b5654f'], [2, 3, 14, 2, '#b5654f'], [0, 5, 18, 2, '#b5654f'],
    [4, 9, 3, 3, '#f2b880'], [11, 9, 3, 3, '#f2b880'], [8, 11, 3, 5, '#5a3d2e'],
  ] },
}
// The trail, one polyline per step from a page to the next (orthogonal, so it stays on the pixel grid).
const TRAIL = [
  [[32, 38], [32, 44], [96, 44], [96, 32]],
  [[96, 44], [166, 44], [166, 41]],
  [[166, 44], [166, 106], [137, 106], [137, 99]],
  [[137, 106], [48, 106], [48, 100]],
]
const TREES = [[8, 8], [58, 10], [128, 8], [184, 14], [10, 66], [72, 74], [112, 80], [186, 76], [18, 104], [180, 104], [60, 60], [150, 62]]

// "x,y" strings, so dots where lines meet are drawn once
const dots = [...new Set(TRAIL.flatMap((line) => line.slice(1).flatMap(([x2, y2], i) => {
  const [x1, y1] = line[i], n = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1))
  return Array.from({ length: Math.floor(n / 4) + 1 }, (_, k) => `${x1 + Math.sign(x2 - x1) * k * 4},${y1 + Math.sign(y2 - y1) * k * 4}`)
})))].map((p) => p.split(',').map(Number))
const pct = (v, of) => `${(v / of) * 100}%`

function Scenery() {
  return (
    <svg className="map-art" viewBox={`0 0 ${W} ${H}`} shapeRendering="crispEdges" aria-hidden="true">
      <rect width={W} height={H} fill="#2f4a3a" />
      {[[14, 20, 30, 6], [120, 24, 26, 5], [24, 80, 34, 6], [150, 88, 22, 5], [70, 30, 14, 4]].map(([x, y, w, h]) => <rect key={`g${x}`} x={x} y={y} width={w} height={h} fill="#36573f" />)}
      <rect x="88" y="52" width="24" height="2" fill="#2b4466" /><rect x="84" y="54" width="32" height="8" fill="#2b4466" /><rect x="86" y="62" width="28" height="2" fill="#2b4466" />
      <rect x="92" y="56" width="4" height="1" fill="#4a6a94" /><rect x="104" y="59" width="5" height="1" fill="#4a6a94" />
      {dots.map(([x, y]) => <rect key={`${x},${y}`} x={x - 1} y={y - 1} width="2" height="2" fill="#d9c99a" />)}
      {TREES.map(([x, y]) => (
        <g key={`t${x}`} transform={`translate(${x} ${y})`}>
          <rect x="2" y="5" width="2" height="2" fill="#4a3a2c" /><rect x="1" y="0" width="4" height="1" fill="#1f3329" />
          <rect x="0" y="1" width="6" height="3" fill="#1f3329" /><rect x="1" y="4" width="4" height="1" fill="#1f3329" />
        </g>
      ))}
      {Object.entries(SPOTS).map(([id, s]) => (
        <g key={id} className={`map-spot map-${id}`} transform={`translate(${s.at[0] - 9} ${s.at[1] - s.h})`}>
          <rect x="-1" y={s.h} width="20" height="2" fill="rgb(0 0 0 / 0.25)" />
          {s.rects.map(([x, y, w, h, c], i) => <rect key={i} x={x} y={y} width={w} height={h} fill={c} />)}
        </g>
      ))}
    </svg>
  )
}

// page: the page Louie is on. open: whether the file is open (the map's button only shows then).
export default function WorldMap({ page, open }) {
  const box = useRef(null)
  const here = PAGES[page]

  const show = () => { sfx.map(); achieve('map'); box.current.showModal(); box.current.querySelector(`[data-id="${here}"]`)?.focus() }
  const go = (id) => {
    box.current.close()
    if (id !== here) sfx.chime()
    if (id !== here) location.assign(`#${id}`) // fires hashchange, like a link
  }

  // M opens the map, unless someone is typing.
  useEffect(() => {
    if (!open) return
    const onKey = (e) => {
      if (e.key.toLowerCase() !== 'm' || e.ctrlKey || e.metaKey || e.altKey) return
      if (document.querySelector('dialog[open]') || e.target.closest?.('input, textarea, select, [contenteditable]')) return
      show()
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  })

  // Arrow keys walk the trail: right/down to the next place, left/up to the one before.
  const onKey = (e) => {
    const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]
    if (!d) return
    e.preventDefault()
    const i = PAGES.indexOf(document.activeElement?.dataset.id)
    box.current.querySelector(`[data-id="${PAGES[(i + d + PAGES.length) % PAGES.length]}"]`)?.focus()
  }

  const [hx, hy] = SPOTS[here].at
  return (
    <>
      {open && <button type="button" className="map-btn" onClick={show} aria-haspopup="dialog">Map <kbd>M</kbd></button>}
      <dialog className="map" ref={box} aria-labelledby="map-title" onKeyDown={onKey}
        onClick={(e) => { if (e.target === box.current) box.current.close() }}>
        <div className="map-head">
          <h2 id="map-title">Map</h2>
          <button type="button" className="map-close" onClick={() => box.current.close()}>Close</button>
        </div>
        <div className="map-world">
          <Scenery />
          <canvas className="map-me" ref={(el) => { if (el) draw(el, M.idle[0]) }} aria-hidden="true"
            style={{ left: pct(hx - 19, W), top: pct(hy - 14, H) }} />
          {PAGES.map((id) => {
            const s = SPOTS[id]
            return (
              <button key={id} type="button" data-id={id} className="map-place" onClick={() => go(id)}
                aria-current={id === here ? 'location' : undefined}
                style={{ left: pct(s.at[0], W), top: pct(s.at[1] - s.h, H), height: pct(s.h, H) }}>
                <span className="map-label">
                  <b>{places[id]}</b>
                  <span>{id === here ? 'You are here' : chapters.find((c) => c.id === id).title}</span>
                </span>
              </button>
            )
          })}
        </div>
        <p className="map-hint">Arrow keys pick a place, Enter goes there, Esc closes the map.</p>
      </dialog>
    </>
  )
}
