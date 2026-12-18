// Run: npm test
import assert from 'node:assert/strict'
import { PAGES, ROOM, go, jump, turnOrder, fromHash, hashFor, createWheelGate, atEdge, swipeDir, roomSteps } from '../src/book/book.js'

assert.deepEqual(PAGES, ['graphic', 'image', 'model', 'web', 'ui', 'contact'])
assert.equal(ROOM, 2)
// go: next/back, room steps first, no-op at ends, 0 closes
assert.deepEqual(go({ page: 0, step: 0 }, 1, 8), { page: 1, step: 0 })
assert.deepEqual(go({ page: 0, step: 0 }, -1, 8), { page: 0, step: 0 })
assert.deepEqual(go({ page: 2, step: 3 }, 1, 8), { page: 2, step: 4 })
assert.deepEqual(go({ page: 2, step: 7 }, 1, 8), { page: 3, step: 0 })
assert.deepEqual(go({ page: 2, step: 1 }, -1, 8), { page: 2, step: 0 })
assert.deepEqual(go({ page: 2, step: 0 }, -1, 8), { page: 1, step: 0 })
assert.deepEqual(go({ page: 3, step: 0 }, -1, 8), { page: 2, step: 0 })
assert.deepEqual(go({ page: 5, step: 0 }, 1, 8), { page: 5, step: 0 })
assert.deepEqual(go({ page: 4, step: 0 }, 0, 8), { close: true })
assert.deepEqual(jump(4), { page: 4, step: 0 })
// turnOrder: forward flips nearest first; backward brings the nearest back last
assert.deepEqual(turnOrder(0, 3), [{ index: 0, delay: 0 }, { index: 1, delay: 110 }, { index: 2, delay: 220 }])
assert.deepEqual(turnOrder(4, 1), [{ index: 3, delay: 0 }, { index: 2, delay: 110 }, { index: 1, delay: 220 }])
assert.deepEqual(turnOrder(2, 2), [])
// hashes
assert.deepEqual(fromHash('#web'), { page: 3, work: null })
assert.deepEqual(fromHash('#work/mr-brew'), { page: 3, work: 'mr-brew' })
assert.deepEqual(fromHash('#work/nope'), { page: -1, work: null })
assert.deepEqual(fromHash(''), { page: -1, work: null })
assert.equal(hashFor(5), '#contact')
assert.equal(hashFor(-1), '')
// wheel: one turn per gesture; a new gesture after 200ms quiet; horizontal and tiny deltas ignored
const gate = createWheelGate()
assert.equal(gate(0, 40, 0), 1)
assert.equal(gate(100, 40, 0), 0)
assert.equal(gate(250, 40, 0), 0)
assert.equal(gate(500, -40, 0), -1)
assert.equal(createWheelGate()(0, 5, 0), 0)
assert.equal(createWheelGate()(0, 30, 60), 0)
// atEdge: 2px tolerance
assert.equal(atEdge({ scrollTop: 0, scrollHeight: 800, clientHeight: 800 }, 1), true)
assert.equal(atEdge({ scrollTop: 0, scrollHeight: 1600, clientHeight: 800 }, 1), false)
assert.equal(atEdge({ scrollTop: 799, scrollHeight: 1600, clientHeight: 800 }, 1), true)
assert.equal(atEdge({ scrollTop: 1, scrollHeight: 1600, clientHeight: 800 }, -1), true)
assert.equal(atEdge({ scrollTop: 300, scrollHeight: 1600, clientHeight: 800 }, -1), false)
// swipe
assert.equal(swipeDir(-80, 10), 1)
assert.equal(swipeDir(80, 10), -1)
assert.equal(swipeDir(-40, 0), 0)
assert.equal(swipeDir(-80, 50), 0)
// room steps: intro, apart, one per part, outro; no placeholder text
const m = { tour: { intro: 'I', apart: 'A', outro: 'O' }, parts: [{ label: 'Floss body', text: '' }, { label: 'Top', text: 'Holds the spool.' }] }
assert.deepEqual(roomSteps(m), [
  { focus: -1, explode: 0, text: 'I' }, { focus: -1, explode: 1, text: 'A' },
  { focus: 0, explode: 1, text: 'Floss body.' }, { focus: 1, explode: 1, text: 'Top. Holds the spool.' },
  { focus: -1, explode: 0, text: 'O' },
])
console.log('book navigation: ok')

import { SPRITE } from '../src/guide/sprite.js'
assert.equal(SPRITE.w, 60)
assert.equal(SPRITE.h, 72)
for (const [name, rows] of Object.entries(SPRITE.frames)) {
  assert.equal(rows.length, SPRITE.h, `${name} height`)
  for (const r of rows) {
    assert.equal(r.length, SPRITE.w, `${name} row width`)
    for (const ch of r) assert.ok(ch === '.' || SPRITE.palette[ch], `${name}: unknown pixel ${ch}`)
  }
  assert.ok(rows.join('').replaceAll('.', '').length > 300, `${name} is nearly empty`)
}
// Every move from the owner's first sheet, plus the portal entry from the second.
const MOVES = { walk: 7, run: 5, idle: 4, point: 4, dance: 6, jump: 5, crouch: 3, sit: 3, wave: 3, salute: 3, think: 3, shock: 3, fall: 3, pose: 3, portal: 3 }
assert.deepEqual(Object.keys(SPRITE.moves).sort(), Object.keys(MOVES).sort())
for (const [move, n] of Object.entries(MOVES)) {
  assert.equal(SPRITE.moves[move].length, n, `${move} frame count`)
  for (const f of SPRITE.moves[move]) assert.ok(SPRITE.frames[f], `${move}: missing frame ${f}`)
}
console.log('sprite: ok')

// content: a guide line for every page except the room (which talks through its tour), and a full tour
import { guide, model3d } from '../src/content.js'
for (const id of PAGES.filter((p) => p !== 'model')) assert.ok(guide[id], `guide line for ${id}`)
assert.ok(model3d.tour.intro && model3d.tour.apart && model3d.tour.outro)
assert.equal(roomSteps(model3d).length, model3d.parts.length + 3)
assert.ok(roomSteps(model3d).every((s) => !/[{}]/.test(s.text)), 'no placeholder braces')
console.log('content: ok')
