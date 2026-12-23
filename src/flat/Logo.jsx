// The brand: an LA monogram (the L's foot runs into the A) and "Louie" in script.
// The strokes draw themselves in on load and again on hover (flat.css, .logo).
export default function Logo() {
  return (
    <span className="logo">
      <svg className="logo-mark" viewBox="0 0 40 40" width="38" height="38" aria-hidden="true">
        <rect width="40" height="40" rx="10" />
        <path className="logo-l" pathLength="1" d="M11 9V29H19" />
        <path className="logo-a" pathLength="1" d="M17 29L23.5 11L30 29" />
        <path className="logo-bar" pathLength="1" d="M19.9 22.5H27.1" />
      </svg>
      <span className="logo-name">Louie</span>
    </span>
  )
}
