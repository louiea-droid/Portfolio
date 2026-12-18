// Draws the pixel guide's frames onto a small canvas (scaled up in CSS with image-rendering: pixelated).
import { SPRITE } from './sprite.js'

export function draw(canvas, frame) {
  const rows = SPRITE.frames[frame]
  canvas.width = SPRITE.w
  canvas.height = rows.length
  const x = canvas.getContext('2d')
  rows.forEach((r, y) => {
    for (let i = 0; i < r.length; i++) {
      const c = SPRITE.palette[r[i]]
      if (c) { x.fillStyle = c; x.fillRect(i, y, 1, 1) }
    }
  })
}

// Plays short frame sequences. A new play() cancels the one before it.
// With reduced motion it skips straight to the final frame.
export function createPlayer(canvas, reduce) {
  let timer = 0
  const stop = () => clearTimeout(timer)
  function play(frames, ms, loops = 1, then = 'idle') {
    stop()
    if (reduce) return draw(canvas, then)
    let i = 0
    const tick = () => {
      if (i >= frames.length * loops) return draw(canvas, then)
      draw(canvas, frames[i++ % frames.length])
      timer = setTimeout(tick, ms)
    }
    tick()
  }
  return {
    play,
    stop,
    wave: () => play(['wave', 'idle', 'wave', 'idle'], 180),
    walk: (loops) => play(['stepL', 'idle', 'stepR', 'idle'], 100, loops),
  }
}
