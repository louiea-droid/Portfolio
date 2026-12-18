// The open folder: six sheets that turn in 3D, the pixel guide whose dialog drives them,
// and every input that turns a page (dialog choices, keys, wheel, swipe, history).
import { useEffect, useRef, useState } from 'react'
import { chapters, projects, guide, model3d } from '../content.js'
import { PAGES, ROOM, go, jump, turnOrder, fromHash, hashFor, createWheelGate, atEdge, swipeDir, roomSteps } from './book.js'
import Pages from './Pages.jsx'
import Guide from '../guide/Guide.jsx'
import { CaseDialog } from '../work.jsx'
import { ViewportVisual } from '../visuals.jsx'

const STEPS = roomSteps(model3d)
const TURN = 1250
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const title = (page) => chapters.find((c) => c.id === PAGES[page]).title
// Keys belong to form fields and sliders when one has focus; Enter and Space also belong to buttons.
const ownsKey = (t, key) => t.closest?.('input, textarea, select, [contenteditable]') ||
  ((key === 'Enter' || key === ' ') && t.closest?.('button, a, summary'))

export default function Book({ onTurn, onClose }) {
  const [start] = useState(() => fromHash(location.hash))
  const [pos, setPos] = useState({ page: Math.max(0, start.page), step: 0 })
  const [open, setOpen] = useState(() => projects.find((p) => p.id === start.work) ?? null)
  const [talking, setTalking] = useState(true)
  const [delays, setDelays] = useState({})
  const [gate] = useState(createWheelGate)
  const busy = useRef(false)
  const sheets = useRef([])
  const guideApi = useRef(null)
  const touch = useRef(null)

  // Turn to `next` ({page, step}). A step change inside the 3D room doesn't turn a sheet.
  function move(next, push = true) {
    if (busy.current) return
    if (next.close) return onClose?.()
    const from = pos.page
    if (next.page === from) return setPos(next)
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
    g?.player.walk(2 + order.length)
    setTimeout(() => { g?.player.wave(); setTalking(true) }, r ? 0 : 950 + gap)
    setTimeout(() => {
      busy.current = false
      document.getElementById(`title-${PAGES[next.page]}`)?.focus({ preventScroll: true })
    }, r ? 300 : TURN + gap)
  }
  const step = (d) => move(go(pos, d, STEPS.length))

  // Keys, wheel and swipe. Re-bound on each render so they see the current page.
  useEffect(() => {
    const modal = () => document.querySelector('dialog[open]')
    const onKey = (e) => {
      if (modal() || ownsKey(e.target, e.key)) return
      if (e.key === 'ArrowRight' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); step(1) }
      else if (e.key === 'ArrowLeft') step(-1)
      else if (e.key === 'Escape') step(0)
    }
    const onWheel = (e) => {
      if (modal() || e.target.closest?.('.room .parts')) return
      const d = gate(performance.now(), e.deltaY, e.deltaX)
      if (d && !busy.current && atEdge(sheets.current[pos.page], d)) step(d)
    }
    const onTouchStart = (e) => {
      const t = e.touches[0]
      touch.current = e.target.closest?.('.room canvas, .room .parts') ? null : { x: t.clientX, y: t.clientY }
    }
    const onTouchEnd = (e) => {
      const s = touch.current
      touch.current = null
      if (!s || modal()) return
      const t = e.changedTouches[0]
      const d = swipeDir(t.clientX - s.x, t.clientY - s.y)
      if (d) step(d)
    }
    const onHistory = () => {
      const h = fromHash(location.hash)
      if (h.page >= 0) move(jump(h.page), false)
      setOpen(projects.find((p) => p.id === h.work) ?? null)
    }
    addEventListener('keydown', onKey)
    // Not passive: a passive listener runs after Chrome has already scrolled, so the notch that
    // reaches the edge would also turn the page. Nothing here calls preventDefault.
    addEventListener('wheel', onWheel, { passive: false })
    addEventListener('touchstart', onTouchStart, { passive: true })
    addEventListener('touchend', onTouchEnd, { passive: true })
    addEventListener('popstate', onHistory)
    addEventListener('hashchange', onHistory)
    return () => {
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
  const text = !talking ? null : inRoom ? STEPS[pos.step].text : guide[PAGES[page]]
  const choices = [
    ...(page > 0 || pos.step > 0 ? ['back'] : []),
    page === PAGES.length - 1 ? 'close' : 'next',
  ]

  return (
    <>
      <Pages page={page} delays={delays} onOpen={setOpen} room={<ViewportVisual />} sheetRefs={sheets}
        className={inRoom ? 'dark' : ''} />
      <p className={`crumb crumb-${PAGES[page]}`}>
        C:\ Louie Apolinario \ {title(page)} <span>page {page + 1} of {PAGES.length}</span>
      </p>
      <Guide text={text} tag={inRoom ? `Louie, step ${pos.step + 1} of ${STEPS.length}` : 'Louie'}
        choices={choices} onChoice={(c) => step(c === 'back' ? -1 : c === 'next' ? 1 : 0)} apiRef={guideApi} />
      {open && <CaseDialog project={open} onChange={setOpen} onClose={() => setOpen(null)} />}
    </>
  )
}
