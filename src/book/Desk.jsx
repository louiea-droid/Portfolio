// The desk the closed folder lies on, seen from above: a dark wood top and a few things from
// Louie's work around the folder (coffee, a pencil, a camera, sticky notes, a phone, a plant).
// It sits inside .book's 3D space, so it tilts with the folder and the camera dives through it.
// Positions are in folder widths (--W) from the top-left of .book; the folder covers x 1..2.

function Item({ x, y, w, r = 0, children, view }) {
  return (
    <svg className="desk-item" viewBox={view} aria-hidden="true"
      style={{ '--x': x, '--y': y, '--w': w, '--r': `${r}deg` }}>
      {children}
    </svg>
  )
}

export default function Desk() {
  return (
    <div className="desk" aria-hidden="true">
      {/* Coffee, top-down */}
      <Item x={2.22} y={0.02} w={0.4} r={-12} view="0 0 120 100">
        <rect x="88" y="38" width="28" height="24" rx="12" fill="none" stroke="#e6e0d4" strokeWidth="9" />
        <circle cx="50" cy="50" r="46" fill="#e6e0d4" />
        <circle cx="50" cy="50" r="38" fill="#cfc7b8" />
        <circle cx="50" cy="50" r="35" fill="#4a2f22" />
        <circle cx="50" cy="50" r="35" fill="none" stroke="#7a5238" strokeWidth="4" opacity=".7" />
        <ellipse cx="40" cy="40" rx="10" ry="6" fill="#fff" opacity=".12" transform="rotate(-30 40 40)" />
      </Item>

      {/* Pencil */}
      <Item x={2.12} y={0.66} w={0.72} r={66} view="0 0 240 20">
        <polygon points="0,10 22,3 22,17" fill="#e7c9a0" />
        <polygon points="0,10 7,8 7,12" fill="#2b2b2b" />
        <rect x="22" y="3" width="176" height="14" fill="#e3b24a" />
        <rect x="22" y="3" width="176" height="4" fill="#f0c866" />
        <rect x="22" y="13" width="176" height="4" fill="#c8962f" />
        <rect x="198" y="2" width="18" height="16" fill="#b7bcc4" />
        <rect x="216" y="2" width="20" height="16" rx="3" fill="#e2a08f" />
      </Item>

      {/* Camera lying lens-up */}
      <Item x={2.2} y={1.02} w={0.52} r={8} view="0 0 180 120">
        <rect x="4" y="18" width="172" height="92" rx="14" fill="#2a2d33" />
        <rect x="4" y="18" width="172" height="14" rx="7" fill="#353942" />
        <rect x="18" y="8" width="34" height="14" rx="4" fill="#3a3e47" />
        <circle cx="140" cy="14" r="9" fill="#3a3e47" />
        <circle cx="100" cy="66" r="40" fill="#1b1d22" />
        <circle cx="100" cy="66" r="32" fill="#2b2f37" stroke="#4a5060" strokeWidth="3" />
        <circle cx="100" cy="66" r="20" fill="#11131a" />
        <circle cx="100" cy="66" r="20" fill="url(#lens)" />
        <circle cx="93" cy="58" r="5" fill="#fff" opacity=".35" />
        <defs>
          <radialGradient id="lens"><stop offset="0" stopColor="#4b5bd6" stopOpacity=".5" /><stop offset="1" stopColor="#11131a" stopOpacity="0" /></radialGradient>
        </defs>
      </Item>

      {/* Sticky notes and paperclips */}
      <Item x={0.38} y={0.1} w={0.36} r={-7} view="0 0 100 100">
        <rect x="4" y="4" width="86" height="86" fill="#f4d77a" />
        <path d="M14 26h56M14 40h44M14 54h50" stroke="#a88a2c" strokeWidth="3" strokeLinecap="round" opacity=".55" />
        <polygon points="90,72 90,90 72,90" fill="#d9b95c" />
      </Item>
      <Item x={0.52} y={0.36} w={0.3} r={11} view="0 0 100 100">
        <rect x="4" y="4" width="88" height="88" fill="#f2b880" />
        <circle cx="48" cy="46" r="20" fill="none" stroke="#b9784a" strokeWidth="3" opacity=".6" />
      </Item>
      <Item x={0.2} y={0.5} w={0.14} r={-30} view="0 0 30 60">
        <path d="M10 50V12a8 8 0 0 1 16 0v36a12 12 0 0 1-24 0V18" fill="none" stroke="#b7bcc4" strokeWidth="3" strokeLinecap="round" />
      </Item>

      {/* Phone, face down */}
      <Item x={0.4} y={0.9} w={0.24} r={-14} view="0 0 80 160">
        <rect x="2" y="2" width="76" height="156" rx="14" fill="#1d2029" />
        <rect x="10" y="10" width="26" height="34" rx="8" fill="#2a2e39" />
        <circle cx="23" cy="20" r="6" fill="#11131a" />
        <circle cx="23" cy="35" r="5" fill="#11131a" />
      </Item>

      {/* A small plant */}
      <Item x={-0.32} y={0.22} w={0.5} view="0 0 100 100">
        <circle cx="50" cy="50" r="30" fill="#b86f50" />
        <circle cx="50" cy="50" r="25" fill="#5a3b2b" />
        {[0, 45, 90, 135, 180, 225, 270, 315].map((a, i) => (
          <ellipse key={a} cx="50" cy="26" rx="9" ry="24" fill={i % 2 ? '#5f8f5a' : '#73a56a'} transform={`rotate(${a + 20} 50 50)`} />
        ))}
        <circle cx="50" cy="50" r="7" fill="#8cbf7f" />
      </Item>
    </div>
  )
}
