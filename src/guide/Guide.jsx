// The pixel guide in the bottom-left corner and its RPG-style dialog box.
// The dialog's choices are the only navigation on screen. The box tucks away 3 s after a line
// has finished (not while hovered); clicking him brings it back. Right-clicking him opens a menu
// of things he can do (dance, jump, ...); 'Move somewhere' lets you click a spot and he runs there (Book). Book can walk him around (data-flip puts
// his dialog box on his left).
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPlayer, draw } from './player.js'
import { sfx } from '../sound.js'

const LABELS = { back: 'Back', next: 'Next', close: 'Title screen', end: 'The end' }
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const ACTIONS = [['move', 'Move somewhere'], ['wave', 'Wave'], ['dance', 'Dance'], ['hop', 'Jump'], ['pose', 'Strike a pose'],
  ['think', 'Think'], ['salute', 'Salute'], ['point', 'Point'], ['tumble', 'Fall over'], ['sit', 'Sit down']]

// The actions menu. Arrow keys move, Escape closes (both kept from Book's page keys).
// It opens beside him on the side away from his box, or the other side when that doesn't fit,
// and always stays on screen (he can stand anywhere, even at an edge or up high).
function Actions({ onPick, onClose }) {
  const box = useRef(null)
  useLayoutEffect(() => {
    const m = box.current, g = m.parentElement, gr = g.getBoundingClientRect(), pad = 8
    const { width: w, height: h } = m.getBoundingClientRect()
    const left = gr.left + gr.width * 0.28 - w, right = gr.left + gr.width * 0.72
    const fitsL = left >= pad, fitsR = right + w <= innerWidth - pad
    let x = g.hasAttribute('data-flip') ? (fitsR || !fitsL ? right : left) : (fitsL || !fitsR ? left : right)
    x = Math.min(Math.max(x, pad), innerWidth - w - pad)
    const y = Math.min(Math.max(gr.bottom - gr.height * 0.3 - h, pad), innerHeight - h - pad)
    Object.assign(m.style, { left: `${x - gr.left}px`, top: `${y - gr.top}px` })
  }, [])
  useEffect(() => {
    box.current.querySelector('button')?.focus({ preventScroll: true })
    const away = (e) => { if (!box.current?.parentElement.contains(e.target)) onClose() }
    addEventListener('pointerdown', away)
    return () => removeEventListener('pointerdown', away)
  }, [onClose])
  const onKey = (e) => {
    const items = [...box.current.querySelectorAll('button')]
    const i = items.indexOf(document.activeElement)
    if (e.key === 'Escape') { e.stopPropagation(); onClose(true) }
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      e.stopPropagation()
      items[(i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length].focus()
    } else if (e.key.startsWith('Arrow')) e.stopPropagation()
  }
  return (
    <div className="guide-menu" id="guide-actions" ref={box} onKeyDown={onKey}>
      {ACTIONS.map(([id, label]) => <button key={id} type="button" onClick={() => onPick(id)}>{label}</button>)}
    </div>
  )
}

// One line of dialog. Keyed by its text in Guide, so a new line starts typing from zero.
// instant: show the whole line at once (project info is read, not watched).
// stay: don't tuck it away after a few seconds (an artwork's description stays while it's picked).
const HIDE_AFTER = 3000

function Bubble({ text, tag, choices, onChoice, instant, stay, onHide }) {
  const [n, setN] = useState(() => (instant || reduce() ? text.length : 0))
  const done = n >= text.length
  const box = useRef(null)
  const [hover, setHover] = useState(false)

  useEffect(() => {
    if (!done || hover || stay) return
    const t = setTimeout(() => onHide(box.current.contains(document.activeElement)), HIDE_AFTER)
    return () => clearTimeout(t)
  }, [done, hover, stay, onHide])

  useEffect(() => {
    if (done) return
    if (n % 3 === 0 && text[n] !== ' ') sfx.talk() // his voice: a blip every few letters
    const t = setTimeout(() => setN((x) => x + 1), 22)
    return () => clearTimeout(t)
  }, [n, done, text])

  useEffect(() => {
    if (done) box.current?.querySelector('[data-main]')?.focus({ preventScroll: true })
  }, [done])

  return (
    <div className="bubble" ref={box} onClick={() => setN(text.length)}
      onPointerEnter={() => setHover(true)} onPointerLeave={() => setHover(false)}>
      <b>{tag}</b>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">{text.slice(0, n)}</span>
      <div className="choices" hidden={!done} onFocus={sfx.tick} onPointerOver={(e) => { if (e.target.closest('button') !== e.relatedTarget?.closest('button')) sfx.tick() }}>
        {choices.map((c) => (
          <button key={c} type="button" data-main={c !== 'back' || undefined}
            onClick={(e) => { e.stopPropagation(); onChoice(c) }}>{LABELS[c]}</button>
        ))}
      </div>
    </div>
  )
}

// text: the line to type, or null while the guide is mid-hop (the box hides).
// apiRef.current = { el, canvas, player } so Book can make the guide hop and walk.
export default function Guide({ text, tag = 'Louie', choices, onChoice, apiRef, instant = false, stay = false }) {
  const el = useRef(null)
  const canvas = useRef(null)
  const me = useRef(null)
  const player = useRef(null)
  const [menu, setMenu] = useState(false)
  const openMenu = () => setMenu(true)
  const close = useCallback((refocus) => { setMenu(false); if (refocus === true) me.current?.focus() }, [])
  // The line whose box is tucked away. A new line shows again; so does the same line after a
  // pause (text goes null between pages), hence the reset below.
  const key = tag + text
  const [hidden, setHidden] = useState(null)
  const [again, setAgain] = useState(null) // a line brought back shows in full, not typed again
  if (!text && hidden) setHidden(null)
  const hide = useCallback((hadFocus) => {
    if (hadFocus) me.current?.focus({ preventScroll: true }) // keyboard users land on him, Enter brings it back
    setHidden(key)
  }, [key])
  // Book sends guide:tuck when the box would cover what the visitor is using (web page picks).
  useEffect(() => {
    const tuck = () => hide(false)
    addEventListener('guide:tuck', tuck)
    return () => removeEventListener('guide:tuck', tuck)
  }, [hide])

  // A layout effect, so the api exists before Book's own layout effect reads it.
  useLayoutEffect(() => {
    draw(canvas.current, 'idle1')
    const p = createPlayer(canvas.current, reduce())
    player.current = p
    if (apiRef) apiRef.current = { el: el.current, canvas: canvas.current, player: p }
    return p.stop
  }, [apiRef])

  return (
    <div className="guide" ref={el}>
      <button type="button" className="guide-me" ref={me} aria-label="Louie, pixel guide. Click to show what he says; right-click for things he can do"
        aria-expanded={!!menu} aria-controls="guide-actions"
        onClick={() => { setMenu(false); if (hidden) { setAgain(hidden); setHidden(null) } }} onContextMenu={(e) => { e.preventDefault(); openMenu() }}>
        <canvas ref={canvas} />
      </button>
      {menu && <Actions onClose={close} onPick={(id) => { setMenu(false); if (id === 'move') dispatchEvent(new Event('guide:pick')); else player.current[id]() }} />}
      <div role="status">
        {text && hidden !== key && <Bubble key={key} text={text} tag={tag} choices={choices} onChoice={onChoice} instant={instant || again === key} stay={stay} onHide={hide} />}
      </div>
    </div>
  )
}
