// The game version's retro sound: effects and a chiptune that loops through the game, all made on the spot with
// Web Audio (square and triangle waves, white noise), so there are no sound files to load.
// Both are off unless the visitor turns them on (localStorage 'sound' / 'music').
// Components read { sound, music } with useSyncExternalStore(subscribe, snapshot).

const read = (k) => { try { return localStorage.getItem(k) } catch { return null } }
const save = (k, on) => { try { localStorage.setItem(k, on ? 'on' : 'off') } catch { /* private mode: this visit only */ } }
let state = { sound: read('sound') === 'on', music: read('music') === 'on' }
const listeners = new Set()
const set = (next) => { state = { ...state, ...next }; listeners.forEach((f) => f()) }
export const subscribe = (f) => { listeners.add(f); return () => listeners.delete(f) }
export const snapshot = () => state

let audio = null
// Quiet while the tab is hidden (timers slow down there and the loop would stutter).
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (audio) document.hidden ? audio.suspend() : audio.resume() })
function ctx() {
  audio ??= new AudioContext()
  if (audio.state === 'suspended') audio.resume()
  return audio
}

// notes: [frequency Hz, start s, length s] played as one voice.
function tone(notes, { type = 'square', vol = 0.04, force = false } = {}) {
  if (!state.sound && !force) return
  try {
    const a = ctx(), t0 = a.currentTime
    for (const [freq, at, len] of notes) {
      const o = a.createOscillator(), g = a.createGain()
      o.type = type
      o.frequency.value = freq
      g.gain.setValueAtTime(vol, t0 + at)
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + at + len)
      o.connect(g).connect(a.destination)
      o.start(t0 + at)
      o.stop(t0 + at + len)
    }
  } catch { /* no Web Audio: stay quiet */ }
}

// A burst of white noise through a filter: shutter, whoosh, keyboard clicks.
let noiseBuf = null
function noise({ len, vol = 0.08, from = 1200, to = from, q = 0.8, at = 0 }) {
  if (!state.sound) return
  try {
    const a = ctx(), t0 = a.currentTime + at
    if (!noiseBuf) {
      noiseBuf = a.createBuffer(1, a.sampleRate, a.sampleRate)
      const d = noiseBuf.getChannelData(0)
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
    }
    const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain()
    src.buffer = noiseBuf
    f.type = 'bandpass'
    f.Q.value = q
    f.frequency.setValueAtTime(from, t0)
    f.frequency.exponentialRampToValueAtTime(to, t0 + len)
    g.gain.setValueAtTime(vol, t0)
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + len)
    src.connect(f).connect(g).connect(a.destination)
    src.start(t0)
    src.stop(t0 + len)
  } catch { /* stay quiet */ }
}

function warp() {
  if (!state.sound) return
  try {
    const a = ctx(), t0 = a.currentTime
    const o = a.createOscillator(), lfo = a.createOscillator(), depth = a.createGain(), g = a.createGain()
    o.type = 'triangle'
    o.frequency.setValueAtTime(180, t0)
    o.frequency.exponentialRampToValueAtTime(1400, t0 + 0.75)
    lfo.frequency.setValueAtTime(9, t0)
    lfo.frequency.linearRampToValueAtTime(22, t0 + 0.75)
    depth.gain.value = 60
    lfo.connect(depth).connect(o.frequency)
    g.gain.setValueAtTime(0.0001, t0)
    g.gain.exponentialRampToValueAtTime(0.06, t0 + 0.12)
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.85)
    o.connect(g).connect(a.destination)
    o.start(t0); lfo.start(t0)
    o.stop(t0 + 0.85); lfo.stop(t0 + 0.85)
  } catch { /* stay quiet */ }
}

let lastTalk = 0
export const sfx = {
  blip: () => tone([[660, 0, 0.07]]),
  tick: () => tone([[1100, 0, 0.025]], { vol: 0.025 }),
  start: () => tone([[523, 0, 0.09], [659, 0.09, 0.09], [784, 0.18, 0.16]]),
  jingle: () => tone([[784, 0, 0.09], [988, 0.09, 0.09], [1319, 0.18, 0.22]]),
  coin: () => tone([[988, 0, 0.07], [1319, 0.07, 0.3]]),
  // Louie's voice: a tiny blip every few letters, a little higher or lower each time.
  talk: () => {
    const now = performance.now()
    if (now - lastTalk < 60) return
    lastTalk = now
    tone([[380 + Math.random() * 120, 0, 0.035]], { vol: 0.022 })
  },
  map: () => noise({ len: 0.28, vol: 0.06, from: 2600, to: 900, q: 0.6 }), // paper rustle
  chime: () => tone([[1047, 0, 0.12], [1568, 0.1, 0.3]], { type: 'triangle', vol: 0.06 }),
  shutter: () => { noise({ len: 0.05, vol: 0.12, from: 3000 }); noise({ len: 0.07, vol: 0.1, from: 2200, at: 0.09 }) },
  whoosh: () => noise({ len: 0.7, vol: 0.09, from: 300, to: 2400, q: 1.2 }),
  // Jumping into a portal: a tone that wobbles as it rises, over a whoosh.
  portal: () => { warp(); noise({ len: 0.8, vol: 0.07, from: 250, to: 3000, q: 1.4 }) },
  typing: () => { for (let i = 0; i < 10; i++) noise({ len: 0.03, vol: 0.06, from: 2500 + Math.random() * 1500, q: 2, at: i * 0.07 + Math.random() * 0.03 }) },
}

export function toggleSound() {
  set({ sound: !state.sound })
  save('sound', state.sound)
  sfx.blip()
}

// The title screen's loop: a short chiptune melody over a bass line, scheduled ahead of time.
const BEAT = 0.2 // seconds per step
const MELODY = [659, 0, 784, 659, 523, 0, 587, 659, 0, 523, 440, 0, 494, 523, 587, 0,
  659, 0, 784, 880, 784, 0, 659, 587, 523, 0, 587, 659, 587, 0, 523, 0]
const BASS = [131, 131, 196, 196, 110, 110, 165, 165]
let musicOn = false, next = 0, stepAt = 0, timer = 0
function schedule() {
  const a = ctx()
  while (next < a.currentTime + 0.5) {
    const m = MELODY[stepAt % MELODY.length]
    voice(a, m, next, BEAT * 0.9, 'square', 0.018)
    if (stepAt % 4 === 0) voice(a, BASS[(stepAt / 4) % BASS.length], next, BEAT * 3.6, 'triangle', 0.05)
    next += BEAT
    stepAt++
  }
}
function voice(a, freq, at, len, type, vol) {
  if (!freq) return
  const o = a.createOscillator(), g = a.createGain()
  o.type = type
  o.frequency.value = freq
  g.gain.setValueAtTime(vol, at)
  g.gain.exponentialRampToValueAtTime(0.0001, at + len)
  o.connect(g).connect(a.destination)
  o.start(at)
  o.stop(at + len)
}
// Plays while `want` is true (the title screen is showing and music is on). Browsers only start
// audio after a click or key press, so a loop asked for on page load waits for the first one.
export function playMusic(want) {
  if (want === musicOn) return
  musicOn = want
  clearInterval(timer)
  if (!want) return
  try {
    const a = ctx()
    const go = () => { clearInterval(timer); next = a.currentTime + 0.05; stepAt = 0; schedule(); timer = setInterval(schedule, 200) }
    if (a.state === 'running') go()
    else {
      const unlock = () => { removeEventListener('pointerdown', unlock); removeEventListener('keydown', unlock); a.resume().then(() => { if (musicOn) go() }) }
      addEventListener('pointerdown', unlock)
      addEventListener('keydown', unlock)
    }
  } catch { /* stay quiet */ }
}
export function toggleMusic() {
  set({ music: !state.music })
  save('music', state.music)
}
