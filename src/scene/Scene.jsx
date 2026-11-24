// The 3D stage: one LA monogram that follows native scroll through the chapters.
// Every chapter form is weighted by a State key (see progress.js), so neighbours blend smoothly.
import { Suspense, useCallback, useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber'
import {
  Box3, CanvasTexture, Color, EdgesGeometry, LineBasicMaterial, MeshStandardMaterial, Vector3, ExtrudeGeometry, Path, PMREMGenerator, Shape, SRGBColorSpace, Vector2,
} from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { CHAPTERS, chapterProgress, idles, mixState, place, settled, stateAt, STATES } from './progress.js'
import { L, A, A_HOLE } from './monogram.js'
import { assembly, grade, timeline } from './controls.js'
import { model3d, projects } from '../content.js'

const media = (q) => matchMedia(q).matches
const TAU = Math.PI * 2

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
      onCreated={({ gl }) => {
        // If the GPU drops the context, fall back to the CSS art until it comes back.
        const root = document.documentElement.classList
        root.add('webgl')
        gl.domElement.addEventListener('webglcontextlost', () => root.remove('webgl'))
        gl.domElement.addEventListener('webglcontextrestored', () => root.add('webgl'))
      }}
    >
      <Environment />
      <Monogram input={input} narrow={narrow} reduced={reduced} />
    </Canvas>
  )
}

// Soft studio reflections for the glossy material. Created and disposed in the same
// effect so StrictMode's mount/unmount/mount in dev can't leave a disposed texture bound.
function Environment() {
  const get = useThree((s) => s.get)
  useEffect(() => {
    const { gl, scene, invalidate } = get()
    const pmrem = new PMREMGenerator(gl)
    const room = new RoomEnvironment()
    const texture = pmrem.fromScene(room, 0.04).texture
    pmrem.dispose()
    room.dispose()
    scene.environment = texture
    invalidate()
    return () => { scene.environment = null; texture.dispose() }
  }, [get])
  return null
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
    return { geometry, edges: new EdgesGeometry(geometry, 30), detail: new EdgesGeometry(geometry, 12) }
  }, [])
}

// Re-measure chapters when the layout changes (fonts, images, resize, rotation):
// each section's offset, and the horizontal centre of its .visual (in -1..1) so the
// object lines up with the chapter's art slot whatever the layout does.
function useChapters() {
  const tops = useRef([])
  const states = useRef(STATES)
  const invalidate = useThree((s) => s.invalidate)
  useEffect(() => {
    const measure = () => {
      tops.current = CHAPTERS.map((id) => document.getElementById(id)?.offsetTop ?? 0)
      states.current = STATES.map((st, i) => {
        const section = document.getElementById(CHAPTERS[i])
        // A chapter can mark a precise slot with [data-anchor]; then y is measured too
        // (offset from the section centre, i.e. where it sits when the section is centred).
        const anchor = section?.querySelector('[data-anchor]')
        const r = (anchor ?? section?.querySelector('.visual'))?.getBoundingClientRect()
        if (!r) return st
        const out = { ...st, x: ((r.left + r.width / 2) / innerWidth) * 2 - 1 }
        if (anchor) {
          const sr = section.getBoundingClientRect()
          out.y = (-((r.top + r.height / 2) - (sr.top + sr.height / 2)) / innerHeight) * 4
        }
        return out
      })
      invalidate()
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(document.body)
    const wake = () => invalidate()
    addEventListener('scroll', wake, { passive: true })
    addEventListener('pointermove', wake, { passive: true })
    addEventListener('input', wake)
    for (const type of ['click', 'focusin', 'focusout']) addEventListener(type, wake)
    return () => {
      for (const type of ['click', 'focusin', 'focusout']) removeEventListener(type, wake)
      ro.disconnect()
      removeEventListener('scroll', wake)
      removeEventListener('pointermove', wake)
      removeEventListener('input', wake)
    }
  }, [invalidate])
  return { tops, states }
}

/* ---------- Shaders ---------- */

// Flat print ink; optional screen-space halftone dots.
const inkShader = (color, dots) => ({
  uniforms: { uColor: { value: new Color(color) }, uOpacity: { value: 0 }, uDots: { value: dots ? 1 : 0 } },
  vertexShader: 'void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `
    uniform vec3 uColor; uniform float uOpacity; uniform float uDots;
    void main() {
      if (uDots > 0.5) { vec2 c = mod(gl_FragCoord.xy, 7.0) - 3.5; if (length(c) > 2.7) discard; }
      gl_FragColor = vec4(uColor, uOpacity);
      #include <colorspace_fragment>
    }`,
})

// A translucent layer with the photo chapter's grade (hue, contrast, exposure) applied.
const layerShader = (color) => ({
  uniforms: {
    uColor: { value: new Color(color) }, uOpacity: { value: 0 },
    uHue: { value: 0 }, uContrast: { value: 1 }, uExposure: { value: 1 },
  },
  vertexShader: `
    varying vec3 vN;
    void main() { vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `
    uniform vec3 uColor; uniform float uOpacity, uHue, uContrast, uExposure;
    varying vec3 vN;
    vec3 hueRotate(vec3 c, float a) {
      const mat3 toYIQ = mat3(0.299, 0.596, 0.211, 0.587, -0.274, -0.523, 0.114, -0.322, 0.312);
      const mat3 toRGB = mat3(1.0, 1.0, 1.0, 0.956, -0.272, -1.106, 0.621, -0.647, 1.703);
      vec3 yiq = toYIQ * c;
      float h = atan(yiq.z, yiq.y) + a, ch = length(yiq.yz);
      return toRGB * vec3(yiq.x, ch * cos(h), ch * sin(h));
    }
    void main() {
      float light = 0.55 + 0.45 * max(dot(normalize(vN), normalize(vec3(0.4, 0.6, 1.0))), 0.0);
      vec3 c = hueRotate(uColor * light, uHue);
      c = ((c - 0.5) * uContrast + 0.5) * uExposure;
      gl_FragColor = vec4(clamp(c, 0.0, 1.0), uOpacity);
      #include <colorspace_fragment>
    }`,
})

/* ---------- Pieces ---------- */

// "{}" glyphs that drift around the wireframe.
function useGlyphTexture() {
  return useMemo(() => {
    const c = document.createElement('canvas')
    c.width = c.height = 64
    const ctx = c.getContext('2d')
    ctx.fillStyle = '#fff'
    ctx.font = '600 40px ui-monospace, monospace'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('{}', 32, 34)
    const t = new CanvasTexture(c)
    t.colorSpace = SRGBColorSpace
    return t
  }, [])
}

// Screen of the device in the UI chapter: the case studies, drawn to a texture.
// The monogram itself sits in the header bar as the app icon (see Monogram).
function useScreenTexture(narrow) {
  return useMemo(() => {
    const w = narrow ? 360 : 800, h = narrow ? 720 : 520
    const c = document.createElement('canvas')
    c.width = w; c.height = h
    const ctx = c.getContext('2d')
    const display = '"Bricolage Grotesque", system-ui, sans-serif'
    const body = 'Geist, system-ui, sans-serif'
    const wrap = (text, x, y, max, lh) => {
      let line = ''
      for (const word of text.split(' ')) {
        if (ctx.measureText(line + word).width > max && line) { ctx.fillText(line.trim(), x, y); y += lh; line = '' }
        line += word + ' '
      }
      ctx.fillText(line.trim(), x, y)
      return y + lh
    }
    const draw = () => {
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#3d4bb8'; ctx.fillRect(0, 0, w, 64)
    ctx.fillStyle = '#ffffff'; ctx.font = `600 20px ${body}`; ctx.fillText('Case studies', narrow ? 96 : 120, 40)
    let y = 104
    for (const p of projects.filter((q) => q.chapter === 'ui')) {
      ctx.fillStyle = '#555a7a'; ctx.font = `500 18px ${body}`; ctx.fillText(`${p.name}, ${p.year}`, 32, y)
      ctx.fillStyle = '#1b1f27'; ctx.font = `700 ${narrow ? 30 : 38}px ${display}`
      y = wrap(p.title, 32, y + 46, w - 64, narrow ? 34 : 42)
      ctx.fillStyle = '#555a7a'; ctx.font = `400 20px ${body}`
      y = wrap(p.details, 32, y + 6, w - 64, 30) + 12
      ctx.fillStyle = '#3d4bb8'; ctx.beginPath(); ctx.roundRect(32, y, 180, 44, 22); ctx.fill()
      ctx.fillStyle = '#ffffff'; ctx.font = `600 18px ${body}`; ctx.fillText('Open case study', 52, y + 28)
      y += 84
    }
    }
    draw()
    const t = new CanvasTexture(c)
    t.colorSpace = SRGBColorSpace
    t.anisotropy = 4
    // Web fonts may land after the scene; redraw once they have (the next scroll renders it).
    document.fonts?.ready.then(() => { draw(); t.needsUpdate = true })
    return t
  }, [narrow])
}

function useSlab(narrow) {
  return useMemo(() => {
    const w = narrow ? 1.9 : 4.6, h = narrow ? 3.7 : 3, r = narrow ? 0.28 : 0.22
    const s = new Shape()
    s.moveTo(-w / 2 + r, -h / 2)
    s.lineTo(w / 2 - r, -h / 2); s.absarc(w / 2 - r, -h / 2 + r, r, -Math.PI / 2, 0)
    s.lineTo(w / 2, h / 2 - r); s.absarc(w / 2 - r, h / 2 - r, r, 0, Math.PI / 2)
    s.lineTo(-w / 2 + r, h / 2); s.absarc(-w / 2 + r, h / 2 - r, r, Math.PI / 2, Math.PI)
    s.lineTo(-w / 2, -h / 2 + r); s.absarc(-w / 2 + r, -h / 2 + r, r, Math.PI, Math.PI * 1.5)
    const geometry = new ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 3 })
    geometry.translate(0, 0, -0.2)
    return { geometry, w, h }
  }, [narrow])
}

/* ---------- The object ---------- */

const LAYER_COLORS = ['#6c7bff', '#a66cff', '#ff6cc7', '#ff9a6c']

function Monogram({ input, narrow, reduced }) {
  const { geometry, edges, detail } = useGeometry()
  const glyphs = useGlyphTexture()
  const screen = useScreenTexture(narrow)
  const slab = useSlab(narrow)

  // Free GPU memory when the scene unmounts (R3F doesn't dispose objects passed as props).
  useEffect(() => () => { geometry.dispose(); edges.dispose(); detail.dispose() }, [geometry, edges, detail])
  useEffect(() => () => glyphs.dispose(), [glyphs])
  useEffect(() => () => screen.dispose(), [screen])
  useEffect(() => () => slab.geometry.dispose(), [slab])
  const { tops, states } = useChapters()

  const layerCount = narrow ? 2 : 4
  const inks = useMemo(() => [inkShader('#ffe800', false), inkShader('#ff48b0', false), inkShader('#0078bf', true)], [])
  const layers = useMemo(() => LAYER_COLORS.slice(0, layerCount).map(layerShader), [layerCount])

  // Glyph points: a sample of the mesh's vertices.
  const glyphBase = useMemo(() => {
    const src = geometry.attributes.position.array
    const out = []
    for (let i = 0; i < src.length && out.length < 180; i += 3 * 37) out.push(src[i], src[i + 1], src[i + 2])
    return new Float32Array(out)
  }, [geometry])
  const glyphPos = useMemo(() => glyphBase.slice(), [glyphBase])

  const outer = useRef(), inner = useRef(), light = useRef()
  const solid = useRef(), clay = useRef(), outline = useRef(), wire = useRef(), wireFill = useRef(), points = useRef()
  const inkMeshes = useRef([]), layerMeshes = useRef([])
  const grid = useRef(), device = useRef(), deviceScreen = useRef()

  const cur = useRef({ ...STATES[0] })
  const look = useRef({ x: 0, y: 0, spin: 0, used: 0, turn: 0, explode: 0 })
  // Read by <Device> each frame; written only here.
  const pose = useRef({ viewport: 0, rotY: 0, tilt: 0, explode: 0 })
  const deviceReady = useRef(false)
  const onDeviceReady = useCallback(() => { deviceReady.current = true }, [])
  const clock = useRef(0)

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05)
    clock.current += dt
    const time = clock.current
    const { index, t } = chapterProgress(tops.current, scrollY, innerHeight)
    const target = stateAt(index, t, states.current)
    const k = reduced ? 1 - Math.exp(-dt * 10) : 1 - Math.exp(-dt * 5)
    const s = (cur.current = mixState(cur.current, target, k))

    // Placement: beside the text on wide screens, above it on narrow ones.
    const { width } = state.viewport
    // Placement follows the CSS layout (stacked at <= 720px); pointer type only sets the cost tier.
    const stacked = state.size.width <= 720
    const unit = stacked ? Math.min(0.5, width / 5.6) : Math.min(0.68, width / 14)
    const [px, py] = place(s, state.viewport, stacked)
    outer.current.position.set(px, py, 0)
    outer.current.scale.setScalar(s.scale * unit)

    // Pointer, drag spin, idle motion.
    const p = input.current, l = look.current
    const follow = reduced ? 0 : 1
    l.x += (p.x * 0.45 * follow - l.x) * k
    l.y += (-p.y * 0.3 * follow - l.y) * k
    l.spin += p.spin - l.used
    l.used = p.spin
    l.spin *= 1 - Math.min(1, dt * 1.5)
    // Turntable only while in the 3D chapter; it unwinds as the chapter fades.
    if (!reduced && s.viewport > 0.01) l.turn = (l.turn + dt * 0.6) % TAU
    else l.turn = 0
    const float = reduced ? 0 : Math.sin(time * 0.9) * 0.06 * s.gloss

    // 3D chapter: the timeline explodes the assembly (eased); the turntable keeps going.
    const scrub = timeline.frame ?? 0
    l.explode += (scrub - l.explode) * Math.min(1, k * 2)
    const rotY = s.rotY + l.x + l.spin + l.turn * s.viewport
    pose.current = { viewport: s.viewport, rotY: l.x + l.spin + l.turn, tilt: l.y, explode: l.explode * s.viewport }
    const flat = 1 - s.halftone

    inner.current.rotation.set((0.12 + l.y) * flat, rotY * flat, -0.04 * flat)
    inner.current.scale.set(1, 1, 1 - 0.92 * s.halftone)
    inner.current.scale.multiplyScalar(1 - 0.92 * s.device)
    // UI chapter: the monogram becomes the app icon in the screen's header bar.
    inner.current.position.set(-s.device * slab.w * 0.4, float + s.device * slab.h * 0.405, s.device * 0.3)

    light.current.position.set(p.x * 6 * follow, p.y * 4 * follow + 3, 6)

    // Fades: the glossy solid gives way to each chapter's form.
    const vis = (obj, o) => { obj.visible = o > 0.004; return o }
    const solidOp = 1 - Math.max(s.halftone, s.layers, s.viewport, s.wire)
    solid.current.material.opacity = vis(solid.current, solidOp)
    solid.current.material.transparent = solidOp < 0.999
    // 3D chapter: the clay monogram is only a stand-in until the real model has loaded.
    const clayOp = deviceReady.current ? 0 : s.viewport
    clay.current.material.opacity = vis(clay.current, clayOp)
    outline.current.material.opacity = vis(outline.current, clayOp)
    // Once the model is in, it brings its own floor grid (tilted with it).
    grid.current.material.opacity = vis(grid.current, deviceReady.current ? 0 : s.viewport * 0.5)

    // Graphic: misregistered print inks; the pointer shifts them.
    const mx = p.x * follow, my = p.y * follow
    const shifts = [[-0.16 - mx * 0.08, 0.12 - my * 0.08], [0.14 + mx * 0.1, -0.1 + my * 0.08], [0, 0]]
    // A mesh can exist for a frame before its shader material is attached (e.g. while a Suspense
    // boundary resolves); skip until it has uniforms.
    inkMeshes.current.forEach((m, i) => {
      if (!m?.material?.uniforms) return
      m.material.uniforms.uOpacity.value = vis(m, s.halftone * (i === 1 ? 0.9 : 1))
      m.position.set(shifts[i][0] * s.halftone, shifts[i][1] * s.halftone, i * 0.01)
    })

    // Photo: layers pulled apart in depth, graded by the sliders.
    const spread = s.layers * (0.35 + grade.blend * 0.9)
    layerMeshes.current.forEach((m, i) => {
      if (!m?.material?.uniforms) return
      const u = m.material.uniforms
      u.uOpacity.value = vis(m, s.layers * 0.62)
      u.uHue.value = (grade.hue * Math.PI) / 180
      u.uContrast.value = grade.contrast
      u.uExposure.value = grade.exposure
      const o = i - (layerCount - 1) / 2
      m.position.set(o * 0.06 * s.layers, 0, o * spread)
    })

    // Web: the triangle mesh as a wireframe, with drifting glyphs.
    wire.current.material.opacity = vis(wire.current, s.wire)
    wireFill.current.material.opacity = vis(wireFill.current, s.wire * 0.14)
    points.current.material.opacity = vis(points.current, narrow ? 0 : s.wire)
    if (points.current.visible && !reduced) {
      const pos = points.current.geometry.attributes.position
      for (let i = 0; i < pos.array.length; i += 3) pos.array[i + 2] = glyphBase[i + 2] + Math.sin(time * 1.6 + i) * 0.35
      pos.needsUpdate = true
    }

    // UI: a device slab with the case studies on screen.
    device.current.scale.setScalar(Math.max(0.001, s.device))
    deviceScreen.current.scale.set((slab.w - 0.18) * Math.max(0.001, s.device), (slab.h - 0.18) * Math.max(0.001, s.device), 1)
    device.current.visible = deviceScreen.current.visible = s.device > 0.004
    deviceScreen.current.material.opacity = s.device

    // Keep rendering while easing or while something idles.
    const aiming = Math.abs(p.x * 0.45 * follow - l.x) > 0.001 || Math.abs(-p.y * 0.3 * follow - l.y) > 0.001
    const scrubbing = Math.abs(scrub - l.explode) > 0.001
    if (!settled(target, s) || idles(s, reduced) || aiming || scrubbing || Math.abs(l.spin) > 0.001) state.invalidate()
  })

  return (
    <>
      <ambientLight intensity={0.25} />
      <directionalLight ref={light} intensity={2.4} />
      <pointLight position={[-5, 2, 3]} intensity={30} color="#ff48b0" />
      <pointLight position={[5, -3, 2]} intensity={24} color="#5be0c4" />

      <group ref={outer}>
        <gridHelper ref={grid} args={[2.8, 8, '#f29b38', '#5a5a5a']} position={[0, -1.25, 0]}
          material-transparent material-depthWrite={false} />

        <Suspense fallback={null}>
          <Device pose={pose} onReady={onDeviceReady} />
        </Suspense>

        <group ref={device}>
          <mesh geometry={slab.geometry}>
            <meshPhysicalMaterial color="#1b1f27" metalness={0.6} roughness={0.3} clearcoat={1} />
          </mesh>
        </group>
        <mesh ref={deviceScreen} position={[0, 0, 0.02]}>
          <planeGeometry />
          <meshBasicMaterial map={screen} transparent toneMapped={false} />
        </mesh>

        <group ref={inner}>
          <mesh ref={solid} geometry={geometry}>
            <meshPhysicalMaterial
              color="#c4bfff" metalness={1} roughness={0.22} envMapIntensity={0.9}
              clearcoat={1} clearcoatRoughness={0.08}
              iridescence={1} iridescenceIOR={1.4} iridescenceThicknessMinimum={200} iridescenceThicknessMaximum={700}
            />
          </mesh>
          <mesh ref={clay} geometry={geometry}>
            <meshStandardMaterial color="#b9b9b9" roughness={0.55} metalness={0} transparent />
          </mesh>
          <lineSegments ref={outline} geometry={edges}>
            <lineBasicMaterial color="#f29b38" transparent />
          </lineSegments>
          <lineSegments ref={wire} geometry={detail}>
            <lineBasicMaterial color="#5be0c4" transparent />
          </lineSegments>
          <mesh ref={wireFill} geometry={geometry}>
            <meshBasicMaterial color="#5be0c4" wireframe transparent depthWrite={false} />
          </mesh>
          <points ref={points}>
            <bufferGeometry>
              <bufferAttribute attach="attributes-position" args={[glyphPos, 3]} />
            </bufferGeometry>
            <pointsMaterial map={glyphs} color="#5be0c4" size={0.28} transparent depthWrite={false} />
          </points>
          {inks.map((sh, i) => (
            <mesh key={i} geometry={geometry} renderOrder={10 + i} ref={(m) => { if (m) inkMeshes.current[i] = m }}>
              <shaderMaterial args={[sh]} transparent depthTest={false} depthWrite={false} />
            </mesh>
          ))}
          {layers.map((sh, i) => (
            <mesh key={i} geometry={geometry} renderOrder={20 + i} ref={(m) => { if (m) layerMeshes.current[i] = m }}>
              <shaderMaterial args={[sh]} transparent depthWrite={false} />
            </mesh>
          ))}
        </group>
      </group>
    </>
  )
}

/* ---------- The 3D chapter's real model (FLOSR, from Fusion 360) ---------- */

const SELECT = new Color('#0696d7') // Fusion's selection blue
// GLTFLoader sanitizes node names (spaces -> underscores); match the content.js names loosely.
const sameName = (a, b) => a.replace(/[s_]+/g, ' ').trim().toLowerCase() === b.replace(/[s_]+/g, ' ').trim().toLowerCase()
const EDGE = new Color('#1d1d1f')

function Device({ pose, onReady }) {
  const gltf = useLoader(GLTFLoader, model3d.file)
  const invalidate = useThree((s) => s.invalidate)

  // One entry per part (top-level node). Quantized meshes carry their dequantizing transform in
  // the node, so each mesh keeps its world matrix. Explode direction: assembly centre -> part centre.
  const parts = useMemo(() => {
    const root = gltf.scene
    root.updateMatrixWorld(true)
    return root.children.map((node) => {
      const meshes = []
      node.traverse((o) => {
        if (o.isMesh) meshes.push({ geometry: o.geometry, edges: new EdgesGeometry(o.geometry, 25), matrix: o.matrixWorld.clone() })
      })
      const centre = new Box3().setFromObject(node).getCenter(new Vector3())
      const body = /body/i.test(node.name)
      return {
        name: model3d.parts.find((p) => sameName(p.node, node.name))?.node ?? node.name,
        meshes,
        dir: body ? new Vector3() : centre.clone().setX(centre.x * 0.3).normalize(),
        base: new Color(body ? '#bdbaae' : '#b3ae9d'),
        material: new MeshStandardMaterial({ roughness: 0.7, metalness: 0, envMapIntensity: 0.45, transparent: true }),
        line: new LineBasicMaterial({ color: EDGE, transparent: true }),
        fade: { value: 1 },
      }
    })
  }, [gltf])

  useEffect(() => () => parts.forEach((p) => {
    p.material.dispose(); p.line.dispose(); p.meshes.forEach((m) => m.edges.dispose())
  }), [parts])
  useEffect(() => { onReady(); invalidate() }, [onReady, invalidate])

  const root = useRef(), floor = useRef(), groups = useRef([])

  useFrame((state, delta) => {
    const p = pose.current
    root.current.visible = p.viewport > 0.004
    if (!root.current.visible) return
    root.current.rotation.set(0.38 + p.tilt * 0.5, -0.9 + p.rotY, 0)
    floor.current.material.opacity = 0.45 * p.viewport
    let easing = false
    parts.forEach((part, i) => {
      const g = groups.current[i]
      if (!g) return
      g.position.copy(part.dir).multiplyScalar(p.explode * 0.4)
      // Hidden parts fade out; the hovered part takes the selection colour.
      const target = assembly.hidden[part.name] ? 0 : 1
      const fade = part.fade
      fade.value += (target - fade.value) * Math.min(1, delta * 10)
      if (Math.abs(target - fade.value) > 0.002) easing = true
      g.visible = fade.value > 0.01
      const hover = assembly.hover === part.name
      part.material.opacity = fade.value * p.viewport
      part.material.color.copy(part.base).lerp(SELECT, hover ? 0.55 : 0)
      part.line.color.copy(hover ? SELECT : EDGE)
      part.line.opacity = 0.75 * fade.value * p.viewport
    })
    if (easing) state.invalidate()
  })

  return (
    <group ref={root} scale={1.75}>
      <gridHelper ref={floor} args={[2.4, 12, '#f29b38', '#6a6a6a']} position={[0, -0.24, 0]}
        material-transparent material-depthWrite={false} />
      {parts.map((part, i) => (
        <group key={part.name} ref={(g) => { if (g) groups.current[i] = g }}>
          {part.meshes.map((m, j) => (
            <group key={j} matrix={m.matrix} matrixAutoUpdate={false}>
              <mesh geometry={m.geometry} material={part.material} />
              <lineSegments geometry={m.edges} material={part.line} />
            </group>
          ))}
        </group>
      ))}
    </group>
  )
}
