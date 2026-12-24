// Dev-only: makes a .glb smaller for the web, in place. Welds and quantizes the meshes and packs
// them with meshopt (Room.jsx sets the matching decoder). Optional names: nodes to drop first,
// e.g. helper objects from Blender that would show up in the viewer.
// Run: node scripts/compress-glb.mjs public/models/mclaren.glb [NodeName ...]
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions'
import { dedup, prune, quantize, weld, meshopt } from '@gltf-transform/functions'
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer'
import { statSync } from 'node:fs'

const [file, ...drop] = process.argv.slice(2)
if (!file) throw new Error('usage: node scripts/compress-glb.mjs <file.glb> [node names to drop]')
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready])
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder })
const before = statSync(file).size
const doc = await io.read(file)
for (const n of doc.getRoot().listNodes()) if (drop.includes(n.getName())) n.dispose()
await doc.transform(prune(), dedup(), weld(), quantize(), meshopt({ encoder: MeshoptEncoder, level: 'medium' }))
doc.createExtension(EXTMeshoptCompression).setRequired(true)
await io.write(file, doc)
console.log(`${file}: ${(before / 1e6).toFixed(2)} MB -> ${(statSync(file).size / 1e6).toFixed(2)} MB`)
