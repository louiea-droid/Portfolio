// Convert a folder of STEP parts (one file per part, shared assembly coordinates) into one
// web-ready GLB: one named node per part, centred on the assembly, millimetres → decimetres.
//
// Run: node scripts/convert-step.mjs "<folder with .step files>" public/models/flosr.glb
// Dev-only: occt-import-js (OpenCascade in WASM) and glTF-Transform never ship to visitors.
import fs from 'node:fs'
import path from 'node:path'
import occtimportjs from 'occt-import-js'
import { Document, NodeIO } from '@gltf-transform/core'
import { KHRMeshQuantization } from '@gltf-transform/extensions'
import { dedup, quantize, weld } from '@gltf-transform/functions'

const [src, out] = process.argv.slice(2)
if (!src || !out) throw new Error('usage: node scripts/convert-step.mjs <step folder> <out.glb>')

const occt = await occtimportjs()
const files = fs.readdirSync(src).filter((f) => /\.ste?p$/i.test(f)).sort()
if (!files.length) throw new Error(`no .step files in ${src}`)

// Tessellate every part first, so the whole assembly can be centred.
const parts = files.map((file) => {
  const result = occt.ReadStepFile(new Uint8Array(fs.readFileSync(path.join(src, file))), {
    linearUnit: 'millimeter', linearDeflectionType: 'bounding_box_ratio', linearDeflection: 0.001, angularDeflection: 0.5,
  })
  if (!result.success) throw new Error(`could not read ${file}`)
  return { name: path.basename(file, path.extname(file)).trim(), meshes: result.meshes }
})

const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity]
for (const { meshes } of parts) for (const m of meshes) {
  const p = m.attributes.position.array
  for (let i = 0; i < p.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], p[i + k]); max[k] = Math.max(max[k], p[i + k])
  }
}
const centre = min.map((v, k) => (v + max[k]) / 2)
const MM = 0.01 // 1 mm = 0.01 units, so a 209 mm device is ~2 units tall in the scene

const doc = new Document()
const buffer = doc.createBuffer()
const scene = doc.createScene('assembly')
const material = doc.createMaterial('part').setBaseColorFactor([0.94, 0.93, 0.85, 1]).setRoughnessFactor(0.45)

for (const part of parts) {
  const mesh = doc.createMesh(part.name)
  for (const m of part.meshes) {
    const p = Float32Array.from(m.attributes.position.array, (v, i) => (v - centre[i % 3]) * MM)
    const prim = doc.createPrimitive()
      .setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(p).setBuffer(buffer))
      .setIndices(doc.createAccessor().setType('SCALAR').setArray(Uint32Array.from(m.index.array)).setBuffer(buffer))
      .setMaterial(material)
    if (m.attributes.normal) {
      prim.setAttribute('NORMAL', doc.createAccessor().setType('VEC3').setArray(Float32Array.from(m.attributes.normal.array)).setBuffer(buffer))
    }
    mesh.addPrimitive(prim)
  }
  scene.addChild(doc.createNode(part.name).setMesh(mesh))
}

doc.createExtension(KHRMeshQuantization).setRequired(true)
await doc.transform(dedup(), weld(), quantize())

fs.mkdirSync(path.dirname(out), { recursive: true })
await new NodeIO().registerExtensions([KHRMeshQuantization]).write(out, doc)
console.log(`${parts.length} parts → ${out} (${(fs.statSync(out).size / 1024).toFixed(0)} kB):`, parts.map((p) => p.name).join(', '))
