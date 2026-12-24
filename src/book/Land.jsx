// The title screen's backdrop: a night sky with a few pixel stars over layered pixel hills.
// Decoration only. The hills stretch to any width (preserveAspectRatio none keeps the steps crisp).
const STARS = [[8, 14, 6, '#f2b880'], [24, 22, 4, '#8b9cff'], [41, 9, 4, '#eceef3'], [63, 17, 6, '#eceef3'], [77, 11, 4, '#f2b880'], [90, 28, 4, '#8b9cff'], [6, 40, 4, '#eceef3'], [94, 46, 6, '#eceef3'], [52, 31, 4, '#8b9cff']]

export default function Land() {
  return (
    <div className="land" aria-hidden="true">
      {STARS.map(([x, y, s, c], i) => <i key={i} style={{ left: `${x}%`, top: `${y}%`, width: s, height: s, background: c, '--d': `${(i % 4) * 0.7}s` }} />)}
      <svg viewBox="0 0 1366 260" preserveAspectRatio="none" shapeRendering="crispEdges">
        <path d="M0 120h96v-24h80v-32h96v40h112v-56h128v48h96v-24h120v56h104v-40h128v24h96v-48h112v40h98v176H0z" fill="#232c44" />
        <path d="M0 176h128v-24h144v32h160v-40h176v24h152v-32h192v40h160v-24h254v108H0z" fill="#2c3753" />
        <path d="M0 212h1366v48H0z" fill="#364563" />
        <path d="M0 212h1366v6H0z" fill="#8fbfa6" />
      </svg>
    </div>
  )
}
