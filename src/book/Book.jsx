// The folder: the cover on the desk, five sheets inside that turn in 3D, the pixel guide whose
// dialog drives them, and every input that opens, turns or closes it (dialog, keys, wheel, swipe, history).
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { chapters, guide, models3d, projects } from '../content.js'
import { PAGES, ROOM, go, jump, arrival, turnOrder, fromHash, hashFor, createWheelGate, atEdge, swipeDir, roomSteps, besideArt, runTo } from './book.js'
import Pages from './Pages.jsx'
import WorldMap from './Map.jsx'
import { ModeSwitch } from '../flat/Flat.jsx'
import Hud from './Hud.jsx'
import { snapshot as progress } from './hud.js'
import { sfx } from '../sound.js'
import Cover from './Cover.jsx'
import Ending from './Ending.jsx'
import { leave } from '../portal.js'
import { createRing } from './ring.js'
import { playOpening, playClosing, restTransform } from './opening.js'
import { M } from '../guide/player.js'
import { drawCamera } from '../guide/camera.js'
import Guide from '../guide/Guide.jsx'
import { TRANSITIONS, iris } from './transitions.js'

const TURN = 1250
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const title = (page) => chapters.find((c) => c.id === PAGES[page]).title
// Keys belong to form fields and sliders when one has focus; Enter and Space also belong to buttons.
const ownsKey = (t, key) => t.closest?.('input, textarea, select, [contenteditable]') ||
  ((key === 'Enter' || key === ' ') && t.closest?.('button, a, summary'))

// phase: closed (the cover) → opening → open → closing → closed.
// Every visit starts at the cover, so the portal always plays; a page link (#web) opens onto that page.
// Only a project link (#work/<id>) skips straight in, onto that project's page.
export default function Book() {
  const [start] = useState(() => fromHash(location.hash))
  const [phase, setPhase] = useState(start.work ? 'open' : 'closed')
  const [ending, setEnding] = useState(false)
  const [pos, setPos] = useState({ page: Math.max(0, start.page), step: 0 })
  const [talking, setTalking] = useState(true)
  const [delays, setDelays] = useState({})
  const [gate] = useState(createWheelGate)
  const busy = useRef(false)
  const sheets = useRef([])
  const guideApi = useRef(null)
  const touch = useRef(null)
  const stageRef = useRef(null)
  const bookRef = useRef(null)
  const coverRef = useRef(null)
  const photoRef = useRef(null)
  const ringRef = useRef(null)
  const ring = useRef(null)
  const opening = useRef(null)
  // On the graphic page the guide waits at the side and walks over to whatever artwork is
  // selected (Studio sends 'guide:present'). spot = what he says there; at = where he stands
  // (translate offsets from his corner), walking = the walk in progress.
  const [spot, setSpot] = useState(null)
  const [model, setModel] = useState(0) // which 3D project the room shows (models3d)
  const STEPS = roomSteps(models3d[model])
  const at = useRef({ x: 0, y: 0 })
  const walking = useRef(null)
  const picking = useRef(false) // 'Move somewhere': the next click is where he runs
  const floorRef = useRef(null)
  const floor = useRef(null)
  const camRef = useRef(null) // the pixel camera he raises on the photo page
  const camming = useRef(false)
  const flashRef = useRef(null) // the camera flash that hides the swap to the photo page
  const wipeRef = useRef(null) // the overlay the other pages' transitions draw on (transitions.js)

  const els = () => ({
    stage: stageRef.current, book: bookRef.current, cover: coverRef.current, photo: photoRef.current,
    ring: ring.current, inside: document.querySelector('.inside'), guide: guideApi.current,
  })

  // Walk him to `to` ({ x, y, flip }), then face left or right. Uses the CSS translate property,
  // so it adds to the transforms the opening and the page hops animate. False if cut short.
  async function walkGuide(to, faceLeft = false, run = false) {
    const g = guideApi.current
    if (!g) return false
    const [fx = 0, fy = 0] = getComputedStyle(g.el).translate.split(' ').map((v) => parseFloat(v) || 0)
    walking.current?.cancel()
    at.current = to
    g.el.toggleAttribute('data-flip', !!to.flip)
    // High up the screen his box would leave the top edge, so it hangs down from him instead.
    g.el.toggleAttribute('data-high', innerHeight - 34 + to.y - g.el.offsetHeight < innerHeight * 0.4)
    g.el.style.translate = `${to.x}px ${to.y}px`
    const d = Math.hypot(to.x - fx, to.y - fy)
    if (d < 2 || reduce()) { g.player.face(faceLeft); return true }
    const ms = run ? Math.min(1100, Math.max(300, d * 1.1)) : Math.min(1800, Math.max(400, d * 2.4))
    const a = g.el.animate([{ translate: `${fx}px ${fy}px` }, { translate: `${to.x}px ${to.y}px` }], { duration: ms, easing: 'cubic-bezier(.4,0,.6,1)' })
    walking.current = a
    g.player.face(to.x < fx)
    if (run) g.player.run(Math.ceil(ms / 400))
    else g.player.walk(Math.ceil(ms / 630))
    try { await a.finished } catch { return false }
    g.player.face(faceLeft)
    return true
  }
  const narrow = () => matchMedia('(max-width: 720px)').matches
  // Back/Forward during a page change is ignored (busy); once it ends, follow the address bar.
  const resync = (page) => { if (fromHash(location.hash).page !== page) dispatchEvent(new Event('hashchange')) }
  // His waiting spot on the graphic and web pages: the right edge, facing the canvas, box on his left.
  const sideSpot = () => ({ x: innerWidth - guideApi.current.el.offsetWidth * 0.8, y: 0, flip: true })
  const toSide = async () => {
    if (narrow()) return true
    const ok = await walkGuide(sideSpot(), true)
    if (ok) guideApi.current?.player.idle()
    return ok
  }
  const home = () => walkGuide({ x: 0, y: 0, flip: false })
  // He walks beside what he's talking about (a DOMRect), facing it. False if a turn took over.
  const goBeside = (r) => {
    if (narrow()) return true
    const g = guideApi.current
    const to = besideArt(r, { w: g.el.offsetWidth, h: g.el.offsetHeight }, innerWidth, innerHeight, Math.min(360, innerWidth * 0.4))
    return walkGuide(to, to.x > r.left)
  }
  // Where he waits once a page is open: the right edge on the graphic page (by the posters) and the
  // web page (his box would cover the project list in the corner); elsewhere his corner.
  const settle = (page) => (PAGES[page] === 'graphic' || PAGES[page] === 'web' ? toSide() : true)

  // The photo page: he takes out a camera, raises it, a flash, and the camera flies onto the
  // page and becomes the big one there, whose screen then powers on (sheet data-cam off → on).
  const IMAGE = PAGES.indexOf('image')
  const camOff = () => { if (!reduce()) sheets.current[IMAGE]?.setAttribute('data-cam', 'off') }
  const endCam = () => {
    camming.current = false
    camRef.current?.getAnimations().forEach((a) => a.cancel())
    if (camRef.current) camRef.current.style.display = ''
    const s = sheets.current[IMAGE]
    if (s?.dataset.cam === 'off') s.dataset.cam = 'on'
    flashRef.current?.getAnimations().forEach((a) => a.cancel())
    if (flashRef.current) flashRef.current.style.display = ''
  }
  // swap: when given, this is the page change itself. The flash whites out the old page, swap()
  // shows the photo page under it, and the camera grows into the big one as the flash fades.
  async function camIntro(swap) {
    const s = sheets.current[IMAGE], big = s?.querySelector('.camera'), g = guideApi.current, c = camRef.current
    if (!s || s.dataset.cam !== 'off' || !big || !g || reduce()) { swap?.(); return endCam() }
    if (walking.current?.playState === 'running') await walking.current.finished.catch(() => {})
    camming.current = true
    const r = g.el.getBoundingClientRect(), w = r.width * 0.42
    Object.assign(c.style, { display: 'block', width: `${w}px`, left: `${r.left + r.width * 0.5}px`, top: `${r.top + r.height * 0.5}px` })
    g.player.face(false)
    g.player.point()
    const step = (a) => a.finished.then(() => camming.current, () => false)
    // Out of his pocket, then up to his eye, then the flash.
    if (!(await step(c.animate([{ scale: 0, rotate: '-25deg' }, { scale: 1, rotate: '0deg' }], { duration: 280, easing: 'steps(5)' })))) return
    const up = `${-r.width * 0.12}px ${-r.height * 0.26}px`
    if (!(await step(c.animate([{ translate: '0 0' }, { translate: up }], { duration: 380, easing: 'cubic-bezier(.3,.7,.4,1)', fill: 'forwards' })))) return
    sfx.shutter()
    const pop = c.animate([{ filter: 'brightness(3) drop-shadow(0 0 14px #fff)' }, { filter: 'none' }], { duration: 260 })
    if (swap) {
      const fl = flashRef.current
      fl.style.display = 'block'
      if (!(await step(fl.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 170, easing: 'ease-in', fill: 'forwards' })))) return
      swap()
      await new Promise((r) => setTimeout(r, 90)) // the photo page paints under the flash
      fl.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 450, easing: 'ease-out', fill: 'forwards' })
    } else {
      s.animate([{ filter: 'brightness(1.9)' }, { filter: 'none' }], { duration: 260, easing: 'ease-out' })
      if (!(await step(pop))) return
    }
    // Onto the page: it grows into the big camera and hands over to it.
    const from = c.getBoundingClientRect(), to = big.getBoundingClientRect()
    if (to.top < innerHeight && to.bottom > 0) {
      const dx = to.left + to.width / 2 - (from.left + from.width / 2), dy = to.top + to.height / 2 - (from.top + from.height / 2)
      const fly = c.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${dx}px, ${dy}px) scale(${to.width / from.width})`, opacity: 1, offset: 0.8 },
        { transform: `translate(${dx}px, ${dy}px) scale(${to.width / from.width})`, opacity: 0 }], { duration: 760, easing: 'cubic-bezier(.6,0,.25,1)', fill: 'forwards' })
      setTimeout(() => { if (camming.current) s.dataset.cam = 'on' }, 560)
      if (!(await step(fly))) return
    }
    endCam()
  }

  async function openFile() {
    // Not while the version switch plays (src/portal.js): it's closing the file to leave.
    if (busy.current || phase !== 'closed' || document.documentElement.dataset.portal) return
    busy.current = true
    setPhase('opening')
    setTalking(false)
    setDelays({})
    const to = Math.max(0, fromHash(location.hash).page)
    setPos({ page: to, step: 0 })
    if (location.hash === hashFor(to)) history.replaceState(null, '', hashFor(to))
    else history.pushState(null, '', hashFor(to))
    if (to === IMAGE) camOff()
    opening.current = playOpening(els(), { reduce: reduce() })
    await opening.current
    opening.current = null
    busy.current = false
    setPhase('open')
    if (!(await settle(to))) return // a turn took over
    if (to === IMAGE) await camIntro()
    setTalking(true)
    guideApi.current?.player.wave()
  }

  async function closeFile(quick = false) {
    if (busy.current || phase !== 'open') return
    busy.current = true
    setPhase('closing')
    endCam()
    setTalking(false)
    setSpot(null)
    if (quick) { // the version switch: he appears in his corner as the page fades instead of walking there
      const g = guideApi.current
      walking.current?.cancel()
      at.current = { x: 0, y: 0 }
      g.el.removeAttribute('data-flip')
      g.el.style.translate = '0px 0px'
      g.player.face(false)
      g.el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 250 })
    } else await home()
    await playClosing(els(), { reduce: reduce(), quick })
    history.pushState(null, '', location.pathname + location.search)
    setDelays({})
    setPos({ page: 0, step: 0 })
    setPhase('closed')
    busy.current = false
    coverRef.current.querySelector('.open-btn')?.focus({ preventScroll: true })
  }

  // Set up what React doesn't own: which world is visible, the closed folder's camera, the portal.
  useLayoutEffect(() => {
    const { stage, book, inside, guide: g } = els()
    ring.current = { el: ringRef.current, ...createRing(ringRef.current) }
    floor.current = createRing(floorRef.current)
    drawCamera(camRef.current)
    book.style.transform = restTransform(book)
    if (start.work) { stage.style.visibility = 'hidden'; g.player.idle() }
    else { inside.style.visibility = 'hidden'; g.el.style.display = 'none' }
    return () => { ring.current.stop(); floor.current.stop() }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Resizing keeps the closed folder centred. The open guide's corner is plain CSS.
  useEffect(() => {
    const onResize = () => {
      if (phase === 'closed') bookRef.current.style.transform = restTransform(bookRef.current)
      // A presented artwork has moved: he goes back to waiting (or home, on a phone).
      else if (phase === 'open' && (at.current.x || at.current.y)) { setSpot(null); if (narrow()) home(); else settle(pos.page) }
    }
    addEventListener('resize', onResize)
    return () => removeEventListener('resize', onResize)
  })

  // Into the 3D room: he drops through a portal in the floor while the screen closes in on it.
  // Under the dark the pages swap (swap()), then it opens again from the same ring and he
  // comes up out of it, standing in the room. Resolves once he's standing.
  async function portalTurn(swap) {
    const g = guideApi.current, p = floorRef.current, dark = iris(wipeRef.current)
    if (!g) { swap(); return dark.end() }
    sfx.portal()
    const rect = g.el.getBoundingClientRect(), h = rect.height
    const cx = rect.left + rect.width / 2, cy = rect.bottom - h * 0.03
    Object.assign(p.style, { left: `${cx}px`, top: `${cy}px`, width: `${h * 0.8}px`, display: 'block' })
    floor.current.start()
    const ring = (dir) => p.animate([
      { transform: 'translate(-50%,-50%) scaleY(.3) scale(0)' },
      { transform: 'translate(-50%,-50%) scaleY(.3) scale(1.15)', offset: 0.7 },
      { transform: 'translate(-50%,-50%) scaleY(.3) scale(1)' },
    ], { duration: 300, easing: 'steps(6)', direction: dir, fill: 'forwards' }).finished
    // Sinking: he moves down while a clip keeps the floor line still, so he vanishes into the ring.
    const sunk = { transform: `translateY(${h}px)`, clipPath: 'inset(0 0 100% 0)' }
    const anims = []
    try {
      g.player.face(false)
      await ring('normal')
      g.player.play([...M.jump.slice(0, 3), ...M.portal], 75)
      const down = g.el.animate([{ transform: 'translateY(0)', clipPath: 'inset(0 0 0 0)' },
        { transform: 'translateY(-24px)', clipPath: 'inset(0 0 0 0)', offset: 0.3 }, sunk],
      { duration: 620, easing: 'cubic-bezier(.5,0,.8,.4)', fill: 'forwards' })
      anims.push(down)
      // The dark closes on the ring a beat after he starts to fall, so he's the last thing you see.
      await Promise.all([down.finished, wait(120).then(() => dark.close(cx, cy, 760))])
      swap()
      await wait(220) // the room paints under the dark; the ring keeps glowing
      const opened = dark.open(cx, cy, 820)
      await wait(140)
      g.player.play([M.jump[2], ...M.jump.slice(3)], 110)
      const up = g.el.animate([sunk, { transform: 'translateY(-18px)', clipPath: 'inset(0 0 0 0)', offset: 0.7 },
        { transform: 'translateY(0)', clipPath: 'inset(0 0 0 0)' }], { duration: 520, easing: 'cubic-bezier(.2,.7,.3,1)' })
      anims.push(up)
      down.cancel()
      await Promise.all([up.finished, opened])
      await ring('reverse')
    } finally {
      anims.forEach((x) => x.cancel())
      floor.current.stop()
      p.style.display = ''
      dark.end()
    }
  }

  // Turn to `next` ({page, step}). A step change inside the 3D room doesn't turn a sheet.
  function move(next, push = true) {
    if (busy.current) return
    if (next.close) return closeFile()
    const from = pos.page
    if (next.page === from) {
      if (next.step === pos.step) return guideApi.current?.player.shock() // nowhere to go
      guideApi.current?.player.think() // the next step of the 3D tour
      return setPos(next)
    }
    // Each page has its own way in (book.js arrival); only the last page still turns like a folder.
    const r = reduce()
    const kind = arrival(next.page, r)
    if (kind !== 'flip') return void coverTurn(next, push, kind)
    const order = turnOrder(from, next.page)
    const gap = order.at(-1).delay
    busy.current = true
    setDelays(Object.fromEntries(order.map((o) => [o.index, r ? 0 : o.delay])))
    setTalking(false)
    setSpot(null)
    endCam()
    if (at.current.x || at.current.y) home()
    setPos(next)
    if (push) history.pushState(null, '', hashFor(next.page))
    // Camera dolly: the whole stack pulls back into space while the page arcs over, then pushes
    // into the new page. Uses the translate property, so it composes with the sheets' CSS transform.
    if (!r) {
      const out = { translate: '0 0 -30vw', easing: 'linear' }
      for (const s of sheets.current) s?.animate([{ translate: '0 0 0', easing: 'cubic-bezier(.4,0,.2,1)' }, { ...out, offset: 0.32 },
        { ...out, offset: 0.62, easing: 'cubic-bezier(.5,0,.2,1)' }, { translate: '0 0 0' }], { duration: TURN + gap })
    }
    const g = guideApi.current
    const arrive = async () => {
      if (!(await settle(next.page))) return
      g?.player.point()
      setTalking(true)
    }
    const done = () => {
      busy.current = false
      resync(next.page)
      document.getElementById(`title-${PAGES[next.page]}`)?.focus({ preventScroll: true })
    }
    g?.el.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-46px)', offset: 0.4 }, { transform: 'translateY(0)' }],
      { duration: r ? 1 : 700 + gap, easing: 'cubic-bezier(.3,.7,.4,1)' })
    // He jumps with the page; skipping several pages, he runs.
    g?.player.face(false)
    if (order.length > 1) g?.player.run(2 + order.length)
    else g?.player.jump((700 + gap) / 5)
    setTimeout(arrive, r ? 0 : 950 + gap)
    setTimeout(done, r ? 300 : TURN + gap)
  }
  // A page change that covers the screen, swaps the sheets underneath (no turn), and uncovers
  // the new page. kind: 'flash' (photo), 'portal' (3D room), or one of TRANSITIONS.
  async function coverTurn(next, push, kind) {
    busy.current = true
    setTalking(false)
    setSpot(null)
    endCam()
    if (kind === 'flash') camOff()
    if (at.current.x || at.current.y) await walkGuide({ x: 0, y: 0, flip: false }, false, true)
    const inside = els().inside, from = sheets.current[pos.page], g = guideApi.current
    let swapped = false
    const swap = () => {
      if (swapped) return
      swapped = true
      inside.dataset.instant = '' // the sheets jump; the transition covers it (a data attribute: React owns the class)
      setDelays({})
      setPos(next)
      if (push) history.pushState(null, '', hashFor(next.page))
      setTimeout(() => delete inside.dataset.instant, 250)
    }
    try {
      if (kind === 'flash') await camIntro(swap)
      else if (kind === 'portal') await portalTurn(swap)
      else {
        // He reacts: points the brush strokes on, thinks while the code runs, waves the menu open.
        if (kind === 'brush') g?.player.point()
        else if (kind === 'code') { g?.player.think(); sfx.typing() }
        else if (kind === 'menu') g?.player.wave()
        else g?.player.hop()
        await TRANSITIONS[kind]({ layer: wipeRef.current, from, to: () => sheets.current[next.page], swap, origin: g?.el.getBoundingClientRect() })
      }
    } catch { /* cut short: land on the page anyway */ }
    swap()
    busy.current = false
    resync(next.page)
    document.getElementById(`title-${PAGES[next.page]}`)?.focus({ preventScroll: true })
    if (!(await settle(next.page))) return
    if (kind !== 'flash') g?.player.point()
    setTalking(true)
  }
  // Next on the last page rolls the ending.
  const step = (d) => (d > 0 && pos.page === PAGES.length - 1 ? setEnding(true) : move(go(pos, d, STEPS.length)))
  const afterEnding = (to) => {
    setEnding(false)
    if (to === 'contact') document.querySelector('.contact-form input')?.focus()
    else if (to === 'again') step(0)
    else if (to === 'classic') leave('classic')
  }
  // Another 3D project: its tour starts over, and he goes back to his corner.
  const pickModel = (i) => {
    if (busy.current || i === model) return
    setModel(i)
    setSpot(null)
    setPos({ page: ROOM, step: 0 })
    if (at.current.x || at.current.y) home()
  }

  // Keys, wheel and swipe. Re-bound on each render so they see the current page.
  useEffect(() => {
    const modal = () => document.querySelector('dialog[open]')
    const poke = () => guideApi.current?.player.poke()
    const onKey = (e) => {
      poke()
      if (phase === 'opening' && e.key === 'Escape') return opening.current?.skip()
      if (picking.current && e.key === 'Escape') return stopPick()
      if (modal() || ownsKey(e.target, e.key)) return
      if (phase === 'closed') {
        if (e.key === 'ArrowRight' || e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          // The menu's first item is Continue when there's a save, so the keys continue too.
          const { last } = progress()
          if (last > 0 && !location.hash) history.replaceState(null, '', hashFor(last))
          openFile()
        }
        return
      }
      if (phase !== 'open') return
      if (e.key === 'ArrowRight' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); step(1) }
      else if (e.key === 'ArrowLeft') step(-1)
      else if (e.key === 'Escape') step(0)
    }
    const onWheel = (e) => {
      poke()
      if (modal() || e.target.closest?.('.parts')) return
      const d = gate(performance.now(), e.deltaY, e.deltaX)
      if (phase === 'closed') { if (d > 0) openFile(); return }
      if (d && phase === 'open' && !busy.current && atEdge(sheets.current[pos.page], d)) step(d)
    }
    const onTouchStart = (e) => {
      poke()
      const t = e.touches[0]
      touch.current = e.target.closest?.('.room canvas, .parts') ? null : { x: t.clientX, y: t.clientY }
    }
    const onTouchEnd = (e) => {
      const s = touch.current
      touch.current = null
      if (!s || modal() || phase !== 'open') return
      const t = e.changedTouches[0]
      const d = swipeDir(t.clientX - s.x, t.clientY - s.y)
      if (d) step(d)
    }
    const onHistory = () => {
      const h = fromHash(location.hash)
      if (h.page < 0) return closeFile()
      if (phase === 'closed') return openFile()
      move(jump(h.page), false)
    }
    const onPointer = () => { poke(); if (phase === 'opening') opening.current?.skip() }
    const onDance = () => { if (phase === 'open') guideApi.current?.player.dance() }
    // Studio selected an artwork (detail: { id, label, rect }) or cleared the selection (null);
    // or the web page picked a project (detail: { id }): he walks to the panel that describes it.
    const onPresent = async (e) => {
      const here = PAGES[pos.page]
      if (phase !== 'open' || (here !== 'graphic' && here !== 'web') || busy.current) return
      const d = e.detail
      const g = guideApi.current
      if (!d) {
        setSpot({ tag: 'Louie', text: guide.graphicPick })
        return toSide()
      }
      // Web page: the panel already shows the project, and a dialog would cover the list. He just points.
      if (here === 'web') { dispatchEvent(new Event('guide:tuck')); return g.player.point() }
      const p = projects.find((x) => x.id === d.id)
      setSpot({ info: true, tag: `Louie, about ${d.label}`, text: `${p.title}, ${p.year}. ${p.details ?? p.summary}${p.role ? ` My role: ${p.role}.` : ''}` })
      // On the graphic page he walks to the artwork.
      const rect = here === 'graphic' && d.rect
      if (narrow() || !rect) return g.player.point()
      setTalking(false)
      if (!(await goBeside(rect))) return
      setTalking(true)
      g.player.point()
    }
    addEventListener('guide:present', onPresent)
    // The 3D tour settled on a part (detail: its box on screen) or on the whole assembly (null).
    const onPart = async (e) => {
      if (phase !== 'open' || pos.page !== ROOM || busy.current) return
      const g = guideApi.current
      if (!e.detail) { if (at.current.x || at.current.y) home(); return }
      if (await goBeside(e.detail)) g.player.point()
    }
    addEventListener('room:part', onPart)
    // 'Move somewhere' in his right-click menu: the next click in the open file is where he runs.
    // That click does nothing else (no button, no drawing). Escape or a click on him cancels.
    const stopPick = () => { picking.current = false; document.documentElement.classList.remove('picking'); setSpot(null) }
    const onPick = () => {
      if (phase !== 'open' || busy.current) return
      picking.current = true
      document.documentElement.classList.add('picking')
      setTalking(true)
      setSpot({ tag: 'Louie', text: guide.movePick })
    }
    const onPickDown = (e) => { if (picking.current) e.stopPropagation() }
    const onPickClick = async (e) => {
      if (!picking.current) return
      e.preventDefault()
      e.stopPropagation()
      stopPick()
      const g = guideApi.current
      if (e.target.closest?.('.guide') || busy.current) return
      const to = runTo(e.clientX, e.clientY, { w: g.el.offsetWidth, h: g.el.offsetHeight }, innerWidth, innerHeight, Math.min(360, innerWidth * 0.4))
      if (await walkGuide(to, to.x + g.el.offsetWidth / 2 > e.clientX, true)) g.player.hop() // lands with a jump
    }
    addEventListener('guide:pick', onPick)
    addEventListener('pointerdown', onPickDown, true)
    addEventListener('click', onPickClick, true)
    addEventListener('guide:dance', onDance)
    // The Classic switch closes the file first, then morphs back from the cover (src/portal.js).
    const onCloseFile = (e) => closeFile(!!e.detail?.quick)
    addEventListener('book:close', onCloseFile)
    addEventListener('pointerdown', onPointer)
    addEventListener('keydown', onKey)
    // Not passive: a passive listener runs after Chrome has already scrolled, so the notch that
    // reaches the edge would also turn the page. Nothing here calls preventDefault.
    addEventListener('wheel', onWheel, { passive: false })
    addEventListener('touchstart', onTouchStart, { passive: true })
    addEventListener('touchend', onTouchEnd, { passive: true })
    addEventListener('popstate', onHistory)
    addEventListener('hashchange', onHistory)
    return () => {
      removeEventListener('pointerdown', onPointer)
      removeEventListener('guide:dance', onDance)
      removeEventListener('book:close', onCloseFile)
      removeEventListener('guide:present', onPresent)
      removeEventListener('room:part', onPart)
      removeEventListener('guide:pick', onPick)
      removeEventListener('pointerdown', onPickDown, true)
      removeEventListener('click', onPickClick, true)
      removeEventListener('keydown', onKey)
      removeEventListener('wheel', onWheel)
      removeEventListener('touchstart', onTouchStart)
      removeEventListener('touchend', onTouchEnd)
      removeEventListener('popstate', onHistory)
      removeEventListener('hashchange', onHistory)
    }
  })
  // After the opening (Back pressed while it played): declared after the listeners so they're bound.
  useEffect(() => { if (phase === 'open' && !busy.current) resync(pos.page) }, [phase]) // eslint-disable-line react-hooks/exhaustive-deps

  const { page } = pos
  const inRoom = page === ROOM
  const said = spot // a presented artwork or the 'Move somewhere' prompt
  const text = !talking || phase !== 'open' ? null : said?.text ?? (inRoom ? STEPS[pos.step].text : guide[PAGES[page]])
  const choices = [
    ...(page > 0 || pos.step > 0 ? ['back'] : []),
    page < PAGES.length - 1 ? 'next' : 'end',
    'close', // always shown, so there's a visible way back to the cover
  ]

  return (
    <>
      <Cover stageRef={stageRef} bookRef={bookRef} coverRef={coverRef} photoRef={photoRef} ringRef={ringRef} onOpen={openFile} hint={phase === 'closed'} />
      <Pages page={page} delays={delays} room={{ model, onModel: pickModel, step: pos.step, active: inRoom && phase === 'open', onStep: (n) => move({ page: ROOM, step: n }) }} sheetRefs={sheets}
        className={inRoom ? 'dark' : ''} />
      <Hud phase={phase} page={page} title={title(page)} className={`crumb${phase === 'closed' ? '' : ` crumb-${PAGES[page]}`}`} />
      <WorldMap page={page} open={phase === 'open'} />
      {phase !== 'closed' && <div className={`mode-folder${phase === 'open' ? ' beside-map' : ''}`}><ModeSwitch mode="folder" /></div>}
      <Ending open={ending} onDone={afterEnding} />
      <div className="cam-flash" ref={flashRef} aria-hidden="true" />
      <div className="wipe" ref={wipeRef} aria-hidden="true" />
      <canvas className="held-cam" ref={camRef} aria-hidden="true" />
      <canvas className="floor-portal" ref={floorRef} width="36" height="36" aria-hidden="true" />
      <Guide text={text} tag={said?.tag ?? (inRoom ? `Louie, step ${pos.step + 1} of ${STEPS.length}` : 'Louie')}
        choices={choices} onChoice={(c) => step(c === 'back' ? -1 : c === 'close' ? 0 : 1)} apiRef={guideApi} instant={!!said?.info} stay={!!said?.info} />
    </>
  )
}
