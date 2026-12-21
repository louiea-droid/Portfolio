// Run: npm test
import assert from 'node:assert/strict'
import { PAGES, ROOM, go, jump, arrival, turnOrder, fromHash, hashFor, createWheelGate, atEdge, swipeDir, roomSteps } from '../src/book/book.js'

assert.deepEqual(PAGES, ['graphic', 'image', 'model', 'web', 'contact'])
assert.equal(ROOM, 2)
// go: next/back, room steps first, no-op at ends, 0 closes
assert.deepEqual(go({ page: 0, step: 0 }, 1, 8), { page: 1, step: 0 })
assert.deepEqual(go({ page: 0, step: 0 }, -1, 8), { page: 0, step: 0 })
assert.deepEqual(go({ page: 2, step: 3 }, 1, 8), { page: 2, step: 4 })
assert.deepEqual(go({ page: 2, step: 7 }, 1, 8), { page: 3, step: 0 })
assert.deepEqual(go({ page: 2, step: 1 }, -1, 8), { page: 2, step: 0 })
assert.deepEqual(go({ page: 2, step: 0 }, -1, 8), { page: 1, step: 0 })
assert.deepEqual(go({ page: 3, step: 0 }, -1, 8), { page: 2, step: 0 })
assert.deepEqual(go({ page: 4, step: 0 }, 1, 8), { page: 4, step: 0 })
assert.deepEqual(go({ page: 4, step: 0 }, 0, 8), { close: true })
assert.deepEqual(jump(4), { page: 4, step: 0 })
// arrival: every page has its own way in; reduced motion always crossfades
assert.deepEqual(PAGES.map((_, i) => arrival(i)), ['brush', 'flash', 'portal', 'code', 'menu'])
assert.equal(arrival(ROOM, true), 'flip')
// turnOrder: forward flips nearest first; backward brings the nearest back last
assert.deepEqual(turnOrder(0, 3), [{ index: 0, delay: 0 }, { index: 1, delay: 110 }, { index: 2, delay: 220 }])
assert.deepEqual(turnOrder(4, 1), [{ index: 3, delay: 0 }, { index: 2, delay: 110 }, { index: 1, delay: 220 }])
assert.deepEqual(turnOrder(2, 2), [])
// hashes
assert.deepEqual(fromHash('#web'), { page: 3, work: null })
assert.deepEqual(fromHash('#work/mr-brew'), { page: 3, work: 'mr-brew' })
assert.deepEqual(fromHash('#work/nope'), { page: -1, work: null })
assert.deepEqual(fromHash(''), { page: -1, work: null })
assert.equal(hashFor(4), '#contact')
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
// besideArt: where the guide stands to present an artwork (offsets from his corner, feet at vh - 34)
const { besideArt } = await import('../src/book/book.js')
const G = { w: 175, h: 210 }
// room on the right: stands there, bubble opens to the right
assert.deepEqual(besideArt({ left: 500, right: 800, top: 300, bottom: 700 }, G, 1366, 768, 360), { x: 765, y: -34, flip: false })
// no room for the bubble on the right: stands on the left, bubble opens left
assert.deepEqual(besideArt({ left: 900, right: 1300, top: 300, bottom: 700 }, G, 1366, 768, 360), { x: 760, y: -34, flip: true })
// art reaching below the floor: he stays on the floor
assert.equal(besideArt({ left: 500, right: 800, top: 300, bottom: 900 }, G, 1366, 768, 360).y, 0)
// art high up: he climbs only until his head would leave the top margin (64px)
assert.equal(besideArt({ left: 500, right: 800, top: 0, bottom: 100 }, G, 1366, 768, 360).y, 64 + 210 - 734)
// no room either side: right of the art, bubble back over it
assert.deepEqual(besideArt({ left: 100, right: 1000, top: 300, bottom: 700 }, G, 1100, 768, 360), { x: 960, y: -34, flip: true })
// runTo: right-click a spot and he runs there, feet on the spot, kept on screen
const { runTo } = await import('../src/book/book.js')
assert.deepEqual(runTo(600, 500, G, 1366, 768, 360), { x: 512.5, y: -234, flip: false })
// below the floor: he stays on it; near the right edge: box opens left, frame stays on screen
assert.deepEqual(runTo(1350, 760, G, 1366, 768, 360), { x: 1226, y: 0, flip: true })
// at the very top: his head stays under the 64px margin; at the left edge his frame may hang off a fifth
assert.deepEqual(runTo(0, 0, G, 1366, 768, 360), { x: -35, y: 64 + 210 - 734, flip: false })
console.log('book navigation: ok')

import { SPRITE } from '../src/guide/sprite.js'
import { FRAMES } from '../src/guide/player.js'
assert.deepEqual(Object.keys(FRAMES), Object.keys(SPRITE.frames))
assert.equal(SPRITE.w, 60)
assert.equal(SPRITE.h, 72)
for (const [name, rows] of Object.entries(FRAMES)) {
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
import { guide, models3d, projects, tools, places } from '../src/content.js'
for (const id of PAGES.filter((p) => p !== 'model')) assert.ok(guide[id], `guide line for ${id}`)
for (const id of PAGES) assert.ok(places[id], `map place for ${id}`)
// 3D projects: unique ids; an assembly has a full tour; a model has a file, a video a src
assert.equal(new Set(models3d.map((m) => m.id)).size, models3d.length)
for (const m of models3d) {
  assert.ok(['parts', 'model', 'video'].includes(m.kind) && m.name && m.subtitle, `${m.id}: kind, name, subtitle`)
  if (m.kind === 'video') assert.ok(m.src, `${m.id}: src`)
  else assert.ok(m.file, `${m.id}: file`)
  if (m.kind === 'parts') {
    assert.ok(m.tour.intro && m.tour.apart && m.tour.outro, `${m.id}: tour`)
    assert.equal(roomSteps(m).length, m.parts.length + 3)
  }
  assert.ok(roomSteps(m).every((s) => !/[{}]/.test(s.text)), 'no placeholder braces')
}
assert.deepEqual(roomSteps({ kind: 'video', name: 'Intro' }), [{ focus: -1, explode: 0, text: 'Intro.' }])
// the web page: every project has a kind, a stack and features; links are real https URLs
for (const p of projects.filter((x) => x.chapter === 'web')) {
  assert.ok(['website', 'webapp', 'app'].includes(p.kind), `${p.id}: kind`)
  assert.ok(p.stack?.length && p.stack.every(([k, v]) => k && v), `${p.id}: stack`)
  assert.ok(p.features?.length, `${p.id}: features`)
  for (const l of p.links ?? []) assert.equal(new URL(l.url).protocol, 'https:', `${p.id}: link`)
}
for (const page of ['graphic', 'image', 'model', 'web']) assert.ok(tools[page]?.length, `tools for ${page}`)
console.log('content: ok')

// Graphic page editor: view maths, undo history, eraser, adjustment filter.
const { layoutBoards, fit, zoomAt, toDoc, erase, historyInit, historyReduce, filterOf, current } = await import('../src/book/studio.js')
assert.deepEqual(layoutBoards(2), [{ x: 0, y: 240 }, { x: 380, y: 240 }])
// fit centres the bounds and never zooms past 100%
assert.deepEqual(fit({ x: 0, y: 0, w: 1000, h: 500 }, { w: 540, h: 290 }, 20), { z: 0.5, x: 20, y: 20 })
assert.equal(fit({ x: 0, y: 0, w: 100, h: 100 }, { w: 1000, h: 1000 }).z, 1)
// zoomAt keeps the point under the cursor fixed
const zv = zoomAt({ z: 1, x: 0, y: 0 }, 2, 100, 50)
assert.deepEqual(zv, { z: 2, x: -100, y: -50 })
assert.deepEqual(toDoc(zv, 100, 50), [100, 50])
assert.equal(zoomAt({ z: 4, x: 0, y: 0 }, 2, 0, 0).z, 4)
assert.equal(zoomAt({ z: 0.1, x: 0, y: 0 }, 0.5, 0, 0).z, 0.1)
// erase drops strokes with a point inside the eraser
const strokes = [{ size: 4, pts: [[0, 0], [10, 0]] }, { size: 4, pts: [[100, 100]] }]
assert.deepEqual(erase(strokes, 12, 3, 2), [strokes[1]])
assert.equal(erase(strokes, 50, 50, 2), strokes)
// a fast drag stores far-apart points: the eraser still hits the segment between them
assert.deepEqual(erase([{ size: 2, pts: [[0, 0], [100, 0]] }], 50, 1, 1), [])
// history: commit, undo/redo via goto, a commit after undo drops the redo branch, live previews
let h = historyInit({ n: 0 })
h = historyReduce(h, { type: 'commit', label: 'A', doc: { n: 1 } })
h = historyReduce(h, { type: 'commit', label: 'B', doc: { n: 2 } })
assert.deepEqual(current(h), { n: 2 })
h = historyReduce(h, { type: 'goto', at: h.at - 1 })
assert.deepEqual(current(h), { n: 1 })
assert.equal(historyReduce(h, { type: 'goto', at: 9 }).at, 2)
assert.equal(historyReduce(h, { type: 'goto', at: -1 }).at, 0)
h = historyReduce(h, { type: 'commit', label: 'C', doc: { n: 3 } })
assert.deepEqual(h.list.map((e) => e.label), ['Open', 'A', 'C'])
h = historyReduce(h, { type: 'live', doc: { n: 9 } })
assert.deepEqual(current(h), { n: 9 })
assert.deepEqual(current(historyReduce(h, { type: 'goto', at: 0 })), { n: 0 })
for (let i = 0; i < 40; i++) h = historyReduce(h, { type: 'commit', label: 'x', doc: { n: i } })
assert.equal(h.list.length, 30)
assert.equal(h.list[0].label, 'Open')
// merge: repeated commits of the same step (a slider drag) stay one step
let hm = historyInit({ n: 0 })
hm = historyReduce(hm, { type: 'commit', label: 'Brightness', doc: { n: 1 }, merge: true })
hm = historyReduce(hm, { type: 'commit', label: 'Brightness', doc: { n: 2 }, merge: true })
assert.deepEqual(hm.list.map((e) => e.label), ['Open', 'Brightness'])
assert.deepEqual(current(hm), { n: 2 })
assert.equal(historyReduce(hm, { type: 'commit', label: 'Contrast', doc: { n: 3 }, merge: true }).list.length, 3)
assert.equal(filterOf({ b: 0, c: 0, s: 0, h: 0 }), 'none')
assert.equal(filterOf({ b: 20, c: -50, s: 100, h: 90 }), 'brightness(1.2) contrast(0.5) saturate(2) hue-rotate(90deg)')
console.log('studio: ok')
import { wrap, clipLayout, timecode } from '../src/book/reel.js'
assert.equal(wrap(-1, 5), 4)
assert.equal(wrap(5, 5), 0)
assert.equal(wrap(3, 0), 0)
assert.deepEqual(clipLayout([{ length: 30 }, { length: 10 }]), [{ left: 0, width: 75 }, { left: 75, width: 25 }])
assert.deepEqual(clipLayout([]), [])
assert.deepEqual(clipLayout([{}, {}]), [{ left: 0, width: 50 }, { left: 50, width: 50 }]) // unknown lengths share evenly
assert.equal(timecode(75), '01:15')
assert.equal(timecode(0), '00:00')
assert.equal(timecode(3599.9), '59:59')
console.log('reel: ok')
