// Cuts Louie's pixel-guide frames out of the owner's reference sheet and writes src/guide/sprite.js.
// The sheet draws him at about 2 screen pixels per art pixel; each frame is sampled back down to
// art pixels and snapped to the sprite palette. The background is flood-filled away from the edges,
// so white sneakers inside the outline stay.
// Usage: node scripts/sprite-from-sheet.mjs [sheet.png] [out.js]
import { readFileSync, writeFileSync } from 'node:fs'
import { inflateSync } from 'node:zlib'

const [sheetPath = 'docs/sprite/moves.png', outPath = 'src/guide/sprite.js'] = process.argv.slice(2)

// ---- PNG (8-bit RGB or RGBA, not interlaced) → { w, h, px(x, y) → [r, g, b] }
function readPng(file) {
  const b = readFileSync(file)
  const w = b.readUInt32BE(16), h = b.readUInt32BE(20), type = b[25]
  if (b[24] !== 8 || (type !== 2 && type !== 6) || b[28]) throw new Error('need an 8-bit RGB/RGBA PNG')
  const idat = []
  for (let o = 8; o < b.length;) {
    const len = b.readUInt32BE(o), t = b.toString('latin1', o + 4, o + 8)
    if (t === 'IDAT') idat.push(b.subarray(o + 8, o + 8 + len))
    o += 12 + len
  }
  const raw = inflateSync(Buffer.concat(idat)), bpp = type === 6 ? 4 : 3, stride = w * bpp
  const out = Buffer.alloc(h * stride)
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], src = y * (stride + 1) + 1, dst = y * stride
    for (let i = 0; i < stride; i++) {
      const a = i >= bpp ? out[dst + i - bpp] : 0, up = y ? out[dst - stride + i] : 0, ul = y && i >= bpp ? out[dst - stride + i - bpp] : 0
      const v = raw[src + i]
      const p = a + up - ul, pa = Math.abs(p - a), pb = Math.abs(p - up), pc = Math.abs(p - ul)
      out[dst + i] = (f === 0 ? v : f === 1 ? v + a : f === 2 ? v + up : f === 3 ? v + ((a + up) >> 1) : v + (pa <= pb && pa <= pc ? a : pb <= pc ? up : ul)) & 255
    }
  }
  return { w, h, px: (x, y) => { const i = y * stride + x * bpp; return [out[i], out[i + 1], out[i + 2]] } }
}

// ---- the sprite palette (same letters the old hand-drawn sprite used)
const palette = {
  K: '#101218', H: '#17171d', h: '#2e3040', S: '#f3cdb5', s: '#e2b096', d: '#c48f74',
  J: '#2c2e36', j: '#1e1f25', L: '#444855', T: '#b8b48e', t: '#9a9672', R: '#a3333d',
  P: '#3d4c6a', p: '#2b3650', q: '#55668a', W: '#f1f2f5', w: '#c4c8d2', o: '#8e93a0',
  // portal glow (the second sheet's "entering a portal")
  B: '#1f3fae', b: '#3f74e6', c: '#8fbcff', e: '#e6f2ff',
}
const GLOW = new Set(['B', 'b', 'c', 'e'])
const rgb = Object.entries(palette).filter(([k]) => !GLOW.has(k)).map(([k, v]) => [k, [1, 3, 5].map((i) => parseInt(v.slice(i, i + 2), 16))])
const nearest = ([r, g, b]) => {
  let best = '.', bd = Infinity
  for (const [k, [R, G, B]] of rgb) {
    const dd = 2 * (r - R) ** 2 + 4 * (g - G) ** 2 + 3 * (b - B) ** 2
    if (dd < bd) { bd = dd; best = k }
  }
  return best
}

// ---- where each move is on the sheet: [x0, y0, x1, y1] per frame, in order. `ground` is the
// panel floor (feet line) so jumps keep their height; `centre: 'box'` centres on the whole figure
// instead of the head (for poses where the head isn't on top).
const MOVES = {
  walk: { ground: 237, frames: [[300, 99, 360, 237], [384, 99, 447, 237], [468, 99, 528, 237], [558, 99, 615, 237], [636, 99, 696, 237], [723, 99, 780, 237], [810, 99, 867, 237]] },
  run: { ground: 231, frames: [[915, 99, 1002, 231], [1023, 99, 1116, 228], [1134, 99, 1230, 228], [1257, 99, 1350, 225], [1383, 96, 1476, 225]] },
  idle: { ground: 480, frames: [[300, 351, 360, 480], [378, 351, 438, 480], [459, 351, 519, 480], [540, 348, 597, 480]] },
  point: { ground: 480, frames: [[648, 351, 705, 480], [732, 348, 801, 477], [810, 348, 882, 477], [894, 348, 969, 477]] },
  dance: { ground: 480, frames: [[996, 351, 1074, 480], [1083, 351, 1155, 480], [1167, 351, 1239, 477], [1248, 351, 1323, 477], [1341, 351, 1407, 477], [1419, 351, 1494, 477]] },
  jump: { ground: 723, centre: 'box', frames: [[48, 633, 120, 723], [138, 615, 207, 714], [237, 585, 303, 696], [324, 609, 390, 720], [411, 630, 474, 720]] },
  crouch: { ground: 723, frames: [[537, 594, 594, 723], [639, 600, 696, 723], [738, 627, 798, 720]] },
  sit: { ground: 720, frames: [[861, 615, 927, 717], [954, 618, 1020, 717], [1050, 627, 1128, 717]] },
  wave: { ground: 723, frames: [[1191, 591, 1254, 723], [1275, 591, 1365, 720], [1398, 591, 1491, 720]] },
  salute: { ground: 972, frames: [[39, 840, 102, 972], [120, 837, 183, 972], [201, 837, 264, 972]] },
  think: { ground: 972, frames: [[324, 834, 384, 972], [411, 834, 468, 972], [498, 834, 555, 969]] },
  shock: { ground: 972, frames: [[609, 840, 669, 972], [681, 837, 747, 969], [762, 834, 837, 969]] },
  fall: { ground: 972, centre: 'box', frames: [[879, 849, 978, 960], [984, 867, 1095, 960], [1100, 925, 1220, 965]] },
  pose: { ground: 972, frames: [[1254, 837, 1311, 972], [1332, 834, 1398, 972], [1416, 831, 1494, 972]] },
}

const FW = 60, FH = 72, SCALE = 2, PAD = 4

const img = readPng(sheetPath)
const isBg = ([r, g, b]) => (r * 3 + g * 6 + b) / 10 > 178 && Math.max(r, g, b) - Math.min(r, g, b) < 45

function cut(box, ground, centre) {
  const x0 = Math.max(0, box[0] - PAD), y0 = Math.max(0, box[1] - PAD), x1 = Math.min(img.w - 1, box[2] + PAD), y1 = Math.min(img.h - 1, box[3] + PAD)
  const cw = x1 - x0 + 1, ch = y1 - y0 + 1
  // flood the background in from the crop's edges
  const bg = new Uint8Array(cw * ch), stack = []
  const push = (x, y) => { const i = y * cw + x; if (!bg[i] && isBg(img.px(x0 + x, y0 + y))) { bg[i] = 1; stack.push(i) } }
  for (let x = 0; x < cw; x++) { push(x, 0); push(x, ch - 1) }
  for (let y = 0; y < ch; y++) { push(0, y); push(cw - 1, y) }
  while (stack.length) {
    const i = stack.pop(), x = i % cw, y = (i / cw) | 0
    if (x) push(x - 1, y); if (x < cw - 1) push(x + 1, y); if (y) push(x, y - 1); if (y < ch - 1) push(x, y + 1)
  }
  const fg = (x, y) => x >= 0 && y >= 0 && x < cw && y < ch && !bg[y * cw + x]
  // horizontal centre: the head (top quarter of the figure) for upright poses, else the whole figure
  let top = ch, bottom = 0
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) if (fg(x, y)) { top = Math.min(top, y); bottom = Math.max(bottom, y) }
  const band = centre === 'box' ? bottom : top + (bottom - top) * 0.25
  let lx = cw, rx = 0
  for (let y = top; y <= band; y++) for (let x = 0; x < cw; x++) if (fg(x, y)) { lx = Math.min(lx, x); rx = Math.max(rx, x) }
  const cx = (lx + rx) / 2
  // sample each art pixel: the most common palette colour in its 2x2 block, if most of it is figure
  const rows = []
  const floor = ground - y0 // feet line, in crop coordinates
  for (let ty = 0; ty < FH; ty++) {
    let row = ''
    for (let tx = 0; tx < FW; tx++) {
      const sx = Math.round(cx + (tx - FW / 2) * SCALE), sy = Math.round(floor - (FH - ty) * SCALE)
      const votes = {}
      let n = 0
      for (let dy = 0; dy < SCALE; dy++) for (let dx = 0; dx < SCALE; dx++) {
        if (!fg(sx + dx, sy + dy)) continue
        const k = nearest(img.px(x0 + sx + dx, y0 + sy + dy))
        votes[k] = (votes[k] ?? 0) + 1; n++
      }
      if (n * 2 < SCALE * SCALE) { row += '.'; continue }
      row += Object.entries(votes).sort((a, b) => b[1] - a[1] || (a[0] === 'K' ? -1 : 1))[0][0]
    }
    rows.push(row)
  }
  return rows
}

const frames = {}
for (const [name, m] of Object.entries(MOVES)) m.frames.forEach((box, i) => { frames[`${name}${i + 1}`] = cut(box, m.ground, m.centre) })
// Entering a portal: he turns into blue light, then into a glowing outline that breaks up.
const lum = (k) => { const [r, g, b] = rgb.find(([x]) => x === k)[1]; return (r * 3 + g * 6 + b) / 10 }
const glow = (rows, f) => rows.map((r, y) => [...r].map((k, x) => (k === '.' ? '.' : f(k, x, y))).join(''))
const base = frames.idle1
frames.portal1 = glow(base, (k) => (lum(k) < 60 ? 'B' : lum(k) < 140 ? 'b' : 'c'))
frames.portal2 = glow(base, (k, x, y) => (k === 'K' ? 'b' : (x + y) % 5 === 0 ? 'e' : 'c'))
frames.portal3 = glow(frames.portal2, (k, x, y) => ((x * 7 + y * 13) % 3 === 0 ? 'e' : (x * 5 + y * 3) % 4 === 0 ? k : '.'))
MOVES.portal = { frames: [0, 0, 0] }

// Each frame as one run-length encoded string of its rows ("12.3K" = 12 '.', 3 'K'): a quarter of the size.
const rle = (rows) => rows.join('').replace(/(.)\1*/g, (m, c) => (m.length > 1 ? m.length : '') + c)
const moves = Object.fromEntries(Object.entries(MOVES).map(([k, m]) => [k, m.frames.map((_, i) => `${k}${i + 1}`)]))

writeFileSync(outPath, `// Generated by scripts/sprite-from-sheet.mjs from the owner's reference sheet. Do not edit by hand.
// moves: each move's frames in order. Frames are ${FW} x ${FH}, feet on the bottom row, facing right,
// run-length encoded (player.js decodes them).
export const SPRITE = ${JSON.stringify({ w: FW, h: FH, palette, moves, frames: Object.fromEntries(Object.entries(frames).map(([k, r]) => [k, rle(r)])) })}
`)
console.log(`sprite written: ${Object.keys(frames).length} frames`)
