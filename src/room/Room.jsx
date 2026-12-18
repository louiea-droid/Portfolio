// The 3D room: the real FLOSR assembly, big, Fusion-style (shaded + edges), ported from the mockup.
// The tutorial sets focus (a part index, or -1 for the whole assembly) and explode (0 or 1).
// Drag to orbit. It renders only while active (the room is the current page).
import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { model3d } from '../content.js'

const norm = (s) => s.toLowerCase().replace(/[^a-z]/g, '')
const ORDER = model3d.parts.map((p) => norm(p.node))

export default function Room({ focus, explode, active }) {
  const host = useRef(null)
  const props = useRef({ focus, explode, active })
  const wake = useRef(() => {})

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

    const parts = []
    let size = 1
    const center = new THREE.Vector3()
    new GLTFLoader().load(model3d.file, (gltf) => {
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
      wake.current()
    })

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
    function tick() {
      raf = 0
      const { focus: want, explode, active: on } = props.current
      if (!on) return
      raf = requestAnimationFrame(tick)
      if (!parts.length) return renderer.render(scene, camera)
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
      if (!dragging && performance.now() - released > 3000) {
        const f = parts[want]
        if (f) new THREE.Box3().setFromObject(f.obj).getCenter(tgt)
        else tgt.copy(center)
        const c = reduce ? 1 : 0.06
        controls.target.lerp(tgt, c)
        const dist = size * (f ? 1.25 : 1.7 + 1.3 * cur.explode)
        off.copy(camera.position).sub(controls.target)
        off.setLength(off.length() + (dist - off.length()) * c)
        camera.position.copy(controls.target).add(off)
      }
      controls.update()
      renderer.render(scene, camera)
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
  }, [])

  return <div className="room-canvas" ref={host} />
}
