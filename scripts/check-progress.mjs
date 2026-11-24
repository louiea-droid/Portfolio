// Run: npm test
import assert from 'node:assert/strict'
import { chapterProgress, mixState, stateAt, STATES, CHAPTERS, idles, settled, place } from '../src/scene/progress.js'

const tops = [0, 1000, 2000, 3000, 4000, 5000, 6000], vh = 800
assert.equal(CHAPTERS.length, STATES.length)
assert.deepEqual(chapterProgress(tops, 0, vh), { index: 0, t: 0.4 })
assert.deepEqual(chapterProgress(tops, 1100, vh), { index: 1, t: 0.5 })
assert.deepEqual(chapterProgress(tops, 9000, vh), { index: 6, t: 0 })        // past the end
assert.deepEqual(chapterProgress([0, 600, 1200, 1800, 2400, 3000, 3600], 4600, vh), { index: 6, t: 0 }) // fresh tops after resize, jump to end
assert.equal(mixState({ a: 0 }, { a: 2 }, 0.5).a, 1)
assert.deepEqual(stateAt(2, 0.5), STATES[2])                                 // hold
assert.deepEqual(stateAt(2, 1), STATES[3])                                   // fully blended
assert.deepEqual(stateAt(6, 0.9), STATES[6])                                 // last chapter
assert.ok(stateAt(1, 0.8).halftone < 1 && stateAt(1, 0.8).layers > 0)       // mid-blend
// Render-on-demand: a weight that decays to a denormal (never exactly 0) must not keep the loop alive.
assert.equal(idles({ ...STATES[1], gloss: 3e-323 }, false), false)
assert.equal(idles(STATES[0], false), true)                                 // intro floats
assert.equal(idles(STATES[3], false), true)                                 // 3D turntable
assert.equal(idles(STATES[0], true), false)                                 // reduced motion: still
assert.equal(settled(STATES[2], { ...STATES[2], x: STATES[2].x + 1e-6 }), true)
assert.equal(settled(STATES[2], STATES[3]), false)
// Placement follows the stacked CSS layout (width <= 720), not the pointer type.
assert.deepEqual(place({ x: 0.5, y: 1 }, { width: 10, height: 6 }, true), [0, 6 * 0.18])
assert.deepEqual(place({ x: 0.5, y: 1 }, { width: 10, height: 6 }, false), [2.5, 1.5])
console.log('scene progress: ok')
