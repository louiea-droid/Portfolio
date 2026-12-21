// Draws and animates the pixel guide on a small canvas (scaled up in CSS with image-rendering: pixelated).
// Frames come from SPRITE (scripts/sprite-from-sheet.mjs); SPRITE.moves lists each move's frames.
import { SPRITE } from './sprite.js'

export const M = SPRITE.moves
// Frames decoded from run-length strings into rows of palette letters ('.' is empty).
export const FRAMES = Object.fromEntries(Object.entries(SPRITE.frames).map(([k, v]) => {
  const px = v.replace(/(\d+)(\D)/g, (_, n, c) => c.repeat(n))
  return [k, Array.from({ length: SPRITE.h }, (_, y) => px.slice(y * SPRITE.w, (y + 1) * SPRITE.w))]
}))

// flip: mirror the frame (the sheet draws him facing right).
export function draw(canvas, frame, flip = false) {
  const rows = FRAMES[frame]
  canvas.width = SPRITE.w
  canvas.height = SPRITE.h
  const x = canvas.getContext('2d')
  rows.forEach((r, y) => {
    for (let i = 0; i < r.length; i++) {
      const c = SPRITE.palette[r[i]]
      if (c) { x.fillStyle = c; x.fillRect(flip ? SPRITE.w - 1 - i : i, y, 1, 1) }
    }
  })
}

const SIT_AFTER = 20000 // ms with no input before he sits down
const POSES = [M.pose.slice(0, 1), M.pose.slice(1, 2), M.pose.slice(2), M.think]

// Plays one sequence at a time; a new one cancels the one before. With reduced motion it shows
// each sequence's last frame and stays still.
export function createPlayer(canvas, reduce) {
  let timer = 0, token = 0, flip = false, sitting = false, last = performance.now()
  const show = (f) => draw(canvas, f, flip)
  const stop = () => { clearTimeout(timer); token++ }

  // Plays frames `loops` times at `ms` each. Resolves true when it finished, false if cut off.
  function play(frames, ms = 120, loops = 1) {
    stop()
    const my = token
    sitting = false
    if (reduce) { show(frames.at(-1)); return Promise.resolve(true) }
    return new Promise((done) => {
      let i = 0
      const tick = () => {
        if (my !== token) return done(false)
        if (i >= frames.length * loops) return done(true)
        show(frames[i++ % frames.length])
        timer = setTimeout(tick, ms)
      }
      tick()
    })
  }

  // Breathing, now and then a pose, and after a while with no input he sits down.
  function idle() {
    stop()
    const my = token
    sitting = false
    if (reduce) return show(M.idle[0])
    let beat = 0, queue = []
    const tick = () => {
      if (my !== token) return
      if (!queue.length) {
        if (performance.now() - last > SIT_AFTER) {
          sitting = true
          return void play(M.sit, 160).then((ok) => { if (ok) sitting = true })
        }
        beat++
        queue = beat % 28 === 0
          ? [...POSES[(beat / 28) % POSES.length].flatMap((f) => [f, f, f, f, f, f]), M.idle[0]]
          : [M.idle[beat % M.idle.length]]
      }
      show(queue.shift())
      timer = setTimeout(tick, 260)
    }
    tick()
  }

  // A move once, then back to idle (unless something else took over meanwhile).
  const once = (frames, ms = 120, loops = 1) => play(frames, ms, loops).then((ok) => { if (ok) idle(); return ok })

  return {
    play, once, idle, stop,
    face: (left) => { flip = left },
    show,
    // Any input: wakes him up; if he was sitting, he gets back on his feet.
    poke() {
      last = performance.now()
      if (sitting) { sitting = false; once([...M.sit].reverse(), 120) }
    },
    wave: () => once([...M.wave, ...M.wave], 160),
    point: () => once([...M.point, M.point.at(-1), M.point.at(-1)], 110),
    think: () => once(M.think.flatMap((f) => [f, f]), 150),
    shock: () => once([...M.shock, ...M.shock], 110),
    salute: () => play([...M.salute, M.salute.at(-1), M.salute.at(-1)], 140),
    dance: () => once(M.dance, 140, 3),
    walk: (loops) => play(M.walk, 90, loops),
    run: (loops) => play(M.run, 80, loops),
    jump: (ms = 140) => play(M.jump, ms),
    // The actions menu (right-click him): each plays once, then back to idle.
    hop: () => once(M.jump, 130),
    pose: () => once(M.pose.flatMap((f) => [f, f, f, f]), 140),
    tumble: () => once([...M.fall, M.fall.at(-1), M.fall.at(-1), ...[...M.crouch].reverse()], 130),
    sit: () => play(M.sit, 160).then((ok) => { if (ok) { sitting = true; last = performance.now() } return ok }),
  }
}
