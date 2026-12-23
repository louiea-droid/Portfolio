// The 3D band's background: a CAD-style dot grid. Dots near the cursor glow apricot and push
// outward, with a soft spotlight; they ease back when it leaves. Draws only while something moves.
// Reduced motion: a still grid.
import { useEffect, useRef } from 'react'

const GAP = 28 // grid spacing, px
const R = 170 // reach of the cursor, px
const PUSH = 22 // how far the nearest dots move, px

export default function Field() {
  const ref = useRef(null)

  useEffect(() => {
    const c = ref.current
    const g = c.getContext('2d')
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    let w = 0, h = 0, dpr = 1, raf = 0, mx = -1e4, my = -1e4, cx = -1e4, cy = -1e4
    let pts = []

    function draw() {
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
      g.clearRect(0, 0, w, h)
      if (mx > -1e3) {
        const s = g.createRadialGradient(mx, my, 0, mx, my, R * 1.8)
        s.addColorStop(0, 'rgba(242,184,128,0.12)')
        s.addColorStop(1, 'rgba(242,184,128,0)')
        g.fillStyle = s
        g.fillRect(0, 0, w, h)
      }
      let moving = false
      for (const p of pts) {
        const dx = p.x - mx, dy = p.y - my
        const d = Math.hypot(dx, dy) || 1
        const f = d < R ? (1 - d / R) ** 2 : 0
        const tx = (dx / d) * f * PUSH, ty = (dy / d) * f * PUSH
        p.ox += (tx - p.ox) * 0.14
        p.oy += (ty - p.oy) * 0.14
        if (Math.abs(tx - p.ox) > 0.05 || Math.abs(ty - p.oy) > 0.05) moving = true
        const r = 1 + f * 2.4
        g.fillStyle = f > 0.01 ? `rgba(242,184,128,${0.3 + f * 0.7})` : 'rgba(236,238,243,0.14)'
        g.fillRect(p.x + p.ox - r, p.y + p.oy - r, r * 2, r * 2)
      }
      return moving
    }

    const loop = () => { raf = draw() ? requestAnimationFrame(loop) : 0 }
    const kick = () => { if (!raf) raf = requestAnimationFrame(loop) }

    function size() {
      dpr = Math.min(devicePixelRatio || 1, 2)
      w = c.clientWidth
      h = c.clientHeight
      c.width = Math.round(w * dpr)
      c.height = Math.round(h * dpr)
      pts = []
      for (let y = GAP / 2; y < h; y += GAP) for (let x = (w % GAP) / 2; x < w; x += GAP) pts.push({ x, y, ox: 0, oy: 0 })
      draw()
    }

    // The canvas ignores the pointer (the text sits on top), so track it on the window.
    function aim() {
      const b = c.getBoundingClientRect()
      const inside = cy >= b.top && cy <= b.bottom && cx >= b.left && cx <= b.right
      const nx = inside ? cx - b.left : -1e4, ny = inside ? cy - b.top : -1e4
      if (nx === mx && ny === my && !inside) return
      mx = nx; my = ny
      kick()
    }
    const move = (e) => { cx = e.clientX; cy = e.clientY; aim() }
    const out = () => { cx = cy = -1e4; aim() }

    const ro = new ResizeObserver(size)
    ro.observe(c)
    if (!reduce) {
      addEventListener('pointermove', move, { passive: true })
      addEventListener('scroll', aim, { passive: true })
      document.documentElement.addEventListener('pointerleave', out)
    }
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      removeEventListener('pointermove', move)
      removeEventListener('scroll', aim)
      document.documentElement.removeEventListener('pointerleave', out)
    }
  }, [])

  return <canvas className="f-field" ref={ref} aria-hidden="true" />
}
