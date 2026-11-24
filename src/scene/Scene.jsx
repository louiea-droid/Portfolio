// The 3D stage: one LA monogram that follows native scroll through the chapters.
import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { ExtrudeGeometry, Path, PMREMGenerator, Shape, Vector2 } from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { CHAPTERS, chapterProgress, mixState, stateAt, STATES } from './progress.js'
import { L, A, A_HOLE } from './monogram.js'

const media = (q) => matchMedia(q).matches

export default function Scene({ input }) {
  const narrow = media('(max-width: 720px), (pointer: coarse)')
  const reduced = media('(prefers-reduced-motion: reduce)')
  return (
    <Canvas
      className="stage"
      style={{ position: 'fixed', inset: 0, zIndex: 1, pointerEvents: 'none' }}
      dpr={[1, narrow ? 1.5 : 2]}
      frameloop="demand"
      camera={{ position: [0, 0, 9], fov: 35 }}
      gl={{ antialias: !narrow, alpha: true, powerPreference: 'high-performance' }}
      onCreated={() => document.documentElement.classList.add('webgl')}
    >
      <Environment />
      <Monogram input={input} narrow={narrow} reduced={reduced} />
    </Canvas>
  )
}

// Soft studio reflections for the glossy material.
function Environment() {
  const gl = useThree((s) => s.gl)
  const env = useMemo(() => {
    const pmrem = new PMREMGenerator(gl)
    const texture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    pmrem.dispose()
    return texture
  }, [gl])
  useEffect(() => () => env.dispose(), [env])
  return <primitive object={env} attach="environment" />
}

function useGeometry() {
  return useMemo(() => {
    const v = ([x, y]) => new Vector2(x, y)
    const shape = (pts) => new Shape(pts.map(v))
    const a = shape(A)
    a.holes.push(new Path(A_HOLE.map(v)))
    const geometry = new ExtrudeGeometry([shape(L), a], {
      depth: 0.8, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.08, bevelSegments: 4, curveSegments: 1,
    })
    geometry.center()
    return geometry
  }, [])
}

// Re-measure chapter offsets when the layout changes (fonts, images, resize, rotation).
function useChapterTops() {
  const tops = useRef([])
  const invalidate = useThree((s) => s.invalidate)
  useEffect(() => {
    const measure = () => {
      tops.current = CHAPTERS.map((id) => document.getElementById(id)?.offsetTop ?? 0)
      invalidate()
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(document.body)
    const wake = () => invalidate()
    addEventListener('scroll', wake, { passive: true })
    addEventListener('pointermove', wake, { passive: true })
    return () => { ro.disconnect(); removeEventListener('scroll', wake); removeEventListener('pointermove', wake) }
  }, [invalidate])
  return tops
}

function Monogram({ input, narrow, reduced }) {
  const geometry = useGeometry()
  const group = useRef()
  const mesh = useRef()
  const light = useRef()
  const tops = useChapterTops()
  const cur = useRef({ ...STATES[0] })
  const look = useRef({ x: 0, y: 0, spin: 0, used: 0 })
  const clock = useRef(0)

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05)
    clock.current += dt
    const { index, t } = chapterProgress(tops.current, scrollY, innerHeight)
    const target = stateAt(index, t)
    const k = reduced ? 1 - Math.exp(-dt * 10) : 1 - Math.exp(-dt * 5)
    const s = (cur.current = mixState(cur.current, target, k))

    // Where the object sits: beside the text on wide screens, above it on narrow ones.
    const { width, height } = state.viewport
    const x = narrow ? 0 : s.x * width * 0.135
    const y = narrow ? height * 0.18 : s.y * height * 0.25
    const scale = s.scale * (narrow ? Math.min(0.62, width / 4.4) : Math.min(0.68, width / 14))

    // Turn toward the pointer; drag adds spin that eases off.
    const p = input.current
    const l = look.current
    const follow = reduced ? 0 : 1
    l.x += ((p.x * 0.45 * follow) - l.x) * k
    l.y += ((-p.y * 0.3 * follow) - l.y) * k
    l.spin += p.spin - l.used
    l.used = p.spin
    l.spin *= 1 - Math.min(1, dt * 1.5)
    const float = reduced ? 0 : Math.sin(clock.current * 0.9) * 0.06 * s.gloss

    const g = group.current
    g.position.set(x, y + float, 0)
    g.scale.setScalar(scale)
    g.rotation.set(0.12 + l.y, s.rotY + l.x + l.spin, -0.04)

    light.current.position.set(p.x * 6, p.y * 4 + 3, 6)

    // Keep rendering until the pose settles, or while something idles (float, spin).
    const moving = Math.abs(target.x - s.x) + Math.abs(target.rotY - s.rotY) + Math.abs(target.scale - s.scale) > 0.001
    if (moving || Math.abs(l.spin) > 0.001 || float !== 0 || Math.abs(p.x * 0.45 * follow - l.x) > 0.001) state.invalidate()
  })

  return (
    <>
      <ambientLight intensity={0.25} />
      <directionalLight ref={light} intensity={2.4} color="#ffffff" />
      <pointLight position={[-5, 2, 3]} intensity={30} color="#ff48b0" />
      <pointLight position={[5, -3, 2]} intensity={24} color="#5be0c4" />
      <group ref={group}>
        <mesh ref={mesh} geometry={geometry}>
          <meshPhysicalMaterial
            color="#c4bfff" metalness={1} roughness={0.22} envMapIntensity={0.9}
            clearcoat={1} clearcoatRoughness={0.08}
            iridescence={1} iridescenceIOR={1.4} iridescenceThicknessRange={[200, 700]}
          />
        </mesh>
      </group>
    </>
  )
}
