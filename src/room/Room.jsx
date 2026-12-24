// The 3D room: the real FLOSR assembly, big, Fusion-style (shaded + edges), ported from the mockup.
// The tutorial sets focus (a part index, or -1 for the whole assembly) and explode (0 or 1).
// Drag to orbit. It renders only while active (the room is the current page).
import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'

const norm = (s) => s.toLowerCase().replace(/[^a-z]/g, '')

// model: a models3d entry. Pages remounts this (key) when the project changes.
export default function Room({ model, focus, explode, active }) {
  const host = useRef(null)
  const props = useRef({ focus, explode, active })
  const wake = useRef(() => {})
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    props.current = { focus, explode, active }
    wake.current()
  }, [focus, explode, active])

  useEffect(() => {
    const el = host.current
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    const coarse = matchMedia('(pointer: coarse)').matches
    const renderer = new THREE.WebGLRenderer({ antialias: !coarse, alpha: true })
    renderer.setPixelRatio(Math.min(devicePixelRatio, coarse ? 1.5 : 2))
    el.prepend(renderer.domElement)
    const scene = new THREE.Scene()
    const pmrem = new THREE.PMREMGenerator(renderer)
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    const camera = new THREE.PerspectiveCamera(32, 1, 0.01, 200)
    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.enableZoom = false // keep the wheel for turning pages
    controls.enablePan = false
    controls.autoRotate = !reduce
    controls.autoRotateSpeed = 0.6
    // A drag stops the turntable, and the camera leaves you be for 3 s after you let go.
    let dragging = false, released = -Infinity
    controls.addEventListener('start', () => { controls.autoRotate = false; dragging = true })
    controls.addEventListener('end', () => { dragging = false; released = performance.now() })

    const ORDER = (model.parts ?? []).map((p) => norm(p.node))
    const parts = []
    let loaded = false
    let size = 1
    const center = new THREE.Vector3()
    // Meshopt: models packed by scripts/compress-glb.mjs.
    new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).load(model.file, (gltf) => {
      const root = gltf.scene
      scene.add(root)
      root.updateMatrixWorld(true)
      const box = new THREE.Box3().setFromObject(root)
      box.getCenter(center)
      size = box.getSize(new THREE.Vector3()).length()
      const grid = new THREE.GridHelper(size * 6, 36, 0x4a5370, 0x283044)
      grid.position.set(center.x, box.min.y - size * 0.25, center.z)
      grid.material.transparent = true
      grid.material.opacity = 0.55
      scene.add(grid)
      // Find each part's node by name, in content.js order.
      root.traverse((o) => {
        const i = ORDER.indexOf(norm(o.name))
        if (i < 0 || parts[i]) return
        const pc = new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3())
        const dir = pc.clone().sub(center)
        if (dir.length() < size * 0.02) dir.set(0, 1, 0)
        const mats = []
        o.traverse((m) => {
          if (!m.isMesh) return
          m.material = new THREE.MeshStandardMaterial({ color: 0xd9dce4, metalness: 0.15, roughness: 0.42, transparent: true, emissive: 0x4b5bd6, emissiveIntensity: 0 })
          const edges = new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry, 25),
            new THREE.LineBasicMaterial({ color: 0x141924, transparent: true, opacity: 0.6 }))
          m.add(edges)
          mats.push(m.material, edges.material)
        })
        o.renderOrder = i
        parts[i] = { obj: o, base: o.position.clone(), dir: dir.normalize(), mats }
      })
      camera.position.copy(center).add(new THREE.Vector3(size * 1.1, size * 0.55, size * 1.5))
      controls.target.copy(center)
      loaded = true
      wake.current()
    }, undefined, () => setFailed(true))

    const resize = () => {
      renderer.setSize(el.clientWidth, el.clientHeight, false)
      camera.aspect = el.clientWidth / Math.max(1, el.clientHeight)
      camera.updateProjectionMatrix()
    }
    const ro = new ResizeObserver(resize)
    ro.observe(el)
    resize()

    const cur = { explode: 0 }
    const tgt = new THREE.Vector3(), scale = new THREE.Vector3(), off = new THREE.Vector3()
    let raf = 0
    // Once the camera settles on a part, its box on screen goes out as 'room:part' so Louie can
    // walk over and point at it (null: the whole assembly, he goes back to his corner).
    let told, shown
    const v = new THREE.Vector3()
    const onScreen = (obj) => {
      const b = new THREE.Box3().setFromObject(obj), r = renderer.domElement.getBoundingClientRect()
      const s = { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity }
      for (let i = 0; i < 8; i++) {
        v.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).project(camera)
        const x = r.left + ((v.x + 1) / 2) * r.width, y = r.top + ((1 - v.y) / 2) * r.height
        s.left = Math.min(s.left, x); s.right = Math.max(s.right, x); s.top = Math.min(s.top, y); s.bottom = Math.max(s.bottom, y)
      }
      return { ...s, width: s.right - s.left, height: s.bottom - s.top }
    }
    function tick() {
      raf = 0
      const { focus: want, explode, active: on } = props.current
      if (!on) { told = undefined; return }
      raf = requestAnimationFrame(tick)
      if (!loaded) return renderer.render(scene, camera)
      const k = reduce ? 1 : 0.08
      cur.explode += (explode - cur.explode) * k
      parts.forEach((p, i) => {
        if (!p) return
        // Spread along the line from the assembly centre; the focused part pops a little further.
        const extra = want === i ? 0.25 : 0
        p.obj.parent.getWorldScale(scale)
        p.obj.position.copy(p.base).addScaledVector(p.dir, (size * (0.45 + extra) * cur.explode) / scale.x)
        const lit = want < 0 || want === i
        p.mats.forEach((m) => {
          const goal = m.isLineBasicMaterial ? (lit ? 0.6 : 0.25) : lit ? 1 : 0.25
          m.opacity += (goal - m.opacity) * (reduce ? 1 : 0.12)
          if (m.emissiveIntensity !== undefined) m.emissiveIntensity += ((want === i ? 0.35 : 0) - m.emissiveIntensity) * (reduce ? 1 : 0.12)
          m.depthWrite = m.opacity > 0.5
        })
      })
      // The camera looks at the focused part: close on a part, further back when it's all apart.
      const f = parts[want]
      if (f) new THREE.Box3().setFromObject(f.obj).getCenter(tgt)
      else tgt.copy(center)
      // A new step goes to its part at once, even right after a drag (the 3 s wait is for idle views).
      if (want !== shown) { shown = want; released = -Infinity }
      // While the visitor turns the model, Louie steps back to his corner; he comes back once it rests.
      if (dragging && told !== 'drag') { told = 'drag'; dispatchEvent(new CustomEvent('room:part', { detail: null })) }
      if (!dragging && performance.now() - released > 3000) {
        const c = reduce ? 1 : 0.06
        controls.target.lerp(tgt, c)
        const dist = size * (f ? 1.25 : 1.7 + 1.3 * cur.explode)
        off.copy(camera.position).sub(controls.target)
        off.setLength(off.length() + (dist - off.length()) * c)
        camera.position.copy(controls.target).add(off)
      }
      controls.update()
      renderer.render(scene, camera)
      if (want !== told && !dragging) {
        const settled = f && controls.target.distanceTo(tgt) < size * 0.02 && Math.abs(explode - cur.explode) < 0.02
        if (!f || settled) {
          told = want
          dispatchEvent(new CustomEvent('room:part', { detail: f ? onScreen(f.obj) : null }))
        }
      }
    }
    wake.current = () => { if (!raf && props.current.active) tick() }
    wake.current()

    return () => {
      cancelAnimationFrame(raf)
      wake.current = () => {}
      ro.disconnect()
      controls.dispose()
      pmrem.dispose()
      renderer.dispose()
      renderer.domElement.remove()
    }
  }, [model])

  return (
    <div className="room-canvas" ref={host}>
      {failed && <p className="room-error" role="status">The 3D model didn't load. Reload the page to try again.</p>}
    </div>
  )
}
