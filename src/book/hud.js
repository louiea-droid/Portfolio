// The game's progress: which pages the visitor has seen (the EXP bar) and achievements, each
// unlocked once per device (localStorage) by something the visitor actually did, and the last
// page reached (the title screen's Continue). No DOM here;
// Hud.jsx reads it with useSyncExternalStore.
import { PAGES } from './book.js'

export const ACHIEVEMENTS = {
  map: 'Cartographer: opened the map',
  project: 'Curious: opened a project',
  parts: 'Engineer: took FLOSR apart',
  explorer: 'Explorer: visited every page',
}

const KEY = 'achievements'
const LAST = 'lastPage'
const SOUND = 'sound' // retro sound effects, off unless the visitor turns them on
const visited = new Set()
const listeners = new Set()
const read = (k) => { try { return localStorage.getItem(k) } catch { return null } }
let state = { exp: 0, toast: null, earned: earned(), last: PAGES.indexOf(read(LAST)), sound: read(SOUND) === 'on' }
const queue = []
let timer = 0

const set = (next) => { state = { ...state, ...next }; listeners.forEach((f) => f()) }
export const subscribe = (f) => { listeners.add(f); return () => listeners.delete(f) }
export const snapshot = () => state

function earned() {
  try { return JSON.parse(localStorage.getItem(KEY)) ?? [] } catch { return [] }
}

// Shows toasts one at a time, each for a few seconds.
function next() {
  if (timer || !queue.length) return
  set({ toast: queue.shift() })
  sfx.jingle()
  timer = setTimeout(() => { timer = 0; set({ toast: null }); setTimeout(next, 400) }, 3600)
}

export function achieve(id) {
  const had = earned()
  if (!ACHIEVEMENTS[id] || had.includes(id)) return
  try { localStorage.setItem(KEY, JSON.stringify([...had, id])) } catch { /* private mode: still show it */ }
  set({ earned: [...had, id] })
  queue.push(ACHIEVEMENTS[id])
  next()
}

export function visit(page) {
  try { localStorage.setItem(LAST, PAGES[page]) } catch { /* private mode */ }
  if (state.last !== page) set({ last: page })
  if (visited.has(page)) return
  visited.add(page)
  set({ exp: visited.size / PAGES.length })
  if (visited.size === PAGES.length) achieve('explorer')
}

// Square-wave beeps made on the spot (Web Audio), so there are no sound files to load.
let audio = null
function tone(notes) {
  if (!state.sound) return
  try {
    audio ??= new AudioContext()
    const t0 = audio.currentTime
    for (const [freq, at, len] of notes) {
      const o = audio.createOscillator(), g = audio.createGain()
      o.type = 'square'
      o.frequency.value = freq
      g.gain.setValueAtTime(0.04, t0 + at)
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + at + len)
      o.connect(g).connect(audio.destination)
      o.start(t0 + at)
      o.stop(t0 + at + len)
    }
  } catch { /* no Web Audio: stay quiet */ }
}
export const sfx = {
  blip: () => tone([[660, 0, 0.07]]),
  start: () => tone([[523, 0, 0.09], [659, 0.09, 0.09], [784, 0.18, 0.16]]),
  jingle: () => tone([[784, 0, 0.09], [988, 0.09, 0.09], [1319, 0.18, 0.22]]),
}
export function toggleSound() {
  const on = !state.sound
  try { localStorage.setItem(SOUND, on ? 'on' : 'off') } catch { /* private mode: this visit only */ }
  set({ sound: on })
  sfx.blip()
}
