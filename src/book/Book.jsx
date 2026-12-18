// The folder: the cover on the desk, six sheets inside that turn in 3D, the pixel guide whose
// dialog drives them, and every input that opens, turns or closes it (dialog, keys, wheel, swipe, history).
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { chapters, projects, guide, model3d } from '../content.js'
import { PAGES, ROOM, go, jump, turnOrder, fromHash, hashFor, createWheelGate, atEdge, swipeDir, roomSteps } from './book.js'
import Pages from './Pages.jsx'
import Cover from './Cover.jsx'
import { createRing } from './ring.js'
import { playOpening, playClosing, restTransform } from './opening.js'
import Guide from '../guide/Guide.jsx'
import { CaseDialog } from '../work.jsx'

const STEPS = roomSteps(model3d)
const TURN = 1250
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const title = (page) => chapters.find((c) => c.id === PAGES[page]).title
// Keys belong to form fields and sliders when one has focus; Enter and Space also belong to buttons.
const ownsKey = (t, key) => t.closest?.('input, textarea, select, [contenteditable]') ||
  ((key === 'Enter' || key === ' ') && t.closest?.('button, a, summary'))

// phase: closed (the cover) → opening → open → closing → closed.
// Every visit starts at the cover, so the portal always plays; a page link (#web) opens onto that page.
// Only a project link (#work/<id>) skips straight in, with its case study open.
export default function Book({ onTurn }) {
  const [start] = useState(() => fromHash(location.hash))
  const [phase, setPhase] = useState(start.work ? 'open' : 'closed')
  const [pos, setPos] = useState({ page: Math.max(0, start.page), step: 0 })
  const [open, setOpen] = useState(() => projects.find((p) => p.id === start.work) ?? null)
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

  const els = () => ({
    stage: stageRef.current, book: bookRef.current, cover: coverRef.current, photo: photoRef.current,
    ring: ring.current, inside: document.querySelector('.inside'), guide: guideApi.current,
  })

  async function openFile() {
    if (busy.current || phase !== 'closed') return
    busy.current = true
    setPhase('opening')
    setTalking(false)
    setDelays({})
    const to = Math.max(0, fromHash(location.hash).page)
    setPos({ page: to, step: 0 })
    if (location.hash === hashFor(to)) history.replaceState(null, '', hashFor(to))
    else history.pushState(null, '', hashFor(to))
    onTurn?.(to)
    import('../room/Room.jsx') // warm the 3D room while the opening plays
    fetch(model3d.file).catch(() => {})
    opening.current = playOpening(els(), { reduce: reduce() })
    await opening.current
    opening.current = null
    busy.current = false
    setPhase('open')
    setTalking(true)
    guideApi.current?.player.wave()
  }

  async function closeFile() {
    if (busy.current || phase !== 'open') return
    busy.current = true
    setPhase('closing')
    setTalking(false)
    setOpen(null)
    await playClosing(els(), { reduce: reduce() })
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
    book.style.transform = restTransform(book)
    if (start.work) { stage.style.visibility = 'hidden'; g.player.idle() }
    else { inside.style.visibility = 'hidden'; g.el.style.display = 'none' }
    return () => ring.current.stop()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Resizing keeps the closed folder centred. The open guide's corner is plain CSS.
  useEffect(() => {
    const onResize = () => { if (phase === 'closed') bookRef.current.style.transform = restTransform(bookRef.current) }
    addEventListener('resize', onResize)
    return () => removeEventListener('resize', onResize)
  })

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
    const order = turnOrder(from, next.page)
    const gap = order.at(-1).delay
    const r = reduce()
    busy.current = true
    setDelays(Object.fromEntries(order.map((o) => [o.index, r ? 0 : o.delay])))
    setTalking(false)
    setPos(next)
    if (push) history.pushState(null, '', hashFor(next.page))
    onTurn?.(next.page)
    const g = guideApi.current
    g?.el.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-46px)', offset: 0.4 }, { transform: 'translateY(0)' }],
      { duration: r ? 1 : 700 + gap, easing: 'cubic-bezier(.3,.7,.4,1)' })
    // He jumps with the page; skipping several pages, he runs.
    g?.player.face(false)
    if (order.length > 1) g?.player.run(2 + order.length)
    else g?.player.jump((700 + gap) / 5)
    setTimeout(() => { g?.player.point(); setTalking(true) }, r ? 0 : 950 + gap)
    setTimeout(() => {
      busy.current = false
      document.getElementById(`title-${PAGES[next.page]}`)?.focus({ preventScroll: true })
    }, r ? 300 : TURN + gap)
  }
  const step = (d) => move(go(pos, d, STEPS.length))

  // Keys, wheel and swipe. Re-bound on each render so they see the current page.
  useEffect(() => {
    const modal = () => document.querySelector('dialog[open]')
    const poke = () => guideApi.current?.player.poke()
    const onKey = (e) => {
      poke()
      if (phase === 'opening' && e.key === 'Escape') return opening.current?.skip()
      if (modal() || ownsKey(e.target, e.key)) return
      if (phase === 'closed') {
        if (e.key === 'ArrowRight' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openFile() }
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
      setOpen(projects.find((p) => p.id === h.work) ?? null)
    }
    const onPointer = () => { poke(); if (phase === 'opening') opening.current?.skip() }
    const onDance = () => { if (phase === 'open') guideApi.current?.player.dance() }
    addEventListener('guide:dance', onDance)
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
      removeEventListener('keydown', onKey)
      removeEventListener('wheel', onWheel)
      removeEventListener('touchstart', onTouchStart)
      removeEventListener('touchend', onTouchEnd)
      removeEventListener('popstate', onHistory)
      removeEventListener('hashchange', onHistory)
    }
  })

  // A case study owns the hash while it's open; closing it gives the hash back to the page.
  useEffect(() => {
    if (open) history.replaceState(null, '', `#work/${open.id}`)
    else if (location.hash.startsWith('#work/')) history.replaceState(null, '', hashFor(pos.page))
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps

  const { page } = pos
  const inRoom = page === ROOM
  const text = !talking || phase !== 'open' ? null : inRoom ? STEPS[pos.step].text : guide[PAGES[page]]
  const choices = [
    ...(page > 0 || pos.step > 0 ? ['back'] : []),
    ...(page < PAGES.length - 1 ? ['next'] : []),
    'close', // always shown, so there's a visible way back to the cover
  ]

  return (
    <>
      <Cover stageRef={stageRef} bookRef={bookRef} coverRef={coverRef} photoRef={photoRef} ringRef={ringRef} onOpen={openFile} hint={phase === 'closed'} />
      <Pages page={page} delays={delays} onOpen={setOpen} room={{ step: pos.step, active: inRoom && phase === 'open', onStep: (n) => move({ page: ROOM, step: n }) }} sheetRefs={sheets}
        className={inRoom ? 'dark' : ''} />
      <p className={`crumb${phase === 'closed' ? '' : ` crumb-${PAGES[page]}`}`}>
        C:\ Louie Apolinario \ {phase === 'closed' ? '' : <>{title(page)} <span>page {page + 1} of {PAGES.length}</span></>}
      </p>
      <Guide text={text} tag={inRoom ? `Louie, step ${pos.step + 1} of ${STEPS.length}` : 'Louie'}
        choices={choices} onChoice={(c) => step(c === 'back' ? -1 : c === 'next' ? 1 : 0)} apiRef={guideApi} />
      {open && <CaseDialog project={open} onChange={setOpen} onClose={() => setOpen(null)} />}
    </>
  )
}
