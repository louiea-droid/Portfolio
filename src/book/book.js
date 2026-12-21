// Folder navigation: pure, no DOM. Tested by scripts/check-book.mjs.
import { chapters, projects } from '../content.js'

// The pages, in order: every chapter except the cover (intro).
export const PAGES = chapters.filter((c) => c.id !== 'intro').map((c) => c.id)
export const ROOM = PAGES.indexOf('model')

// One step of navigation. d: 1 next, -1 back, 0 close. In the 3D room, next/back walk its
// tutorial steps first. At either end of the file it stays put; closing is explicit.
export function go({ page, step }, d, roomSteps) {
  if (d === 0) return { close: true }
  if (page === ROOM) {
    const n = step + d
    if (n >= 0 && n < roomSteps) return { page, step: n }
  }
  const p = page + d
  if (p < 0 || p >= PAGES.length) return { page, step }
  return { page: p, step: 0 }
}

export const jump = (page) => ({ page, step: 0 })

// Each page has its own way in, used whichever way you arrive (Book plays them; see transitions.js).
// 'flip' is the folder's page turn: reduced motion always gets it (a crossfade).
const ARRIVE = { graphic: 'brush', image: 'flash', model: 'portal', web: 'code', contact: 'menu' }
export const arrival = (page, reduce = false) => (reduce ? 'flip' : ARRIVE[PAGES[page]] ?? 'flip')

// Which sheets flip, and when, to get from one page to another. Forward flips the nearest
// sheet first; backward brings the nearest one back last, so the stack riffles in order.
export function turnOrder(from, to, gap = 110) {
  const out = []
  if (to > from) for (let i = from; i < to; i++) out.push({ index: i, delay: (i - from) * gap })
  else for (let i = from - 1; i >= to; i--) out.push({ index: i, delay: (from - 1 - i) * gap })
  return out
}

// '#web' -> that page; '#work/<id>' -> the project's page plus the project to open.
export function fromHash(hash) {
  const work = hash.match(/^#work\/(.+)$/)
  if (work) {
    const p = projects.find((x) => x.id === work[1])
    return p ? { page: PAGES.indexOf(p.chapter), work: p.id } : { page: -1, work: null }
  }
  return { page: PAGES.indexOf(hash.slice(1)), work: null }
}

export const hashFor = (page) => (page >= 0 ? `#${PAGES[page]}` : '')

// One turn per wheel gesture. A gesture ends after `quiet` ms without wheel events, so
// trackpad inertia can't skip pages. Tiny and mostly-horizontal deltas never turn.
export function createWheelGate(quiet = 200) {
  let last = -Infinity, used = false
  return (now, dy, dx) => {
    if (now - last > quiet) used = false
    last = now
    if (used || Math.abs(dy) < 12 || Math.abs(dx) > Math.abs(dy)) return 0
    used = true
    return dy > 0 ? 1 : -1
  }
}

// A page that scrolls inside itself turns only once it's already at the end you're pushing toward.
export const atEdge = ({ scrollTop, scrollHeight, clientHeight }, dir) =>
  dir > 0 ? scrollTop + clientHeight >= scrollHeight - 2 : scrollTop <= 2

// Swipe left = next, right = back; short or mostly-vertical swipes don't count.
export const swipeDir = (dx, dy) => (Math.abs(dx) > 50 && Math.abs(dx) > 2 * Math.abs(dy) ? (dx < 0 ? 1 : -1) : 0)

// The 3D room's tutorial: whole, apart, one step per part, back together.
// A part without a description shows just its name. A model or video is one step: its line.
export const roomSteps = ({ kind = 'parts', name, text, tour, parts }) => kind !== 'parts' ? [{ focus: -1, explode: 0, text: text || `${name}.` }] : [
  { focus: -1, explode: 0, text: tour.intro },
  { focus: -1, explode: 1, text: tour.apart },
  ...parts.map((p, i) => ({ focus: i, explode: 1, text: p.text ? `${p.label}. ${p.text}` : `${p.label}.` })),
  { focus: -1, explode: 0, text: tour.outro },
]

// Where the pixel guide stands to present an artwork. art: its screen rect; g: his frame size
// (he fills its middle half, so the frame may overlap the art by a fifth). Returns translate
// offsets from his corner (left 0, feet at vh - floor) and whether his bubble opens to the left.
// He prefers the art's right, then its left; his feet line up with its bottom edge.
export function besideArt(art, g, vw, vh, bubble, { floor = 34, top = 64, gap = 8 } = {}) {
  const right = art.right - g.w * 0.2
  const left = art.left - g.w * 0.8
  const fitsRight = right + g.w * 0.8 + bubble <= vw - gap
  const fitsLeft = left + g.w * 0.2 - bubble >= gap && left >= -g.w * 0.2
  const ground = vh - floor
  const y = Math.min(0, Math.max(Math.min(art.bottom, ground) - ground, top + g.h - ground))
  if (fitsRight) return { x: right, y, flip: false }
  if (fitsLeft) return { x: left, y, flip: true }
  return { x: Math.min(right, vw - g.w * 0.8), y, flip: true }
}

// Where he runs to when the visitor right-clicks (cx, cy): feet on the spot, centred on it,
// his head under the top margin, his frame on screen (it may hang off by a fifth, he fills its
// middle). Returns translate offsets from his corner and whether his box opens to the left.
export function runTo(cx, cy, g, vw, vh, bubble, { floor = 34, top = 64, gap = 8 } = {}) {
  const ground = vh - floor
  const x = Math.min(vw - g.w * 0.8, Math.max(-g.w * 0.2, cx - g.w / 2))
  const y = Math.min(0, Math.max(top + g.h - ground, cy - ground))
  return { x, y, flip: x + g.w * 0.8 + bubble > vw - gap }
}
