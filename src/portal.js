// Switching between the classic site and the folder. A pixel portal opens (under pixel Louie, who
// jumps in, when he's on screen; otherwise on the button that was pressed), the page closes in on
// it, and after the reload the other version opens out of the ring in the middle of the screen.
// Reduced motion: a short fade both ways.
import { createRing } from './book/ring.js'
import { switchTo } from './mode.js'

const KEY = 'portal' // sessionStorage flag: the next page load opens out of a portal
const DARK = '#0c0f15'
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches
// Diameter that covers the whole screen from (x, y).
const span = (x, y) => 2 * Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
const px = (n) => `${n}px`

function layer(x, y) {
  const hole = document.createElement('i')
  hole.className = 'portal-hole'
  const ring = document.createElement('canvas')
  ring.className = 'portal-ring'
  ring.width = ring.height = 36
  Object.assign(hole.style, { left: px(x), top: px(y) })
  Object.assign(ring.style, { left: px(x), top: px(y) })
  document.body.append(hole, ring)
  const spin = createRing(ring)
  spin.start()
  return { hole, ring, spin, remove() { spin.stop(); hole.remove(); ring.remove() } }
}

const pop = (ring, flat, dir) => ring.animate([
  { transform: `translate(-50%,-50%)${flat} scale(0)` },
  { transform: `translate(-50%,-50%)${flat} scale(1.15)`, offset: 0.7 },
  { transform: `translate(-50%,-50%)${flat} scale(1)` },
], { duration: 300, easing: 'steps(6)', direction: dir, fill: 'forwards' }).finished

export async function leave(mode, from) {
  const root = document.documentElement
  if (root.dataset.portal) return
  root.dataset.portal = 'out' // ignore clicks while it plays
  try { sessionStorage.setItem(KEY, '1') } catch { /* no flag: the next page just appears */ }
  // Back from the next page can restore this one from the cache with the portal shut: reopen it.
  addEventListener('pageshow', (e) => { if (e.persisted) location.reload() }, { once: true })

  if (still()) {
    const veil = document.createElement('i')
    veil.className = 'portal-veil'
    document.body.append(veil)
    await veil.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, fill: 'forwards' }).finished
    return switchTo(mode)
  }

  const me = document.querySelector('.pixel-me canvas')
  const r = me?.getBoundingClientRect()
  const seen = r && r.width && r.bottom > 0 && r.top < innerHeight
  const b = seen ? r : from?.getBoundingClientRect()
  const x = b ? b.left + b.width / 2 : innerWidth / 2
  const y = seen ? r.bottom - r.height * 0.04 : b ? b.top + b.height / 2 : innerHeight / 2
  const p = layer(x, y)
  p.ring.style.width = px(seen ? r.width * 1.2 : 110)
  Object.assign(p.hole.style, { width: px(span(x, y)), height: px(span(x, y)) })
  // A floor portal under his feet; a round one on a button.
  await pop(p.ring, seen ? ' scaleY(.3)' : '', 'normal')

  const close = () => p.hole.animate([{ width: px(span(x, y)), height: px(span(x, y)) }, { width: '0px', height: '0px' }],
    { duration: 760, easing: 'cubic-bezier(.55,0,.75,.2)', fill: 'forwards' }).finished
  if (seen) {
    dispatchEvent(new Event('pixel:dive'))
    const sink = me.animate([
      { transform: 'translateY(0)', clipPath: 'inset(0 0 0 0)' },
      { transform: 'translateY(-24px)', clipPath: 'inset(0 0 0 0)', offset: 0.3 },
      { transform: `translateY(${r.height}px)`, clipPath: 'inset(0 0 100% 0)' },
    ], { duration: 620, easing: 'cubic-bezier(.5,0,.8,.4)', fill: 'forwards' }).finished
    // The dark closes a beat after he jumps, so he's the last thing you see.
    await Promise.all([sink, wait(120).then(close)])
  } else {
    await close()
  }
  await wait(120) // a moment of just the ring in the dark
  switchTo(mode)
}

// Called once before the app renders: if we came through a portal, start dark with the ring in
// the middle, then open out of it once the page has painted.
export function arrive() {
  const root = document.documentElement
  let flag = null
  try { flag = sessionStorage.getItem(KEY); sessionStorage.removeItem(KEY) } catch { /* ignore */ }
  if (!flag) return root.classList.remove('arriving')

  const x = innerWidth / 2, y = innerHeight / 2
  if (still()) {
    const veil = document.createElement('i')
    veil.className = 'portal-veil'
    document.body.append(veil)
    root.classList.remove('arriving')
    return void wait(250).then(() => veil.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250, fill: 'forwards' }).finished).then(() => veil.remove())
  }
  const p = layer(x, y)
  p.ring.style.width = '110px'
  p.ring.style.transform = 'translate(-50%,-50%) scale(1)'
  root.classList.remove('arriving') // the inline cover from index.html; the layer takes over

  // Wait for the page (and the lazily loaded folder) to paint before opening.
  const painted = async () => {
    const t = performance.now()
    while (!document.getElementById('root')?.childElementCount && performance.now() - t < 4000) await wait(50)
    await Promise.race([document.fonts.ready, wait(1500)])
    await wait(300)
  }
  painted().then(async () => {
    const s = px(span(x, y))
    const open = p.hole.animate([{ width: '0px', height: '0px' }, { width: s, height: s }],
      { duration: 860, easing: 'cubic-bezier(.2,.6,.35,1)', fill: 'forwards' }).finished
    await wait(260)
    await pop(p.ring, '', 'reverse')
    await open
    p.remove()
  })
}
