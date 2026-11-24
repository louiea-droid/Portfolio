// Per-chapter visuals. `.static` parts are the no-WebGL / loading fallback and
// are hidden once the 3D scene is running (html.webgl). Controls always show.
import { useEffect, useRef, useState } from 'react'
import { L, A, A_HOLE } from './scene/monogram.js'
import { grade, setGrade, setFrame as setTimelineFrame, setPartHidden, setPartHover } from './scene/controls.js'
import { model3d } from './content.js'

const pts = (p) => p.map(([x, y]) => `${x},${2 - y}`).join(' ')
const MARK_PATH = [L, A, A_HOLE].map((p) => `M${pts(p)}Z`).join(' ')

// The LA mark as SVG, drawn from the same outlines the 3D scene extrudes.
export function Mark({ fill = 'currentColor', className }) {
  return (
    <svg className={className} viewBox="-0.1 -0.1 3.25 2.2" aria-hidden="true">
      <path d={MARK_PATH} fill={fill} fillRule="evenodd" />
    </svg>
  )
}

// Writes pointer position over an element to --mx/--my (-1..1), at most once per frame.
function usePointerVars(ref) {
  useEffect(() => {
    const el = ref.current
    let raf = 0
    const move = (e) => {
      if (raf) return
      raf = requestAnimationFrame(() => {
        raf = 0
        const r = el.getBoundingClientRect()
        el.style.setProperty('--mx', (((e.clientX - r.left) / r.width) * 2 - 1).toFixed(3))
        el.style.setProperty('--my', (((e.clientY - r.top) / r.height) * 2 - 1).toFixed(3))
      })
    }
    const leave = () => { el.style.setProperty('--mx', 0); el.style.setProperty('--my', 0) }
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerleave', leave)
    return () => { cancelAnimationFrame(raf); el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', leave) }
  }, [ref])
}

export function GlossVisual() {
  return <div className="static gloss"><Mark /></div>
}

export function PosterVisual() {
  const ref = useRef(null)
  usePointerVars(ref)
  return (
    <div className="poster" ref={ref}>
      <div className="static poster-art">
        <svg width="0" height="0" aria-hidden="true">
          <defs>
            <pattern id="dots" width="0.09" height="0.09" patternUnits="userSpaceOnUse">
              <circle cx="0.045" cy="0.045" r="0.034" fill="#fff" />
            </pattern>
            <mask id="halftone"><rect x="-1" y="-1" width="6" height="5" fill="url(#dots)" /></mask>
          </defs>
        </svg>
        <Mark className="ink ink-yellow" />
        <Mark className="ink ink-blue" />
        <Mark className="ink ink-pink" />
      </div>
      <p className="poster-caption">Move your pointer over the print to shift the ink layers.</p>
    </div>
  )
}

const SLIDERS = [
  { key: 'hue', label: 'Hue', min: -180, max: 180, step: 1, unit: '°' },
  { key: 'contrast', label: 'Contrast', min: 0.5, max: 1.5, step: 0.01 },
  { key: 'exposure', label: 'Exposure', min: 0.5, max: 1.5, step: 0.01 },
  { key: 'blend', label: 'Layer spread', min: 0, max: 1, step: 0.01 },
]

export function EditorVisual() {
  const ref = useRef(null)
  const [values, setValues] = useState(() => ({ ...grade }))
  const [playhead, setPlayhead] = useState(30)

  const set = (key, v) => {
    setGrade(key, v)
    ref.current.closest('.chapter').style.setProperty(`--${key}`, v)
    setValues((s) => ({ ...s, [key]: v }))
  }

  return (
    <div className="editor" ref={ref}>
      <div className="static editor-art">
        {[0, 1, 2, 3].map((i) => <Mark key={i} className="layer" fill={`hsl(${230 + i * 40} 80% 62%)`} />)}
      </div>
      <div className="panel">
        <p className="panel-title">Adjustments</p>
        {SLIDERS.map((s) => (
          <label key={s.key} className="slider">
            <span>{s.label}</span>
            <output>{s.key === 'hue' ? `${values[s.key]}°` : Number(values[s.key]).toFixed(2)}</output>
            <input type="range" aria-label={s.label} min={s.min} max={s.max} step={s.step} value={values[s.key]}
              onChange={(e) => set(s.key, Number(e.target.value))} />
          </label>
        ))}
        <label className="clips">
          <span>Timeline</span>
          <output>{`00:${String(Math.round(playhead / 4)).padStart(2, '0')}`}</output>
          <input type="range" min="0" max="100" value={playhead} onChange={(e) => setPlayhead(Number(e.target.value))}
            aria-hidden="true" tabIndex={-1} />
        </label>
      </div>
    </div>
  )
}

const KEYS = [0, 0.33, 0.66, 1]

// A Fusion-style viewport: browser panel with the real parts, and a timeline that explodes the assembly.
export function ViewportVisual() {
  const ref = useRef(null)
  const [frame, setFrame] = useState(0)
  const [hidden, setHidden] = useState({})

  const scrub = (v) => {
    setTimelineFrame(v)
    setFrame(v)
    ref.current.style.setProperty('--frame', v)
    ref.current.classList.add('scrubbing')
  }
  const toggle = (node) => {
    const next = !hidden[node]
    setPartHidden(node, next)
    setHidden((h) => ({ ...h, [node]: next }))
  }

  return (
    <div className="viewport" ref={ref}>
      <div className="viewport-bar"><span>{model3d.name} – {model3d.revision}</span><span>Shaded with visible edges</span></div>
      <div className="viewport-body">
        <ul className="browser" aria-label={`${model3d.name} parts`} onMouseLeave={() => setPartHover(null)}>
          {model3d.parts.map((p) => (
            <li key={p.node} onMouseEnter={() => setPartHover(p.node)}>
              <button type="button" className="eye" aria-pressed={!hidden[p.node]} aria-label={`Show ${p.label}`}
                onClick={() => toggle(p.node)} onFocus={() => setPartHover(p.node)} onBlur={() => setPartHover(null)}>
                <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
                  <path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6S2 12 2 12z" />
                  {hidden[p.node] ? <path d="M4 4l16 16" /> : <circle cx="12" cy="12" r="2.6" />}
                </svg>
              </button>
              <span className={hidden[p.node] ? 'off' : undefined}>{p.label}</span>
            </li>
          ))}
        </ul>
        <div className="static viewport-art" data-anchor>
          <div className="floor" />
          <Mark className="turn" />
        </div>
      </div>
      <svg className="gizmo" viewBox="-24 -24 48 48" aria-hidden="true">
        <line x1="0" y1="0" x2="18" y2="6" stroke="#ff3352" /><circle cx="18" cy="6" r="5" fill="#ff3352" />
        <line x1="0" y1="0" x2="0" y2="-19" stroke="#8bdc00" /><circle cx="0" cy="-19" r="5" fill="#8bdc00" />
        <line x1="0" y1="0" x2="-14" y2="10" stroke="#2890ff" /><circle cx="-14" cy="10" r="5" fill="#2890ff" />
      </svg>
      <label className="keys">
        <span className="keys-label">Explode</span>
        <span className="keys-track" aria-hidden="true">
          {KEYS.map((k) => <i key={k} style={{ left: `${k * 100}%` }} />)}
        </span>
        <input type="range" min="0" max="1" step="0.005" value={frame} aria-label="Explode the assembly"
          aria-valuetext={`${Math.round(frame * 100)}% apart`} onChange={(e) => scrub(Number(e.target.value))} />
        <output aria-hidden="true">{Math.round(frame * 120)}</output>
      </label>
    </div>
  )
}

// Real code: this is how src/scene/Scene.jsx builds the object.
const CODE = `const v = ([x, y]) => new Vector2(x, y)
const shape = (pts) => new Shape(pts.map(v))

const a = shape(A)
a.holes.push(new Path(A_HOLE.map(v)))

const geometry = new ExtrudeGeometry(
  [shape(L), a],
  { depth: 0.8, bevelEnabled: true,
    bevelSize: 0.06, bevelThickness: 0.08 },
)
geometry.center()

<mesh geometry={geometry}>
  <meshPhysicalMaterial clearcoat={1}
    iridescence={1} metalness={1} />
</mesh>`

export function CodeVisual() {
  return (
    <div className="code">
      <div className="code-bar"><span>Scene.jsx</span></div>
      <pre className="reveal type"><code>
        {CODE.split('\n').map((line, i) => (
          <span key={i} style={{ '--i': i, '--n': Math.max(line.length, 1) }}>{line || ' '}{'\n'}</span>
        ))}
      </code></pre>
      <div className="static code-art"><Mark className="wire" /></div>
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
