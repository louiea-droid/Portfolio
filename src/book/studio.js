// Pure logic for the Graphic page's editor (Studio.jsx): where artboards start, the view
// (zoom z, pan x/y in screen px), undo history, the sketch eraser and the adjustment filter.
// Tested by scripts/check-book.mjs.

export const BOARD = { w: 320, h: 400 }
export const HEAD = { w: 620, h: 200 } // the page title and lede, a text layer at the doc's origin
const GAP = 60
export const ZMIN = 0.1
export const ZMAX = 4
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))

// Artboards in one row under the title.
export const layoutBoards = (n) => Array.from({ length: n }, (_, i) => ({ x: i * (BOARD.w + GAP), y: HEAD.h + 40 }))

// The view that shows all of `b` (doc px) centred in a viewport of `vp` (screen px), at most 100%.
export function fit(b, vp, pad = 40) {
  const z = clamp(Math.min((vp.w - 2 * pad) / b.w, (vp.h - 2 * pad) / b.h), ZMIN, 1)
  return { z, x: (vp.w - b.w * z) / 2 - b.x * z, y: (vp.h - b.h * z) / 2 - b.y * z }
}

// Zoom by `f` around the screen point (px, py), which stays put.
export function zoomAt(v, f, px, py) {
  const z = clamp(v.z * f, ZMIN, ZMAX)
  return { z, x: px - ((px - v.x) * z) / v.z, y: py - ((py - v.y) * z) / v.z }
}

export const toDoc = (v, px, py) => [(px - v.x) / v.z, (py - v.y) / v.z]

// Distance from (x, y) to the segment a-b.
function toSeg(x, y, [ax, ay], [bx, by]) {
  const dx = bx - ax, dy = by - ay
  const t = dx || dy ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))) : 0
  return Math.hypot(ax + t * dx - x, ay + t * dy - y)
}

// Remove every stroke that passes under the eraser (radius r). Same array if nothing hit.
export function erase(strokes, x, y, r) {
  const hit = (s) => s.pts.some((p, i) => toSeg(x, y, p, s.pts[i + 1] ?? p) <= r + s.size / 2)
  const kept = strokes.filter((s) => !hit(s))
  return kept.length === strokes.length ? strokes : kept
}

// Undo history: a list of { label, doc } and the current index. `live` previews a doc (a slider
// being dragged) without adding a step; the next commit or goto drops it.
const MAX = 30
export const historyInit = (doc) => ({ list: [{ label: 'Open', doc }], at: 0, live: null })
export const current = (h) => h.live ?? h.list[h.at].doc

export function historyReduce(h, a) {
  switch (a.type) {
    case 'live':
      return { ...h, live: a.doc }
    case 'goto':
      return { ...h, at: clamp(a.at, 0, h.list.length - 1), live: null }
    case 'commit': {
      // merge: a slider drag keeps replacing its own step instead of adding one per tick
      if (a.merge && h.at > 0 && h.at === h.list.length - 1 && h.list[h.at].label === a.label) {
        return { list: [...h.list.slice(0, h.at), { label: a.label, doc: a.doc }], at: h.at, live: null }
      }
      let list = [...h.list.slice(0, h.at + 1), { label: a.label, doc: a.doc }]
      if (list.length > MAX) list = [list[0], ...list.slice(list.length - MAX + 1)]
      return { list, at: list.length - 1, live: null }
    }
    default:
      return h
  }
}

// Adjustment layer values (-100..100, hue -180..180) as a CSS filter.
export function filterOf({ b, c, s, h }) {
  if (!b && !c && !s && !h) return 'none'
  return `brightness(${1 + b / 100}) contrast(${1 + c / 100}) saturate(${1 + s / 100}) hue-rotate(${h}deg)`
}
