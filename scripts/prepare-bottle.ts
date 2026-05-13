import { Document, NodeIO } from '@gltf-transform/core'
import { readFileSync } from 'node:fs'

const SRC = '3d_Modal/indri_bottle.glb'
const OUT = 'public/models/indri_bottle_textured.glb'
const LABEL_PNG = 'public/images/bottle-label.png'

const LABEL_U: [number, number] = [0.3, 0.7]
const LABEL_T: [number, number] = [0.06, 0.53]

const io = new NodeIO()
const doc = await io.read(SRC)
const prim0 = doc.getRoot().listMeshes()[0].listPrimitives()[0]

const pos = prim0.getAttribute('POSITION')!.getArray() as Float32Array
const count = prim0.getAttribute('POSITION')!.getCount()
const idxArr = prim0.getIndices()?.getArray() as Uint32Array | Uint16Array | null
const triCount = idxArr ? idxArr.length / 3 : count / 3
const triAt = (ti: number, k: number) => (idxArr ? idxArr[ti * 3 + k] : ti * 3 + k)

let minY = Infinity
let maxY = -Infinity
for (let i = 0; i < count; i++) {
  const y = pos[i * 3 + 1]
  if (y < minY) minY = y
  if (y > maxY) maxY = y
}
const hgt = maxY - minY

const uv = new Float32Array(count * 2)
for (let i = 0; i < count; i++) {
  uv[i * 2] = Math.atan2(pos[i * 3], pos[i * 3 + 2]) / (Math.PI * 2) + 0.5
  uv[i * 2 + 1] = (pos[i * 3 + 1] - minY) / hgt
}

const nrm = new Float32Array(count * 3)
for (let ti = 0; ti < triCount; ti++) {
  const a = triAt(ti, 0)
  const b = triAt(ti, 1)
  const c = triAt(ti, 2)
  const e1 = [pos[b * 3] - pos[a * 3], pos[b * 3 + 1] - pos[a * 3 + 1], pos[b * 3 + 2] - pos[a * 3 + 2]]
  const e2 = [pos[c * 3] - pos[a * 3], pos[c * 3 + 1] - pos[a * 3 + 1], pos[c * 3 + 2] - pos[a * 3 + 2]]
  const n = [
    e1[1] * e2[2] - e1[2] * e2[1],
    e1[2] * e2[0] - e1[0] * e2[2],
    e1[0] * e2[1] - e1[1] * e2[0],
  ]
  for (const vi of [a, b, c]) {
    nrm[vi * 3] += n[0]
    nrm[vi * 3 + 1] += n[1]
    nrm[vi * 3 + 2] += n[2]
  }
}
for (let i = 0; i < count; i++) {
  const x = nrm[i * 3]
  const y = nrm[i * 3 + 1]
  const z = nrm[i * 3 + 2]
  const l = Math.hypot(x, y, z) || 1
  nrm[i * 3] = x / l
  nrm[i * 3 + 1] = y / l
  nrm[i * 3 + 2] = z / l
}

const buckets: number[][] = [[], [], [], [], [], []]
for (let ti = 0; ti < triCount; ti++) {
  let t = 0
  let minU = 1
  let maxU = 0
  let minS = 1
  let maxS = 0
  for (let k = 0; k < 3; k++) {
    const vi = triAt(ti, k)
    t += uv[vi * 2 + 1] / 3
    const u = uv[vi * 2]
    const s = (u + 0.5) % 1
    if (u < minU) minU = u
    if (u > maxU) maxU = u
    if (s < minS) minS = s
    if (s > maxS) maxS = s
  }
  const cu = (minU + maxU) / 2
  let m = 0
  if (t > 0.8) m = 1
  else if (t < 0.06) m = 5
  else if (t >= LABEL_T[0] && t <= LABEL_T[1]) {
    if (maxU - minU < 0.2 && cu > LABEL_U[0] && cu < LABEL_U[1]) m = 2
    else if (maxS - minS < 0.2 && (minS + maxS) / 2 > LABEL_U[0] && (minS + maxS) / 2 < LABEL_U[1]) m = 3
    else m = 4
  }
  buckets[m].push(ti)
}

const out = new Document()
const buffer = out.createBuffer()
const scene = out.createScene('world')
const node = out.createNode('indri_bottle')
const mesh = out.createMesh('indri_bottle')
scene.addChild(node)
node.setMesh(mesh)

const labelTex = out.createTexture('label').setImage(readFileSync(LABEL_PNG)).setMimeType('image/png')

const mk = (name: string) => out.createMaterial(name).setDoubleSided(true)
const amber = mk('amber')
  .setBaseColorFactor([0.64, 0.34, 0.1, 0.96])
  .setRoughnessFactor(0.15)
  .setAlphaMode('BLEND')
const cap = mk('cap').setBaseColorFactor([0.05, 0.05, 0.05, 1]).setRoughnessFactor(0.4).setMetallicFactor(0.35)
const label = mk('label').setBaseColorFactor([1, 1, 1, 1]).setRoughnessFactor(0.55)
label.setBaseColorTexture(labelTex)
const back = mk('back').setBaseColorFactor([0.96, 0.93, 0.86, 1]).setRoughnessFactor(0.65)
const base = mk('base').setBaseColorFactor([0.81, 0.83, 0.84, 1]).setMetallicFactor(0.9).setRoughnessFactor(0.3)
const mats = [amber, cap, label, label, back, base]

const acc = (arr: Float32Array, type: 'VEC2' | 'VEC3') =>
  out.createAccessor().setType(type).setArray(arr).setBuffer(buffer)

buckets.forEach((tris, mi) => {
  if (!tris.length) return
  const map = new Map<number, number>()
  const np: number[] = []
  const nn: number[] = []
  const nu: number[] = []
  const ni: number[] = []
  const remapU = mi === 2 || mi === 3
  for (const ti of tris) {
    for (let k = 0; k < 3; k++) {
      const vi = triAt(ti, k)
      const key = vi * 8 + mi
      let nvi = map.get(key)
      if (nvi === undefined) {
        nvi = map.size
        map.set(key, nvi)
        np.push(pos[vi * 3], pos[vi * 3 + 1], pos[vi * 3 + 2])
        nn.push(nrm[vi * 3], nrm[vi * 3 + 1], nrm[vi * 3 + 2])
        let u = uv[vi * 2]
        let v = uv[vi * 2 + 1]
        if (remapU) {
          if (mi === 3) u = (u + 0.5) % 1
          u = (u - LABEL_U[0]) / (LABEL_U[1] - LABEL_U[0])
          v = (LABEL_T[1] - v) / (LABEL_T[1] - LABEL_T[0])
        }
        nu.push(u, v)
      }
      ni.push(nvi)
    }
  }
  const p = out
    .createPrimitive()
    .setAttribute('POSITION', acc(new Float32Array(np), 'VEC3'))
    .setAttribute('NORMAL', acc(new Float32Array(nn), 'VEC3'))
    .setAttribute('TEXCOORD_0', acc(new Float32Array(nu), 'VEC2'))
    .setIndices(
      out.createAccessor().setType('SCALAR').setArray(new Uint32Array(ni)).setBuffer(buffer),
    )
    .setMaterial(mats[mi])
  mesh.addPrimitive(p)
  console.log(`bucket ${mi}: ${tris.length} tris, ${map.size} verts`)
})

await io.write(OUT, out)
console.log('wrote', OUT)
