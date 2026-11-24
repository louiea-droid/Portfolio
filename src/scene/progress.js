// Pure scroll → scene math. No DOM, no three: tested by scripts/check-progress.mjs.

// Section ids, in page order. Each one has a pose in STATES.
export const CHAPTERS = ['intro', 'graphic', 'image', 'model', 'web', 'ui', 'contact']

const base = { gloss: 0, halftone: 0, layers: 0, viewport: 0, wire: 0, device: 0, x: 1.4, y: 0, scale: 1, rotY: 0 }

// Effect weights are 0..1. x/y are relative offsets (Scene scales them to the viewport); the object sits opposite the text.
export const STATES = [
  { ...base, gloss: 1, x: 1.2, scale: 1.25, rotY: -0.35 },
  { ...base, halftone: 1, x: 1.5, rotY: 0 },
  { ...base, layers: 1, x: -1.5, y: 0.65, rotY: 0.6 },
  { ...base, viewport: 1, x: 1.5, y: 0, rotY: -0.5 },
  { ...base, wire: 1, x: -1.5, y: 0.9, scale: 0.8, rotY: 0.5 },
  { ...base, device: 1, x: 1.5, scale: 0.9, rotY: -0.25 },
  { ...base, gloss: 1, x: 1.6, scale: 1.1, rotY: 0.3 },
]

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))
const smoothstep = (a, b, v) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k) }

// tops: each chapter's document offset. Progress is measured at the viewport's middle.
export function chapterProgress(tops, scrollY, vh) {
  const p = scrollY + vh / 2
  let index = 0
  for (let i = 0; i < tops.length; i++) if (tops[i] <= p) index = i
  if (index === tops.length - 1) return { index, t: 0 }
  return { index, t: clamp((p - tops[index]) / (tops[index + 1] - tops[index]), 0, 1) }
}

export function mixState(a, b, t) {
  const out = {}
  for (const k in a) out[k] = a[k] + (b[k] - a[k]) * t
  return out
}

// Hold each pose for most of its chapter, then blend into the next one.
export function stateAt(index, t, states = STATES) {
  if (index >= states.length - 1) return states[states.length - 1]
  const k = smoothstep(0.6, 1, t)
  return k === 0 ? states[index] : k === 1 ? states[index + 1] : mixState(states[index], states[index + 1], k)
}
