// Switching between the classic site and the folder, without a reload (mode.js swaps it in place).
// Classic -> folder: pixel Louie jumps into the photo panel, the panel grows until it fills the screen,
// the folder is swapped in underneath, and the photo flies to the cover, becoming the taped polaroid.
// Folder -> classic: the reverse; the polaroid lifts off, the dark shrinks back into the hero panel
// and the photo settles into it. Reduced motion: a short fade.
import { profile } from './content.js'
import { switchTo } from './mode.js'

const frame = () => new Promise((r) => requestAnimationFrame(r))
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const px = (n) => `${n}px`
const EASE = 'cubic-bezier(.7,0,.2,1)'
const TILT = 2.5 // the polaroid's rotation on the cover, deg (index.css .photo)

function add(tag, cls, parent = document.body) {
  const e = document.createElement(tag)
  e.className = cls
  parent.append(e)
  return e
}

// Waits for a selector to appear (the other version mounting), then for it to lay out.
async function until(sel, ms = 6000) {
  const t = performance.now()
  let e = null
  while (!(e = document.querySelector(sel)) && performance.now() - t < ms) await frame()
  await frame(); await frame()
  return e
}

// The hero's ink panel is .f-hero-art::before (inset differs on phones).
function panelBox(art) {
  const a = art.getBoundingClientRect(), s = getComputedStyle(art, '::before')
  const t = parseFloat(s.top) || 0, l = parseFloat(s.left) || 0, r = parseFloat(s.right) || 0, b = parseFloat(s.bottom) || 0
  return { left: a.left + l, top: a.top + t, width: a.width - l - r, height: a.height - t - b }
}
// clip-path for a full-screen layer cut down to a box.
const clipTo = (r, round) => `inset(${px(r.top)} ${px(innerWidth - r.left - r.width)} ${px(innerHeight - r.top - r.height)} ${px(r.left)} round ${round})`
const FULL = 'inset(0px 0px 0px 0px round 0px 0px 0px 0px)'
const ROUND = '28px 28px 0px 0px'

// The polaroid on the cover, if it's on screen: its untilted box and the frame's padding.
function polaroid() {
  const p = document.querySelector('.cover .photo')
  if (!p) return null
  const r = p.getBoundingClientRect()
  // Hit-testing skips pointer-events: none, which the click lock puts on the body: lift it to look.
  const root = document.documentElement, lock = root.dataset.portal
  delete root.dataset.portal
  const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
  if (lock) root.dataset.portal = lock
  if (!hit?.closest('.cover .front')) return null // the folder is open: the cover isn't showing
  // Undo the tilt on the bounding box: W = w cos + h sin, H = w sin + h cos.
  const a = (TILT * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), d = c * c - s * s
  const w = (r.width * c - r.height * s) / d, h = (r.height * c - r.width * s) / d
  const pad = parseFloat(getComputedStyle(p).paddingTop) * (w / p.offsetWidth)
  return { left: r.left + r.width / 2 - w / 2, top: r.top + r.height / 2 - h / 2, width: w, height: h, pad }
}

// The flying photo: the cut-out over the polaroid shot, cross-faded on the way.
function photo(r) {
  const wrap = add('div', 'portal-photo')
  const cut = add('img', '', wrap)
  cut.src = profile.photo.cutout ?? profile.photo.src
  const shot = add('img', 'portal-shot', wrap)
  shot.src = profile.photo.src
  Object.assign(wrap.style, { left: px(r.left), top: px(r.top), width: px(r.width), height: px(r.height) })
  return { wrap, shot }
}
const asCutout = (r) => ({ left: px(r.left), top: px(r.top), width: px(r.width), height: px(r.height), padding: '0px', rotate: '0deg', backgroundColor: 'rgb(255 255 255 / 0)' })
const asPolaroid = (r) => ({ left: px(r.left), top: px(r.top), width: px(r.width), height: px(r.height), padding: px(r.pad), rotate: `${TILT}deg`, backgroundColor: 'rgb(255 255 255 / 1)' })

async function fade(mode) {
  const veil = add('i', 'portal-veil')
  await veil.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, fill: 'forwards' }).finished
  if (mode === 'folder') await import('./book/Book.jsx')
  switchTo(mode)
  scrollTo(0, 0)
  await until(mode === 'folder' ? '.stage' : '.flat')
  await veil.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250, fill: 'forwards' }).finished
  veil.remove()
}

async function toFolder() {
  const load = import('./book/Book.jsx') // starts downloading now, ready by the time the panel fills
  if (scrollY > 2) { // the hero is where it starts: glide back up to it first
    scrollTo({ top: 0, behavior: 'smooth' })
    const t = performance.now()
    while (scrollY > 2 && performance.now() - t < 1200) await frame()
    scrollTo(0, 0)
  }
  const art = document.querySelector('.f-hero-art'), img = art.querySelector(':scope > img')
  const me = document.querySelector('.pixel-me canvas')

  // He jumps down into the picture: the clip keeps his feet line still, so he sinks into the panel.
  if (me?.offsetWidth) {
    dispatchEvent(new Event('pixel:dive'))
    const h = me.offsetHeight
    await me.animate([
      { transform: 'translateY(0)', clipPath: 'inset(0 0 0 0)' },
      { transform: 'translateY(-26px)', clipPath: 'inset(0 0 0 0)', offset: 0.32 },
      { transform: `translateY(${h}px)`, clipPath: 'inset(0 0 100% 0)' },
    ], { duration: 640, easing: 'cubic-bezier(.5,0,.8,.4)', fill: 'forwards' }).finished
  }

  // The panel grows to fill the screen; the photo stays where it is, on top.
  const from = panelBox(art), ir = img.getBoundingClientRect()
  const panel = add('div', 'portal-panel')
  const pic = photo(ir)
  document.documentElement.classList.add('portal-hide') // hides the real hero art (flat.css)
  await panel.animate([{ clipPath: clipTo(from, ROUND) }, { clipPath: FULL }], { duration: 820, easing: EASE, fill: 'forwards' }).finished

  await load
  switchTo('folder')
  const to = (await until('.cover .photo')) && polaroid()
  if (to) {
    // The photo flies to the cover and turns into the taped polaroid.
    pic.shot.animate([{ opacity: 0 }, { opacity: 0, offset: 0.35 }, { opacity: 1 }], { duration: 900, easing: 'ease-out', fill: 'forwards' })
    await pic.wrap.animate([asCutout(ir), asPolaroid(to)], { duration: 900, easing: EASE, fill: 'forwards' }).finished
  }
  await panel.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 480, easing: 'ease-out', fill: 'forwards' }).finished
  await pic.wrap.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'forwards' }).finished
  panel.remove(); pic.wrap.remove()
}

async function toClassic() {
  const root = document.documentElement
  const from = polaroid()
  const panel = add('div', 'portal-panel')
  const pic = from && photo(from)
  if (pic) { Object.assign(pic.wrap.style, asPolaroid(from)); pic.shot.style.opacity = '1' }
  root.classList.add('portal-hide')
  // The dark fills in behind the polaroid, which lifts off the cover.
  if (pic) pic.wrap.animate([{ scale: 1, boxShadow: '0 0 0 rgb(0 0 0 / 0)' }, { scale: 1.06, boxShadow: '0 30px 60px -20px rgb(0 0 0 / 0.6)' }], { duration: 420, easing: 'ease-out', fill: 'forwards' })
  await panel.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 420, easing: 'ease-in', fill: 'forwards' }).finished

  root.classList.add('portal-in') // the hero waits (flat.css) until it's been put back together
  switchTo('classic')
  scrollTo(0, 0)
  const art = await until('.f-hero-art')
  const to = panelBox(art), ir = art.querySelector(':scope > img').getBoundingClientRect()
  // The dark shrinks back into the hero panel while the photo settles into its place.
  const shrink = panel.animate([{ clipPath: FULL }, { clipPath: clipTo(to, ROUND) }], { duration: 820, easing: EASE, fill: 'forwards' }).finished
  const settle = pic
    ? (pic.shot.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 700, easing: 'ease-in', fill: 'forwards' }),
      pic.wrap.animate([{ ...asPolaroid(from), scale: 1.06 }, { ...asCutout(ir), scale: 1 }], { duration: 900, easing: EASE, fill: 'forwards' }).finished)
    : Promise.resolve()
  await Promise.all([shrink, settle])
  root.classList.remove('portal-hide')
  await frame()
  panel.remove(); pic?.wrap.remove()
  root.classList.remove('portal-in') // the name, lines and pixel Louie play their entrance now
}

// The version switch, the "Take it apart in 3D" button and the footer link call this.
export async function leave(mode) {
  const root = document.documentElement
  if (root.dataset.portal) return
  root.dataset.portal = 'on' // ignores clicks while it plays
  try {
    if (still()) await fade(mode)
    else if (mode === 'folder') await toFolder()
    else await toClassic()
  } finally {
    delete root.dataset.portal
    root.classList.remove('portal-in', 'portal-hide')
    document.querySelectorAll('.portal-panel, .portal-photo, .portal-veil').forEach((e) => e.remove())
  }
}
