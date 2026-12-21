// How each page arrives. Every one covers the screen, calls swap() under the cover (the sheets
// jump without turning), then uncovers the new page. Book runs them; the photo page's camera flash
// and the 3D room's floor portal live in Book because the guide acts them out.
// layer: the .wipe overlay (empty, hidden). from: the old sheet. to(): the new sheet, once swapped.

import source from './book.js?raw' // the code wipe shows this site's real code

const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const done = (anims) => Promise.all(anims.map((a) => a.finished)).catch(() => {})

function show(layer, kind, html = '') {
  layer.className = `wipe wipe-${kind}`
  layer.innerHTML = html
  layer.style.display = 'block'
}
function hide(layer) {
  layer.getAnimations({ subtree: true }).forEach((a) => a.cancel())
  layer.style.display = ''
  layer.innerHTML = ''
  layer.className = 'wipe'
}

// Graphic design: brush strokes paint over the old page, back and forth, then carry on off the
// other side to leave the new one.
const STROKES = ['#8b9cff', '#f2b880', '#4b5bd6', '#eceef3', '#8b9cff', '#f2b880']
async function brush({ layer, swap }) {
  show(layer, 'brush', STROKES.map((c, i) => `<i style="--c:${c};top:${-7 + i * 19}vh"></i>`).join(''))
  const bands = [...layer.children]
  // Odd strokes go right to left. Each grows from its start edge, then shrinks toward its end edge.
  const edge = (i, end) => ((i % 2 === 0) === end ? 'right' : 'left')
  const sweep = (end) => bands.map((b, i) => {
    b.style.transformOrigin = `${edge(i, end)} center`
    return b.animate([{ scale: end ? '1 1' : '0 1' }, { scale: end ? '0 1' : '1 1' }],
      { duration: 420, delay: i * 65, easing: 'cubic-bezier(.65,0,.3,1)', fill: 'forwards' })
  })
  await done(sweep(false))
  swap()
  await wait(110)
  await done(sweep(true))
  hide(layer)
}

// Web development: a scanline runs down the screen, leaving this site's own code behind it; a
// second pass "compiles" the new page in behind the same line.
async function code({ layer, swap }) {
  const text = Array.from({ length: 3 }, () => source).join('\n').replace(/[&<]/g, (c) => (c === '&' ? '&amp;' : '&lt;'))
  show(layer, 'code', `<div><pre>${text}</pre></div><b></b>`)
  const [fill, line] = layer.children, pre = fill.firstChild
  const pass = (clip, scroll) => [
    fill.animate([{ clipPath: clip[0] }, { clipPath: clip[1] }], { duration: 560, easing: 'steps(16, end)', fill: 'forwards' }),
    line.animate([{ translate: '0 0' }, { translate: '0 100vh' }], { duration: 560, easing: 'steps(16, end)', fill: 'forwards' }),
    pre.animate([{ translate: `0 ${scroll[0]}` }, { translate: `0 ${scroll[1]}` }], { duration: 560, easing: 'linear', fill: 'forwards' }),
  ]
  await done(pass(['inset(0 0 100% 0)', 'inset(0 0 0% 0)'], ['0', '-20vh']))
  swap()
  await wait(140)
  await done(pass(['inset(0% 0 0 0)', 'inset(100% 0 0 0)'], ['-20vh', '-40vh']))
  hide(layer)
}

// About: a dialog box like Louie's opens out of him in steps, like a game menu, until it fills the
// screen. The character sheet swaps in under it, and the box breaks up into pixel blocks.
// origin: Louie's rect, where the box starts.
const COLS = 16, ROWS = 10
async function menu({ layer, swap, origin }) {
  const o = origin ?? { left: 0, top: innerHeight - 170, width: 140, height: 170 }
  const cells = Array.from({ length: COLS * ROWS }, (_, k) => `<b style="left:${(k % COLS) * 100 / COLS}%;top:${Math.floor(k / COLS) * 100 / ROWS}%"></b>`)
  show(layer, 'menu', `<i><em>Louie</em></i>${cells.join('')}`)
  const [box, ...blocks] = layer.children
  await done([box.animate([
    { left: `${o.left}px`, top: `${o.top}px`, width: `${o.width}px`, height: `${o.height}px` },
    { left: '0px', top: '0px', width: `${innerWidth}px`, height: `${innerHeight}px` },
  ], { duration: 560, easing: 'steps(9, end)', fill: 'forwards' })])
  for (const b of blocks) b.style.opacity = 1 // the blocks take over from the box
  box.remove()
  swap()
  await wait(120)
  await done(blocks.map((b) => b.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 1, delay: 40 + Math.random() * 560, fill: 'forwards' })))
  hide(layer)
}

export const TRANSITIONS = { brush, code, menu }

// The floor portal's iris: darkness closes in on (x, y) and later opens from there.
// A transparent hole with a huge shadow, so the hole's size is the visible part.
export function iris(layer) {
  let hole = null
  const size = (x, y) => 2 * Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
  const at = (x, y) => {
    if (!hole) { show(layer, 'iris', '<i></i>'); hole = layer.firstChild } // shown only once it moves
    Object.assign(hole.style, { left: `${x}px`, top: `${y}px` })
  }
  return {
    close: (x, y, ms) => {
      at(x, y)
      const s = `${size(x, y)}px`
      return hole.animate([{ width: s, height: s }, { width: '0px', height: '0px' }], { duration: ms, easing: 'cubic-bezier(.55,0,.75,.2)', fill: 'forwards' }).finished
    },
    open: (x, y, ms) => {
      at(x, y)
      hole.getAnimations().forEach((a) => a.cancel())
      const s = `${size(x, y)}px`
      return hole.animate([{ width: '0px', height: '0px' }, { width: s, height: s }], { duration: ms, easing: 'cubic-bezier(.2,.6,.35,1)', fill: 'forwards' }).finished
    },
    end: () => hide(layer),
  }
}
