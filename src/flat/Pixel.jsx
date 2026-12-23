// Pixel Louie on the hero panel: waves hello, points visitors to the folder version, dances when clicked,
// and jumps into the portal when the visitor switches versions (src/portal.js sends pixel:dive).
// The sprite (~70 kB) loads after the page, in its own chunk.
import { useEffect, useRef, useState } from 'react'

const LINES = ["Hi, I'm Louie!", 'Psst. Up top, Folder opens the interactive version.', 'Thanks for stopping by!']

export default function Pixel() {
  const canvas = useRef(null)
  const player = useRef(null)
  const mod = useRef(null)
  const [line, setLine] = useState(-1)

  useEffect(() => {
    let live = true, timer = 0
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    const dive = () => { const m = mod.current; if (m && player.current) player.current.play([...m.M.jump.slice(0, 3), ...m.M.portal], 75) }
    addEventListener('pixel:dive', dive)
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
    return () => { live = false; clearTimeout(timer); removeEventListener('pixel:dive', dive); player.current?.stop() }
  }, [])

  // The line fades after a few seconds.
  useEffect(() => {
    if (line < 0) return
    const t = setTimeout(() => setLine(-1), 3800)
    return () => clearTimeout(t)
  }, [line])

  const [said, setSaid] = useState(0)
  const poke = () => {
    player.current?.dance()
    setSaid(said + 1)
    setLine(1 + (said % 2))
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
