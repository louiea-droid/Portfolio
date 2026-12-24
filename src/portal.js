// Switching between the classic site and the folder, without a reload (mode.js swaps it in place).
// Classic -> folder: pixel Louie leaps into the photo and merges with it (it turns to pixels, then
// sharpens), then in one morph the panel fills the screen, the folder swaps in underneath and the photo
// carries on onto the cover, becoming the taped polaroid.
// Folder -> classic: the file closes first if it's open, then the same morph runs backwards and he
// leaps back out of the photo. Reduced motion: a short fade.
// The photo copy moves with transforms only (and its frame fades in as its own layer), so it keeps
// gliding while React swaps the versions underneath.
import { profile } from './content.js'
import { switchTo } from './mode.js'
import { pixelate } from './guide/pixelate.js'

const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const frame = () => new Promise((r) => requestAnimationFrame(r))
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const px = (n) => `${n}px`
const TILT = 2.5 // the polaroid's rotation on the cover, deg (index.css .photo)
// The morph is two legs that meet at full speed: speeding up, then slowing down.
const IN = 'cubic-bezier(.5,0,.9,.55)'
const OUT = 'cubic-bezier(.12,.5,.3,1)'
const SMOOTH = 'cubic-bezier(.65,0,.35,1)'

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
const clipTo = (r) => `inset(${px(r.top)} ${px(innerWidth - r.left - r.width)} ${px(innerHeight - r.top - r.height)} ${px(r.left)} round 28px 28px 0px 0px)`
const FULL = 'inset(0px 0px 0px 0px round 0px 0px 0px 0px)'

// The polaroid on the cover, if it's showing: its untilted box and the frame's padding.
function polaroid() {
  const p = document.querySelector('.cover .photo')
  if (!p) return null
  const r = p.getBoundingClientRect()
  // Hit-testing skips pointer-events: none, which the click lock puts on the body: lift it to look.
  const root = document.documentElement, lock = root.dataset.portal
  delete root.dataset.portal
  const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
  if (lock) root.dataset.portal = lock
  if (!hit?.closest('.cover .front')) return null // the file is open: the cover isn't showing
  // Undo the tilt on the bounding box: W = w cos + h sin, H = w sin + h cos.
  const a = (TILT * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), d = c * c - s * s
  const w = (r.width * c - r.height * s) / d, h = (r.height * c - r.width * s) / d
  const pad = parseFloat(getComputedStyle(p).paddingTop) * (w / p.offsetWidth)
  return { left: r.left + r.width / 2 - w / 2, top: r.top + r.height / 2 - h / 2, width: w, height: h, pad }
}

// The photo copy, laid out once at box `s`; every move after is a transform relative to it.
// frame: the polaroid's white border (fades in); inner: the picture (cut-out over the full shot).
function photo(s) {
  const wrap = add('div', 'portal-photo')
  Object.assign(wrap.style, { left: px(s.left), top: px(s.top), width: px(s.width), height: px(s.height) })
  const frame = add('i', 'portal-frame', wrap)
  const inner = add('div', 'portal-inner', wrap)
  const cut = add('img', '', inner)
  cut.src = profile.photo.cutout ?? profile.photo.src
  const shot = add('img', 'portal-shot', inner)
  shot.src = profile.photo.src
  return { s, wrap, frame, inner, shot }
}
// Transform that puts the copy (laid out at s) over box r, turned by rot degrees.
const at = (s, r, rot = 0) => `translate(${px(r.left + r.width / 2 - s.left - s.width / 2)}, ${px(r.top + r.height / 2 - s.top - s.height / 2)}) rotate(${rot}deg) scale(${r.width / s.width}, ${r.height / s.height})`
// The picture inside the polaroid's border.
const framed = (r) => `scale(${1 - (2 * r.pad) / r.width}, ${1 - (2 * r.pad) / r.height})`

// Part of the way from a box to the same box (a little smaller) centred on the screen.
function toward(r, k) {
  const w = r.width * 0.9, h = r.height * 0.9, cx = (innerWidth - w) / 2, cy = (innerHeight - h) / 2
  return { left: r.left + (cx - r.left) * k, top: r.top + (cy - r.top) * k, width: r.width + (w - r.width) * k, height: r.height + (h - r.height) * k }
}
// From his box to the photo's chest, where he lands.
const offsetTo = (m, r) => [r.left + r.width / 2 - (m.left + m.width / 2), r.top + r.height * 0.4 - (m.top + m.height / 2)]
// The photo as pixel art over the copy, block size stepping through `cols`. Returns the canvas.
async function pixels(inner, img, cols, ms = 40) {
  if (!img?.naturalWidth) return null
  const c = add('canvas', 'portal-pix', inner)
  for (const n of cols) { pixelate(img, c, n); await wait(ms) }
  return c
}
const fadeOut = (el, ms) => el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ms, easing: 'ease-out', fill: 'forwards' }).finished

// He leaps between his spot on the panel and the photo (dir 1: in, -1: out).
function leap(me, ir, dir) {
  dispatchEvent(new Event('pixel:jump'))
  const [dx, dy] = offsetTo(me.getBoundingClientRect(), ir)
  const keys = [
    { transform: 'translate(0, 0) scale(1)', opacity: 1 },
    { transform: `translate(${dx * 0.45}px, ${dy * 0.45 - 110}px) scale(0.9)`, opacity: 1, offset: 0.45 },
    { transform: `translate(${dx}px, ${dy}px) scale(0.3)`, opacity: 0 },
  ]
  return me.animate(dir > 0 ? keys : keys.reverse().map((k, i) => ({ ...k, offset: [0, 0.55, 1][i] })),
    { duration: 620, easing: 'cubic-bezier(.4,0,.6,1)', fill: dir > 0 ? 'forwards' : 'none' }).finished
}

async function fade(mode) {
  const veil = add('i', 'portal-veil')
  await veil.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, fill: 'forwards' }).finished
  if (mode === 'folder') await import('./book/Book.jsx')
  switchTo(mode)
  scrollTo(0, 0)
  await until(mode === 'folder' ? '.stage' : '.flat')
  await fadeOut(veil, 250)
  veil.remove()
}

async function toFolder() {
  const root = document.documentElement
  const load = import('./book/Book.jsx') // downloads now; ready by the time the panel fills
  if (scrollY > 2) { // it starts from the hero: glide back up to it first
    scrollTo({ top: 0, behavior: 'smooth' })
    const t = performance.now()
    while (scrollY > 2 && performance.now() - t < 1200) await frame()
    scrollTo(0, 0)
  }
  const art = document.querySelector('.f-hero-art'), img = art.querySelector(':scope > img')
  const me = document.querySelector('.pixel-me canvas')
  const ir = img.getBoundingClientRect(), from = panelBox(art)

  // He leaps onto the photo and merges with it: pixel art, sharpening back into the photo.
  if (me?.offsetWidth) await leap(me, ir, 1)
  const panel = add('div', 'portal-panel')
  panel.style.clipPath = clipTo(from)
  const pic = photo(ir)
  root.classList.add('portal-hide') // the real hero art hides under its copy (flat.css)
  const pix = await pixels(pic.inner, img, [8, 11, 15, 20, 27, 36, 48, 64])
  if (pix) await fadeOut(pix, 180)
  pix?.remove()

  // One morph. Leg 1: the panel fills the screen as the photo speeds toward the middle; the folder
  // swaps in underneath meanwhile. Leg 2: the photo slows onto the cover, becoming the polaroid.
  const mid = toward(ir, 0.45)
  const grow = panel.animate([{ clipPath: clipTo(from) }, { clipPath: FULL }], { duration: 700, easing: SMOOTH, fill: 'forwards' }).finished
  const drift = pic.wrap.animate([{ transform: 'none' }, { transform: at(ir, mid) }], { duration: 950, easing: IN, fill: 'forwards' }).finished
  await grow
  await load
  switchTo('folder')
  const to = (await until('.cover .photo')) && polaroid()
  root.classList.add('portal-hide') // keeps the cover's own polaroid hidden under the copy (index.css)
  await drift
  if (to) {
    const o = { duration: 820, easing: OUT, fill: 'forwards' }
    pic.frame.animate([{ opacity: 0 }, { opacity: 1 }], o)
    pic.inner.animate([{ transform: 'none' }, { transform: framed(to) }], o)
    pic.shot.animate([{ opacity: 0 }, { opacity: 1 }], o)
    const land = pic.wrap.animate([{ transform: at(ir, mid) }, { transform: at(ir, to, TILT) }], o).finished
    await wait(420) // the board fades in under the photo as it slows down
    await Promise.all([land, fadeOut(panel, 520)])
  } else {
    await fadeOut(panel, 520)
  }
  root.classList.remove('portal-hide')
  await fadeOut(pic.wrap, 160)
  panel.remove(); pic.wrap.remove()
}

// The file closes (if it's open) so the morph starts from the cover. Book marks its phase on the crumb.
async function closeFile() {
  const phase = () => document.querySelector('.crumb')?.dataset.phase
  if (!phase() || phase() === 'closed') return
  const t = performance.now()
  let asked = 0
  while (phase() !== 'closed' && performance.now() - t < 6000) {
    // Ask again now and then: a page turn in progress makes the folder ignore it.
    if (phase() === 'open' && performance.now() - asked > 400) { dispatchEvent(new Event('book:close')); asked = performance.now() }
    await wait(60)
  }
  await wait(120) // let the closing settle
}

async function toClassic() {
  const root = document.documentElement
  delete root.dataset.portal // the folder's own close runs on clicks it may need; locked again below
  await closeFile()
  root.dataset.portal = 'on'
  const from = polaroid()
  const panel = add('div', 'portal-panel')
  panel.style.opacity = '0'
  const pic = from && photo(from)
  if (pic) {
    pic.wrap.style.transform = `rotate(${TILT}deg)`
    pic.frame.style.opacity = '1'
    pic.inner.style.transform = framed(from)
    pic.shot.style.opacity = '1'
  }
  root.classList.add('portal-hide') // the cover's polaroid hides under the copy (index.css)

  // Leg 1: the dark fills in as the polaroid lifts off and speeds toward the middle, losing its frame.
  const mid = from && toward(from, 0.45)
  const o1 = { duration: 950, easing: IN, fill: 'forwards' }
  const drift = pic
    ? (pic.frame.animate([{ opacity: 1 }, { opacity: 1, offset: 0.25 }, { opacity: 0, offset: 0.7 }, { opacity: 0 }], { ...o1, easing: 'linear' }),
      pic.inner.animate([{ transform: framed(from) }, { transform: 'none' }], o1),
      pic.wrap.animate([{ transform: `rotate(${TILT}deg)` }, { transform: at(from, mid) }], o1).finished)
    : Promise.resolve()
  await panel.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 560, easing: 'ease-in', fill: 'forwards' }).finished

  root.classList.add('portal-in') // the hero waits (flat.css) until it's been put back together
  switchTo('classic')
  const art = await until('.f-hero-art')
  scrollTo(0, 0) // after mount: Flat scrolls to the hash's section when it mounts
  const img = art.querySelector(':scope > img')
  const to = panelBox(art), ir = img.getBoundingClientRect()
  await drift

  // Leg 2: the dark shrinks back into the hero panel as the photo slows into its place.
  const o2 = { duration: 820, easing: OUT, fill: 'forwards' }
  const shrink = panel.animate([{ clipPath: FULL }, { clipPath: clipTo(to) }], o2).finished
  const land = pic
    ? (pic.shot.animate([{ opacity: 1 }, { opacity: 0, offset: 0.45 }, { opacity: 0 }], { ...o2, easing: 'ease-out' }), pic.wrap.animate([{ transform: at(from, mid) }, { transform: at(from, ir) }], o2).finished)
    : Promise.resolve()
  await Promise.all([shrink, land])

  // The photo turns to pixels, he leaps back out of it, and it sharpens behind him.
  const pix = pic && await pixels(pic.inner, img, [64, 48, 36, 27, 20, 15, 11, 8])
  root.classList.remove('portal-hide', 'portal-in') // the name and lines play their entrance now
  const me = document.querySelector('.pixel-me canvas')
  const out = me?.offsetWidth ? leap(me, ir, -1) : Promise.resolve()
  await wait(200)
  await Promise.all([out, pic ? fadeOut(pic.wrap, 360) : null, fadeOut(panel, 120)])
  pix?.remove(); panel.remove(); pic?.wrap.remove()
}

// The version switch, the "Take it apart in 3D" button and the footer link call this.
let busy = false // one switch at a time (the click lock lifts while the file closes)

export async function leave(mode) {
  const root = document.documentElement
  if (busy) return
  busy = true
  root.dataset.portal = 'on' // ignores clicks while it plays
  try {
    if (still()) await fade(mode)
    else if (mode === 'folder') await toFolder()
    else await toClassic()
  } finally {
    delete root.dataset.portal
    root.classList.remove('portal-in', 'portal-hide')
    document.querySelectorAll('.portal-panel, .portal-photo, .portal-veil').forEach((e) => e.remove())
    busy = false
  }
}
