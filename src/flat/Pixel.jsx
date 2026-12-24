// Pixel Louie on the hero panel: waves hello, tells visitors his photo opens the folder version, dances when clicked,
// and jumps into (and out of) the photo when the visitor switches versions (src/portal.js sends pixel:jump).
// The sprite (~70 kB) loads after the page, in its own chunk.
import { useEffect, useRef, useState } from 'react'

const LINES = [
  "Hi, I'm Louie!",
  'Click my photo and I’ll take you into the folder version.',
  'In there, I walk you through every page myself.',
  'Thanks for stopping by!',
]
const PHOTO = 1 // the line about the photo: he points at it
// Long enough to read: a base plus time per character.
const readTime = (text) => 2400 + text.length * 60

export default function Pixel() {
  const canvas = useRef(null)
  const player = useRef(null)
  const mod = useRef(null)
  const [line, setLine] = useState(-1)

  useEffect(() => {
    let live = true, timer = 0
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    const jump = () => { const m = mod.current; if (m && player.current) player.current.once(m.M.jump, 95) }
    addEventListener('pixel:jump', jump)
    import('../guide/player.js').then((m) => {
      mod.current = m
      const { createPlayer } = m
      if (!live || !canvas.current) return
      const p = createPlayer(canvas.current, reduce)
      player.current = p
      // Wait for the hero entrance to finish, then wave and say hi.
      timer = setTimeout(() => { p.wave(); setLine(0) }, reduce ? 0 : 1100)
      p.idle()
    })
    return () => { live = false; clearTimeout(timer); removeEventListener('pixel:jump', jump); player.current?.stop() }
  }, [])

  // Each line stays long enough to read; the hello leads into the photo tip, then the bubble fades.
  useEffect(() => {
    if (line < 0) return
    if (line === PHOTO) player.current?.point()
    const t = setTimeout(() => setLine(line === 0 ? PHOTO : -1), readTime(LINES[line]))
    return () => clearTimeout(t)
  }, [line])

  const [said, setSaid] = useState(0)
  const poke = () => {
    player.current?.dance()
    setSaid(said + 1)
    setLine(1 + (said % 3))
  }

  return (
    <div className="pixel">
      <p className={`pixel-say${line >= 0 ? ' on' : ''}`} role="status">{line >= 0 ? LINES[line] : ''}</p>
      <button type="button" className="pixel-me" onClick={poke} aria-label="Make pixel Louie dance">
        <canvas ref={canvas} width="60" height="72" />
      </button>
    </div>
  )
}
