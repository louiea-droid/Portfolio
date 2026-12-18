// Builds the pixel sprite of Louie (32 x 65) from shapes, auto-outlines it, and writes src/guide/sprite.js.
// Usage: node scripts/make-sprite.mjs [out file]   (edit the shapes below, then re-run)
import { writeFileSync } from 'node:fs';

const W = 32, H = 65;
const palette = {
  K:'#101218',                       // outline
  H:'#17171d', h:'#2e3040', i:'#474a5e', // hair, hair light
  S:'#e0aa83', s:'#c08763', d:'#9c6a4c', m:'#b5706a', // skin, shade, deep shade, lips
  G:'#0d1018', g:'#55678c',          // sunglasses, shine
  a:'#8a8e99',                        // glasses frame/arm
  J:'#2c2e36', j:'#1e1f25', L:'#444855', // jacket, shadow, light
  T:'#b8b48e', t:'#9a9672',           // tee
  Z:'#c3c7d0',                        // zipper
  R:'#a3333d',                        // logo
  P:'#3d4c6a', p:'#2b3650', q:'#55668a', // jeans
  W:'#f1f2f5', w:'#c4c8d2', o:'#8e93a0', // sneakers
};

function frame(wave) {
  const g = Array.from({ length: H }, () => Array(W).fill('.'));
  const set = (x, y, c) => { y += 1; if (x >= 0 && x < W && y >= 0 && y < H) g[y][x] = c; };
  const rect = (x0, y0, x1, y1, c) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, c); };
  const row = (y, x0, x1, c) => rect(x0, y, x1, y, c);

  // ---- legs (jeans), drawn first so the jacket hem overlaps
  for (let y = 41; y <= 58; y++) {
    const taper = y > 50 ? 1 : 0;
    row(y, 10 + taper, 15, 'P'); row(y, 17, 22 - taper, 'P');
    set(10 + taper, y, 'q'); set(17, y, 'q');            // lit edge
    set(15, y, 'p'); set(22 - taper, y, 'p');            // shade edge
  }
  rect(15, 41, 17, 44, 'P'); set(16, 44, 'p');           // crotch
  row(50, 12, 14, 'p'); row(51, 18, 20, 'p');            // knee creases
  // ---- sneakers
  rect(8, 59, 15, 61, 'W'); rect(17, 59, 24, 61, 'W');
  row(62, 8, 15, 'w'); row(62, 17, 24, 'w');
  row(61, 8, 15, 'o'); row(61, 17, 24, 'o');             // sole line
  row(59, 11, 14, 'w'); row(59, 18, 21, 'w');            // laces shade
  set(8, 59, '.'); set(24, 59, '.');                      // rounded toes

  // ---- jacket body
  for (let y = 20; y <= 41; y++) {
    const flare = y < 22 ? 22 - y : 0;                    // shoulders slope
    row(y, 7 + flare, 25 - flare, 'J');
  }
  row(19, 10, 22, 'J');
  // arms: wide sleeves hanging to the pockets
  for (let y = 21; y <= 37; y++) {
    if (!wave) { row(y, 4, 8, 'J'); set(4, y, 'L'); set(5, y, 'L'); set(8, y, 'j'); }
    row(y, 24, 28, 'J'); set(24, y, 'j'); set(28, y, 'j');
  }
  if (!wave) row(20, 6, 8, 'J'); row(20, 24, 26, 'J');
  set(5, 21, 'L'); set(6, 20, 'L');                       // lit shoulder
  // cuffs tucked into pockets
  if (!wave) { row(37, 5, 8, 'j'); row(38, 7, 9, 'j'); }
  row(37, 24, 27, 'j'); row(38, 23, 25, 'j');
  // pocket slits
  if (!wave) { set(9, 34, 'j'); set(10, 35, 'j'); set(10, 36, 'j'); }
  set(23, 34, 'j'); set(22, 35, 'j'); set(22, 36, 'j');
  // open front: tee, zipper tapes
  rect(13, 20, 19, 41, 'T');
  rect(18, 21, 19, 41, 't');                              // tee shade side
  for (let y = 20; y <= 41; y++) { set(12, y, 'Z'); set(20, y, 'Z'); }
  for (let y = 20; y <= 41; y++) { set(11, y, 'L'); set(21, y, 'j'); } // placket light/shade
  set(22, 27, 'R');                                       // logo
  row(41, 7, 25, 'j'); row(40, 7, 11, 'j'); row(40, 21, 25, 'j'); // hem band
  // collar (stand-up) and crew neck
  rect(11, 16, 12, 20, 'J'); rect(20, 16, 21, 20, 'J'); set(11, 16, 'L'); set(21, 16, 'j');
  set(12, 19, 'Z'); set(20, 19, 'Z');                     // snap
  row(19, 13, 19, 'T'); row(20, 14, 18, 't');

  // ---- neck
  rect(14, 16, 18, 18, 'S'); row(16, 14, 18, 's'); set(18, 17, 's');

  // ---- head
  const face = [ // [y, x0, x1]
    [5, 11, 21], [6, 10, 22], [7, 10, 22], [8, 10, 22], [9, 10, 22], [10, 10, 22], [11, 10, 22],
    [12, 10, 21], [13, 11, 21], [14, 11, 20], [15, 12, 19],
  ];
  for (const [y, a, b] of face) row(y, a, b, 'S');
  for (let y = 10; y <= 14; y++) set(21, y, 's');         // turned cheek shade
  row(15, 18, 19, 's'); set(20, 14, 's');
  rect(22, 9, 23, 12, 'S'); set(23, 10, 's'); set(22, 11, 's'); // ear
  set(15, 12, 's'); set(16, 13, 'd');                     // nose
  row(14, 14, 16, 'm');                                   // lips
  // hair: full on top, fringe over the forehead, short at the sides
  const hair = [[0, 13, 20], [1, 11, 22], [2, 10, 23], [3, 9, 23], [4, 9, 23], [5, 9, 23], [6, 9, 12], [6, 19, 23], [7, 9, 10], [7, 21, 23], [8, 9, 10], [8, 22, 22]];
  for (const [y, a, b] of hair) row(y, a, b, 'H');
  row(6, 13, 15, 'H'); set(16, 6, 'H'); set(13, 7, 'H');  // fringe strands
  row(1, 13, 17, 'h'); row(2, 12, 15, 'i'); row(3, 11, 13, 'h'); // shine
  // sunglasses
  rect(10, 8, 14, 10, 'G'); rect(16, 8, 20, 10, 'G'); row(8, 15, 15, 'a');
  set(11, 8, 'g'); set(17, 8, 'g'); set(12, 9, 'g');
  row(8, 21, 22, 'a');
  set(10, 10, 'S'); set(14, 10, 'S'); set(16, 10, 'S'); set(20, 10, 'S'); // rounded lens bottoms

  // ---- waving arm (his right, viewer's left), raised beside the head
  if (wave) {
    for (let i = 0; i <= 9; i++) row(21 - i, 3 + Math.floor(i / 3), 7 + Math.floor(i / 3), 'J'); // upper arm
    for (let y = 21; y <= 24; y++) row(y, 6, 9, 'J');
    for (let y = 6; y <= 12; y++) { row(y, 3, 6, 'J'); set(3, y, 'L'); }
    rect(3, 1, 6, 5, 'S'); set(3, 1, '.'); set(6, 0, 'S'); set(4, 0, 'S'); set(5, 4, 's'); set(6, 3, 's'); // open hand
    row(6, 3, 6, 'j');                                    // cuff
  }

  // ---- outline: every empty pixel touching a filled one
  const out = g.map(r => r.slice());
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (g[y][x] !== '.') continue;
    const n = [[1,0],[-1,0],[0,1],[0,-1]].some(([dx, dy]) => g[y + dy]?.[x + dx] && g[y + dy][x + dx] !== '.');
    if (n) out[y][x] = 'K';
  }
  // gap between the legs reads as outline
  for (let y = 46; y <= 59; y++) out[y][16] = 'K';
  return out.map(r => r.join(''));
}

// stepping in place: lift one leg (columns x0..x1, from the knee down) by 2px
function step(f, x0, x1) {
  const g = f.map(r => [...r]);
  for (let y = 50; y < H; y++) for (let x = x0; x <= x1; x++) g[y - 2][x] = g[y][x];
  for (let y = H - 2; y < H; y++) for (let x = x0; x <= x1; x++) g[y][x] = '.';
  return g.map(r => r.join(''));
}
const idle = frame(false);
const sprite = { w: W, h: H, palette, frames: { idle, wave: frame(true), stepL: step(idle, 6, 15), stepR: step(idle, 17, 26) } };
writeFileSync(process.argv[2] ?? new URL('../src/guide/sprite.js', import.meta.url), '// Generated by scripts/make-sprite.mjs. Do not edit by hand.\nexport const SPRITE = ' + JSON.stringify(sprite, null, 1) + '\n');
console.log('sprite written')
