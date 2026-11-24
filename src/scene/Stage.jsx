// Loads the 3D scene after first paint. Without WebGL, or if the chunk fails,
// nothing renders here and the CSS visuals in each chapter stay visible.
import { Component, Suspense, lazy, useEffect, useRef, useState } from 'react'

const Scene = lazy(() => import('./Scene.jsx'))

class Boundary extends Component {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch() { document.documentElement.classList.remove('webgl') }
  render() { return this.state.failed ? null : this.props.children }
}

function hasWebGL() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2')
    gl?.getExtension('WEBGL_lose_context')?.loseContext() // release the probe context
    return !!gl
  } catch { return false }
}

const DRAG_AREAS = '.chapter-intro .visual, .chapter-contact .visual'

export default function Stage() {
  const [ready, setReady] = useState(false)
  // Pointer in -1..1 viewport coords, plus total drag spin (the scene consumes the change). Read by the scene each frame.
  const input = useRef({ x: 0, y: 0, spin: 0, active: false })

  useEffect(() => {
    if (!hasWebGL()) return
    const idle = window.requestIdleCallback ?? ((cb) => setTimeout(cb, 200))
    const cancel = window.cancelIdleCallback ?? clearTimeout
    const id = idle(() => setReady(true))
    return () => cancel(id)
  }, [])

  useEffect(() => {
    const st = input.current
    let drag = null
    const move = (e) => {
      st.x = (e.clientX / innerWidth) * 2 - 1
      st.y = -((e.clientY / innerHeight) * 2 - 1)
      st.active = true
      if (drag !== null && e.buttons === 0) up() // released outside the window
      if (drag !== null) { st.spin += (e.clientX - drag) * 0.004; drag = e.clientX }
    }
    const down = (e) => {
      if (e.pointerType !== 'mouse' || !e.target.closest(DRAG_AREAS)) return
      drag = e.clientX
      document.documentElement.classList.add('dragging')
    }
    const up = () => { drag = null; document.documentElement.classList.remove('dragging') }
    addEventListener('pointermove', move, { passive: true })
    addEventListener('pointerdown', down)
    addEventListener('pointerup', up)
    addEventListener('pointercancel', up)
    addEventListener('blur', up)
    return () => {
      removeEventListener('pointermove', move)
      removeEventListener('pointerdown', down)
      removeEventListener('pointerup', up)
      removeEventListener('pointercancel', up)
      removeEventListener('blur', up)
    }
  }, [])

  if (!ready) return null
  return (
    <Boundary>
      <Suspense fallback={null}>
        <Scene input={input} />
      </Suspense>
    </Boundary>
  )
}
