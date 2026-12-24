// Opening and closing the folder, ported from the approved mockup (folder-prototype/index.html).
// els = { stage, book, cover, photo, ring, inside, guide } where ring = { el, start, stop }
// and guide = { el, canvas, player } (Guide's apiRef).
import { profile } from '../content.js'
import { SPRITE } from '../guide/sprite.js'
import { draw, M } from '../guide/player.js'
import { pixelate } from '../guide/pixelate.js'

const P = 1600 // the stage's perspective
const ASPECT = SPRITE.w / SPRITE.h
const cutout = typeof Image === 'undefined' ? null : Object.assign(new Image(), { src: profile.photo.cutout })

const place = (el, r) => Object.assign(el.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px`, bottom: 'auto' })
const unplace = (el) => Object.assign(el.style, { left: '', top: '', width: '', height: '', bottom: '' })

// Where the guide stands once the file is open (matches .guide in index.css).
export function corner() {
  const h = Math.min(144, innerHeight * 0.24)
  return { left: 0, top: innerHeight - h - 34, width: h * ASPECT, height: h }
}

// The camera dollies until the first page covers the screen (with perspective, scale = P / (P - z)).
function camera(book) {
  const W = book.offsetWidth / 2, H = book.offsetHeight
  const s = Math.max(innerWidth / W, innerHeight / H) * 1.08
  const z = P * (1 - 1 / s), x = -W / 2
  return [
    { transform: `translateX(${x}px) rotateX(14deg) rotateY(-10deg) translateZ(0px)` },
    { transform: `translateX(${x}px) rotateX(26deg) rotateY(6deg) translateZ(${z * 0.35}px)`, offset: 0.45 },
    { transform: `translateX(${x}px) rotateX(0deg) rotateY(0deg) translateZ(${z}px)` },
  ]
}
export const restTransform = (book) => camera(book)[0].transform

// The guide standing inside the photo, feet on its bottom edge (he fills about 90% of his frame).
function inPhoto(photo) {
  const r = photo.getBoundingClientRect(), h = r.height * 1.05, w = h * ASPECT
  return { left: r.left + (r.width - w) / 2, top: r.top + r.height - h, width: w, height: h }
}

// Waits and animations that a skip (Esc or a click) can cut short.
function run(reduce) {
  let fast = reduce, release
  const skipped = new Promise((r) => { release = r })
  const anims = []
  return {
    get fast() { return fast },
    wait: (ms) => (fast ? Promise.resolve() : Promise.race([new Promise((r) => setTimeout(r, ms)), skipped])),
    anim(el, frames, opts) {
      const a = el.animate(frames, fast ? { ...opts, duration: 1, delay: 0 } : opts)
      anims.push(a)
      return a
    },
    skip() {
      fast = true
      release()
      anims.forEach((a) => a.finish())
    },
  }
}

// Returns a promise with a skip() method.
export function playOpening({ stage, book, cover, photo, ring, inside, guide }, { reduce }) {
  const r = run(reduce)
  const g = guide.el
  const done = (async () => {
    // 1. The photo turns to pixels and steps out of the print as the drawn sprite.
    place(g, photo.getBoundingClientRect())
    g.style.display = 'block'
    g.dataset.out = ''
    if (cutout?.complete && cutout.naturalWidth) {
      for (const cols of [120, 70, 44]) {
        if (r.fast) break
        pixelate(cutout, guide.canvas, cols)
        photo.style.opacity = 0
        await r.wait(100)
      }
    }
    photo.style.opacity = 0
    place(g, inPhoto(photo))
    draw(guide.canvas, 'idle1')
    await r.wait(250)

    // 2. The cover swings open; a small portal opens on the first sheet inside.
    r.anim(cover, [{ transform: 'rotateY(0)' }, { transform: 'rotateY(-180deg)' }],
      { duration: 800, easing: 'cubic-bezier(.6,0,.2,1)', fill: 'forwards' })
    if (!r.fast) {
      ring.el.style.display = 'block'
      ring.start()
      r.anim(ring.el, [
        { transform: 'translate(-50%,-50%) scale(0)' },
        { transform: 'translate(-50%,-50%) scale(1.15)', offset: 0.7 },
        { transform: 'translate(-50%,-50%) scale(1)' },
      ], { duration: 500, delay: 450, easing: 'steps(6)', fill: 'backwards' })
    }
    await r.wait(700)

    if (!r.fast) {
      // 3. He walks to the portal and jumps in.
      const rr = ring.el.getBoundingClientRect(), from = g.getBoundingClientRect()
      const to = { left: rr.left + rr.width / 2 - from.width / 2, top: rr.top + rr.height * 0.55 - from.height, width: from.width, height: from.height }
      place(g, to)
      guide.player.face(to.left < from.left)
      guide.player.walk(1)
      await r.anim(g, [{ left: `${from.left}px`, top: `${from.top}px` }, { left: `${to.left}px`, top: `${to.top}px` }],
        { duration: 450, easing: 'linear' }).finished
      // He jumps, turns into blue light and is pulled into the ring (the sheet's "entering a portal").
      guide.player.play([...M.jump.slice(0, 3), ...M.portal], 75)
      await r.anim(g, [
        { transform: 'translateY(0) scale(1)' },
        { transform: 'translateY(-28px) scale(1)', offset: 0.35 },
        { transform: 'translateY(-10px) scale(1)', offset: 0.7 },
        { transform: `translateY(${to.height * 0.45}px) scale(0)` },
      ], { duration: 520, easing: 'cubic-bezier(.5,0,.8,.4)', fill: 'forwards' }).finished
      g.style.display = 'none'

      // 4. The camera follows him in: a quick dive into the ring.
      const W = book.offsetWidth / 2, s = (Math.hypot(innerWidth, innerHeight) / rr.width) * 1.15
      await r.anim(book, [{ transform: restTransform(book) }, { transform: `translateX(${-W / 2}px) rotateX(0deg) rotateY(0deg) translateZ(${P * (1 - 1 / s)}px)` }],
        { duration: 600, easing: 'cubic-bezier(.6,0,.9,.6)', fill: 'forwards' }).finished
    }

    // 5. A new world: a flash, and the first page opens out of the centre.
    stage.style.visibility = 'hidden'
    ring.stop()
    ring.el.style.display = ''
    inside.style.visibility = ''
    await r.anim(inside, [
      { clipPath: 'circle(0% at 50% 50%)', filter: 'brightness(2.4)' },
      { clipPath: 'circle(75% at 50% 50%)', filter: 'brightness(1)' },
    ], { duration: 550, easing: 'cubic-bezier(.2,.8,.2,1)' }).finished

    // 6. He drops in from the top and lands in the corner. If you skipped, he tumbles in.
    const tumbled = r.fast && !reduce
    guide.player.stop()
    guide.player.face(false)
    g.getAnimations().forEach((a) => a.cancel())
    unplace(g)
    delete g.dataset.out
    g.style.display = 'block'
    draw(guide.canvas, 'jump3')
    const c = corner()
    await r.anim(g, [{ transform: `translateY(${-(c.top + c.height + 20)}px)` }, { transform: 'none' }],
      { duration: 500, easing: 'cubic-bezier(.5,0,.6,1.35)' }).finished
    if (tumbled) await guide.player.play([...M.fall, M.fall.at(-1), ...M.crouch.slice().reverse()], 110)
    else await guide.player.play(M.jump.slice(3), 110)
  })()
  done.skip = r.skip
  return done
}

export async function playClosing({ stage, book, cover, photo, inside, guide }, { reduce, quick = false }) {
  const d = (ms) => (reduce ? 1 : ms)
  const g = guide.el
  await inside.animate([{ opacity: 1 }, { opacity: 0 }], { duration: d(250) }).finished
  inside.style.visibility = 'hidden'
  stage.style.visibility = ''
  book.getAnimations().forEach((a) => a.cancel())
  await book.animate(camera(book).reverse(), { duration: d(quick ? 900 : 1200), easing: 'cubic-bezier(.55,0,.25,1)' }).finished
  cover.getAnimations().forEach((a) => a.cancel())
  cover.animate([{ transform: 'rotateY(-180deg)' }, { transform: 'rotateY(0)' }], { duration: d(800), easing: 'cubic-bezier(.6,0,.2,1)' })

  // He salutes, then walks back into the photo.
  if (!reduce && !quick) await guide.player.salute() // the version switch skips it: the visitor is leaving
  const from = g.getBoundingClientRect(), to = inPhoto(photo)
  g.dataset.out = ''
  place(g, to)
  guide.player.face(to.left < from.left)
  guide.player.walk(2)
  await g.animate([
    { left: `${from.left}px`, top: `${from.top}px`, width: `${from.width}px`, height: `${from.height}px` },
    { left: `${to.left}px`, top: `${to.top}px`, width: `${to.width}px`, height: `${to.height}px` },
  ], { duration: d(850), easing: 'cubic-bezier(.3,.7,.4,1)' }).finished
  photo.style.opacity = ''
  guide.player.stop()
  guide.player.face(false)
  g.style.display = 'none'
  unplace(g)
}
