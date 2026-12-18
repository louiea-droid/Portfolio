// Each page's visual: the photo grade, the code panel and the phone.
import { useState } from 'react'
import { profile } from './content.js'

// Louie's name set as a two-line mark (the phone's logo).
export function Mark({ className }) {
  const [first, ...rest] = profile.name.split(' ')
  return (
    <svg className={`mark ${className ?? ''}`} viewBox="-4 0 384 150" aria-hidden="true">
      <text x="0" y="62" fontSize="70">{first}</text>
      <text x="0" y="132" fontSize="70">{rest.join(' ')}</text>
    </svg>
  )
}

const SLIDERS = [
  { key: 'hue', label: 'Hue', min: -180, max: 180, step: 1 },
  { key: 'contrast', label: 'Contrast', min: 0.5, max: 1.5, step: 0.01 },
  { key: 'exposure', label: 'Exposure', min: 0.5, max: 1.5, step: 0.01 },
]

// Grades a real photo live with CSS filters. Without a photo there is nothing to grade: render nothing.
export function EditorVisual({ src, alt }) {
  const [v, setV] = useState({ hue: 0, contrast: 1, exposure: 1 })
  if (!src) return null
  return (
    <div className="editor">
      <img className="editor-photo" src={src} alt={alt ?? ''} loading="lazy"
        style={{ filter: `hue-rotate(${v.hue}deg) contrast(${v.contrast}) brightness(${v.exposure})` }} />
      <div className="panel">
        <p className="panel-title">Adjustments</p>
        {SLIDERS.map((s) => (
          <label key={s.key} className="slider">
            <span>{s.label}</span>
            <output>{s.key === 'hue' ? `${v.hue}°` : v[s.key].toFixed(2)}</output>
            <input type="range" min={s.min} max={s.max} step={s.step} value={v[s.key]}
              onChange={(e) => setV((o) => ({ ...o, [s.key]: Number(e.target.value) }))} />
          </label>
        ))}
      </div>
    </div>
  )
}

// Real code: the function in src/book/book.js that decides which sheets flip and when, and the CSS that flips them.
const CODE = `export function turnOrder(from, to, gap = 110) {
  const out = []
  if (to > from) for (let i = from; i < to; i++) out.push({ index: i, delay: (i - from) * gap })
  else for (let i = from - 1; i >= to; i--) out.push({ index: i, delay: (from - 1 - i) * gap })
  return out
}

.sheet.below { transform: translateZ(-160px) translateX(2%); filter: brightness(.72); }
.sheet.turned { transform: rotateY(-180deg) translateZ(1px); }`

// The code types itself out while its page is open (play).
export function CodeVisual({ play }) {
  return (
    <div className="code">
      <div className="code-bar"><span>book.js + index.css</span></div>
      <pre className={`type${play ? ' in' : ''}`}><code>
        {CODE.split('\n').map((line, i) => (
          <span key={i} style={{ '--i': i, '--n': Math.max(line.length, 1) }}>{line || ' '}{'\n'}</span>
        ))}
      </code></pre>
    </div>
  )
}

export function DeviceVisual({ items }) {
  return (
    <div className="static device">
      <div className="device-screen">
        <Mark className="device-mark" />
        {items.map((p) => <span key={p.id} className="device-row"><b>{p.name}</b>{p.title}</span>)}
      </div>
    </div>
  )
}
