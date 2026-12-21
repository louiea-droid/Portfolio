// The bulletin board the closed folder is pinned to: cork, with a few things from Louie's work
// pinned around it (a sticky note, colour swatches, a film strip, a wireframe sketch, a blueprint,
// a code note), joined by red yarn. Decoration only: none of it claims a project.
// It sits inside .book's 3D space, so it tilts with the folder and the camera dives through it.
// Positions are in folder widths (--W) from the top-left of .book; the folder covers x 1..2.

const PINS = { red: '#c9463d', blue: '#4b5bd6', green: '#4f8a5b', yellow: '#e0b23a' }

// x, y: top-left; w: width; vw/vh: the drawing's viewBox size; pin: its colour (at the top centre).
const ITEMS = [
  { id: 'note', x: 0.34, y: 0.06, w: 0.34, r: -6, vw: 100, vh: 100, pin: 'red' },
  { id: 'swatch', x: 0.5, y: 0.44, w: 0.34, r: 7, vw: 100, vh: 120, pin: 'blue' },
  { id: 'film', x: 2.1, y: 1.08, w: 0.58, r: 6, vw: 200, vh: 64, pin: 'yellow' },
  { id: 'wire', x: 0.22, y: 0.9, w: 0.44, r: -4, vw: 130, vh: 90, pin: 'green' },
  { id: 'blueprint', x: 2.16, y: 0.04, w: 0.52, r: 5, vw: 140, vh: 110, pin: 'yellow' },
  { id: 'code', x: 2.3, y: 0.66, w: 0.3, r: -8, vw: 100, vh: 100, pin: 'red' },
]
// Red yarn between these pins, in order, one strand per list.
const YARN = [['note', 'swatch', 'wire'], ['blueprint', 'code']]

// Each drawing gets 8 viewBox units above it for its pin (head centred at y 6).
const HEAD = 8
// Where an item's pin lands on the board: its offset from the item's centre, turned with the item.
function pinAt({ x, y, w, r, vw, vh }) {
  const u = w / vw, top = y - HEAD * u, H = (vh + HEAD) * u, a = (r * Math.PI) / 180
  const d = (HEAD + 6) * u - H / 2 // negative: above the centre
  return [x + w / 2 - d * Math.sin(a), top + H / 2 + d * Math.cos(a)]
}

function Pin({ color, cx }) {
  return (
    <g>
      <ellipse cx={cx + 3} cy="9" rx="6" ry="3" fill="#000" opacity=".25" />
      <circle cx={cx} cy="6" r="6" fill={PINS[color]} />
      <circle cx={cx - 2} cy="4" r="2" fill="#fff" opacity=".45" />
    </g>
  )
}

const ART = {
  note: (
    <>
      <rect x="4" y="4" width="86" height="86" fill="#f4d77a" />
      <path d="M14 30h56M14 44h44M14 58h50" stroke="#a88a2c" strokeWidth="3" strokeLinecap="round" opacity=".55" />
      <polygon points="90,72 90,90 72,90" fill="#d9b95c" />
    </>
  ),
  swatch: (
    <>
      <rect x="4" y="4" width="92" height="112" rx="3" fill="#f6f4ee" />
      {['#8b9cff', '#4b5bd6', '#f2b880', '#141924'].map((c, i) => <rect key={c} x="12" y={16 + i * 24} width="30" height="18" rx="2" fill={c} />)}
      {[0, 1, 2, 3].map((i) => <rect key={i} x="50" y={22 + i * 24} width={34 - (i % 2) * 10} height="5" rx="2" fill="#c9c4b8" />)}
    </>
  ),
  film: (
    <>
      <rect x="0" y="6" width="200" height="56" fill="#1d2029" />
      {Array.from({ length: 12 }, (_, i) => <g key={i}><rect x={6 + i * 16} y="10" width="8" height="6" rx="1" fill="#a87a4c" /><rect x={6 + i * 16} y="52" width="8" height="6" rx="1" fill="#a87a4c" /></g>)}
      {[0, 1, 2].map((i) => <rect key={i} x={10 + i * 64} y="20" width="56" height="28" fill={['#3b4a6b', '#6b5a48', '#4a6b5a'][i]} />)}
    </>
  ),
  wire: (
    <>
      <rect x="2" y="4" width="126" height="84" fill="#fbfaf6" />
      <path d="M2 22h126" stroke="#e08a8a" strokeWidth="1.2" />
      {[34, 46, 58, 70, 82].map((y) => <path key={y} d={`M2 ${y}h126`} stroke="#a9c0e6" strokeWidth=".8" />)}
      <g fill="none" stroke="#4a5370" strokeWidth="2" strokeLinecap="round">
        <rect x="14" y="28" width="40" height="50" rx="3" />
        <path d="M20 38h28M20 46h20" />
        <rect x="64" y="28" width="52" height="22" rx="3" />
        <path d="M64 60h52M64 68h36" />
      </g>
    </>
  ),
  blueprint: (
    <>
      <rect x="2" y="6" width="136" height="102" fill="#2f4b7c" />
      {Array.from({ length: 9 }, (_, i) => <path key={`v${i}`} d={`M${16 + i * 14} 6v102`} stroke="#fff" strokeWidth=".4" opacity=".25" />)}
      {Array.from({ length: 7 }, (_, i) => <path key={`h${i}`} d={`M2 ${20 + i * 14}h136`} stroke="#fff" strokeWidth=".4" opacity=".25" />)}
      <g fill="none" stroke="#eef2fb" strokeWidth="2" strokeLinecap="round">
        <path d="M30 70c0-16 10-26 30-26h40c12 0 18 8 18 18s-6 18-18 18H60c-20 0-30-4-30-10Z" />
        <path d="M30 70l-14 22M40 76l-12 20" />
        <circle cx="100" cy="62" r="5" />
      </g>
      <path d="M30 98h88" stroke="#eef2fb" strokeWidth="1" opacity=".7" />
      <path d="M30 95v6M118 95v6" stroke="#eef2fb" strokeWidth="1" opacity=".7" />
    </>
  ),
  code: (
    <>
      <rect x="4" y="4" width="88" height="88" fill="#f2b880" />
      <text x="48" y="62" textAnchor="middle" fontFamily="'Geist Mono', monospace" fontSize="30" fontWeight="500" fill="#7a4a2a">&lt;/&gt;</text>
    </>
  ),
}

export default function Desk() {
  const at = Object.fromEntries(ITEMS.map((it) => [it.id, pinAt(it)]))
  // The yarn layer covers x -0.6..3.2, y -0.2..1.8 of the board, 100 units per folder width.
  const P = ([x, y]) => [(x + 0.6) * 100, (y + 0.2) * 100]
  return (
    <div className="desk" aria-hidden="true">
      {ITEMS.map((it) => (
        <svg key={it.id} className="desk-item" viewBox={`0 -${HEAD} ${it.vw} ${it.vh + HEAD}`}
          style={{ '--x': it.x, '--y': it.y - (HEAD * it.w) / it.vw, '--w': it.w, '--r': `${it.r}deg` }}>
          {ART[it.id]}
          <Pin color={it.pin} cx={it.vw / 2} />
        </svg>
      ))}
      <svg className="desk-item desk-yarn" viewBox="0 0 380 200" style={{ '--x': -0.6, '--y': -0.2, '--w': 3.8, '--r': '0deg' }}>
        {YARN.map((ids) => (
          <path key={ids.join()} fill="none" stroke="#b8322b" strokeWidth="0.9" strokeLinecap="round"
            d={ids.map((id, i) => {
              const [x, y] = P(at[id])
              if (!i) return `M${x} ${y}`
              const [px, py] = P(at[ids[i - 1]])
              return `Q${(px + x) / 2} ${Math.max(py, y) + 8} ${x} ${y}` // sags a little between pins
            }).join(' ')} />
        ))}
      </svg>
    </div>
  )
}
