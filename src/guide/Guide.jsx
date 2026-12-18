// The pixel guide in the bottom-left corner and its RPG-style dialog box.
// The dialog's choices are the only navigation on screen.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPlayer, draw } from './player.js'

const LABELS = { back: 'Back', next: 'Next', close: 'Close file' }
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches

// One line of dialog. Keyed by its text in Guide, so a new line starts typing from zero.
function Bubble({ text, tag, choices, onChoice }) {
  const [n, setN] = useState(() => (reduce() ? text.length : 0))
  const done = n >= text.length
  const box = useRef(null)

  useEffect(() => {
    if (done) return
    const t = setTimeout(() => setN((x) => x + 1), 22)
    return () => clearTimeout(t)
  }, [n, done])

  useEffect(() => {
    if (done) box.current?.querySelector('[data-main]')?.focus({ preventScroll: true })
  }, [done])

  return (
    <div className="bubble" ref={box} onClick={() => setN(text.length)}>
      <b>{tag}</b>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">{text.slice(0, n)}</span>
      <div className="choices" hidden={!done}>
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
export default function Guide({ text, tag = 'Louie', choices, onChoice, apiRef }) {
  const el = useRef(null)
  const canvas = useRef(null)

  // A layout effect, so the api exists before Book's own layout effect reads it.
  useLayoutEffect(() => {
    draw(canvas.current, 'idle')
    const player = createPlayer(canvas.current, reduce())
    if (apiRef) apiRef.current = { el: el.current, canvas: canvas.current, player }
    return player.stop
  }, [apiRef])

  return (
    <div className={`guide${text ? ' idle' : ''}`} ref={el}>
      <canvas ref={canvas} role="img" aria-label="Louie, pixel guide" />
      <div role="status">
        {text && <Bubble key={tag + text} text={text} tag={tag} choices={choices} onChoice={onChoice} />}
      </div>
    </div>
  )
}
