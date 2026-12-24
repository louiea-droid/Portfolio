// The game's progress: which pages the visitor has seen (the EXP bar) and achievements, each
// unlocked once per device (localStorage) by something the visitor actually did, and the last
// page reached (the title screen's Continue). No DOM here;
// Hud.jsx reads it with useSyncExternalStore.
import { PAGES } from './book.js'
import { sfx } from '../sound.js'

export const ACHIEVEMENTS = {
  map: 'Cartographer: opened the map',
  project: 'Curious: opened a project',
  parts: 'Engineer: took FLOSR apart',
  explorer: 'Explorer: visited every page',
  finish: 'The end: finished the game',
}

const KEY = 'achievements'
const LAST = 'lastPage'
const visited = new Set()
const listeners = new Set()
const read = (k) => { try { return localStorage.getItem(k) } catch { return null } }
let state = { exp: 0, toast: null, earned: earned(), last: PAGES.indexOf(read(LAST)) }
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

