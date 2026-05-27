/**
 * Rebuilds the Indri bottle as a lathe and writes the runtime GLB.
 *
 * The source scan is 205k triangles with no normals and roughly half its faces
 * wound inward, so per-face normal accumulation cancels out and shades as blotches.
 * Measuring it showed the bottle is a surface of revolution to within 1.2% at every
 * height, so instead of smoothing the noise we extract the radial profile and lathe
 * it: consistent winding, analytic normals, a fraction of the triangles.
 *
 * The label rides on its own partial-cylinder shell just proud of the glass, which
 * gives it exact UVs. The previous approach bucketed scan triangles by UV range and
 * clipped the artwork mid-word.
 *
 *   bun scripts/prepare-bottle.ts
 */
import { Document, NodeIO } from '@gltf-transform/core'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'

const SRC = '3d_Modal/indri_bottle.glb'
const OUT = 'public/models/indri_bottle_textured.glb'
const LABEL_PNG = 'public/images/bottle-label.png'
const CAP_PNG = 'public/images/bottle-cap.png'

/**
 * Lathe resolution. 128 segments puts the chord error well under a pixel at hero
 * scale, and because normals are analytic the shading stays smooth regardless.
 */
const SEGMENTS = 128
/** Slices used to measure the profile; rings are then placed adaptively along it. */
const SLICES = 512
/** Max radial deviation allowed when simplifying the profile into rings. */
const RING_TOLERANCE = 0.0005

/** Cap capsule starts at the radius dip measured just under it. */
const CAP_Y = 0.70
/**
 * Spirit fill line. Measured off the ritual video's first frame: the capsule ends at
 * ~18.5% of bottle height and the whisky starts only ~6% below it, so a real bottle
 * has a short headspace, not the long empty neck this previously modelled.
 *
 * Measured off the reference footage rather than judged by eye: the whisky's top sits
 * 14.0% of the bottle's length down from the capsule tip, which lands at y = 0.683.
 * At 0.62 the headspace was 4.1% of the bottle's length against the reference's 0.9%
 * -- over four times too much empty neck, and the reason the spirit read as pressed
 * down inside the glass.
 */
const FILL_Y = 0.68
/**
 * Wall, base slab and punt rise, in model units (radius 0.24 ~ 39mm, so the bottle is
 * ~1 unit per 161mm).
 *
 * The wall is deliberately *thinner* than the real thing. A real spirits sidewall is
 * around 2.9mm, which is what this was, but the glass shell here does not refract --
 * three.js will not put one transmissive surface behind another, so the shell is thin
 * Fresnel instead. At the silhouette that renders as a bright dead rim rather than the
 * amber a real bottle shows through its own wall, and at 2.9mm the rim was reading as
 * a thick white edge down the side of the bottle. 1.45mm keeps a visible rim of glass
 * around the whisky without it dominating the profile.
 */
const WALL = 0.009
/**
 * The whisky volume is built past its rest level and the runtime clips it with a
 * world-horizontal plane, so the free surface stays level while the bottle tumbles.
 * Without the overshoot the geometry would run out on the rising side of a tilt.
 */
const LIQUID_MAX_Y = 0.78
const BASE_THICK = 0.115
const PUNT_H = 0.055
/**
 * Label band in model Y, mapped from the straight-on product photo against the
 * bottle's full height.
 */
const LABEL_Y0 = -0.8005
const LABEL_Y1 = -0.0245
/**
 * Sits the paper off the glass so it never z-fights. Real label stock is about 0.1mm,
 * and this was 0.64mm -- six times too thick. At grazing angles the label's silhouette
 * then juts past the bottle's own outline and the paper reads as standing off the
 * glass rather than wrapped onto it.
 */
const LABEL_LIFT = 0.0008
/** Texture aspect; the wrap arc is derived from it so the artwork never stretches. */
const LABEL_ASPECT = 0.8449

const io = new NodeIO()
const src = await io.read(SRC)
const prim = src.getRoot().listMeshes()[0].listPrimitives()[0]
const pos = prim.getAttribute('POSITION')!.getArray() as Float32Array
const count = prim.getAttribute('POSITION')!.getCount()

// ── axis and extent ─────────────────────────────────────────────────────────────
let minY = Infinity
let maxY = -Infinity
let cx = 0
let cz = 0
for (let i = 0; i < count; i++) {
  const y = pos[i * 3 + 1]
  if (y < minY) minY = y
  if (y > maxY) maxY = y
  cx += pos[i * 3]
  cz += pos[i * 3 + 2]
}
cx /= count
cz /= count
const height = maxY - minY
console.log(`source: ${count} verts, y ${minY.toFixed(4)}..${maxY.toFixed(4)}, axis (${cx.toFixed(4)}, ${cz.toFixed(4)})`)

// ── radial profile, median per slice ────────────────────────────────────────────
const buckets: number[][] = Array.from({ length: SLICES }, () => [])
for (let i = 0; i < count; i++) {
  const k = Math.min(SLICES - 1, Math.floor(((pos[i * 3 + 1] - minY) / height) * SLICES))
  buckets[k].push(Math.hypot(pos[i * 3] - cx, pos[i * 3 + 2] - cz))
}
const raw: number[] = buckets.map((b) => {
  if (!b.length) return NaN
  b.sort((p, q) => p - q)
  return b[b.length >> 1]
})
// fill any empty slice by nearest neighbour so the profile is continuous
for (let k = 0; k < SLICES; k++) {
  if (!Number.isNaN(raw[k])) continue
  let a = k
  let b = k
  while (a >= 0 && Number.isNaN(raw[a])) a--
  while (b < SLICES && Number.isNaN(raw[b])) b++
  raw[k] = Number.isNaN(raw[a]) ? raw[b] : Number.isNaN(raw[b]) ? raw[a] : (raw[a] + raw[b]) / 2
}

/**
 * Edge-preserving smoothing. A plain blur would round off the shoulder knee, which
 * drops 0.260 to 0.134 over 0.15 units and is characteristic of this bottle, so
 * neighbours are weighted by radius difference as well as distance.
 */
function bilateral(p: number[], radius: number, sigmaR: number) {
  const out = p.slice()
  for (let k = 0; k < p.length; k++) {
    let sw = 0
    let acc = 0
    for (let d = -radius; d <= radius; d++) {
      const j = k + d
      if (j < 0 || j >= p.length) continue
      const wd = Math.exp((-d * d) / (2 * (radius / 2) ** 2))
      const dr = p[j] - p[k]
      const wr = Math.exp((-dr * dr) / (2 * sigmaR * sigmaR))
      const w = wd * wr
      sw += w
      acc += w * p[j]
    }
    out[k] = acc / sw
  }
  return out
}
const profile = bilateral(bilateral(raw, 6, 0.0035), 4, 0.0025)

const yAt = (k: number) => minY + ((k + 0.5) / SLICES) * height
const rAt = (k: number) => profile[Math.max(0, Math.min(SLICES - 1, k))]
let jitterBefore = 0
let jitterAfter = 0
for (let k = 1; k < SLICES - 1; k++) {
  jitterBefore += Math.abs(raw[k - 1] - 2 * raw[k] + raw[k + 1])
  jitterAfter += Math.abs(profile[k - 1] - 2 * profile[k] + profile[k + 1])
}
console.log(
  `profile: slice jitter ${(jitterBefore / SLICES).toExponential(2)} -> ${(jitterAfter / SLICES).toExponential(2)}`,
)

/**
 * Douglas-Peucker over the (y, r) polyline. Rings land densely across the shoulder
 * knee and the cap steps, sparsely along the near-straight body, which is what keeps
 * the mesh small without visibly faceting the silhouette.
 */
function adaptiveRings(k0: number, k1: number, tol: number): number[] {
  const keep = new Set<number>([k0, k1])
  const stack: Array<[number, number]> = [[k0, k1]]
  while (stack.length) {
    const [a, b] = stack.pop()!
    if (b - a < 2) continue
    const ya = yAt(a)
    const ra = rAt(a)
    const slope = (rAt(b) - ra) / (yAt(b) - ya)
    let worst = -1
    let worstD = tol
    for (let k = a + 1; k < b; k++) {
      const d = Math.abs(rAt(k) - (ra + slope * (yAt(k) - ya)))
      if (d > worstD) {
        worstD = d
        worst = k
      }
    }
    if (worst < 0) continue
    keep.add(worst)
    stack.push([a, worst], [worst, b])
  }
  // Cap the gap so long straight runs still get enough rings for smooth interpolation.
  const sorted = [...keep].sort((p, q) => p - q)
  const maxGap = Math.round(SLICES * 0.035)
  const out: number[] = []
  for (let i = 0; i < sorted.length; i++) {
    out.push(sorted[i])
    if (i === sorted.length - 1) break
    const gap = sorted[i + 1] - sorted[i]
    if (gap > maxGap) {
      const n = Math.ceil(gap / maxGap)
      for (let j = 1; j < n; j++) out.push(sorted[i] + Math.round((gap * j) / n))
    }
  }
  return [...new Set(out)].sort((p, q) => p - q)
}

// ── lathe ───────────────────────────────────────────────────────────────────────
type Group = { name: string; pos: number[]; nrm: number[]; uv: number[]; col: number[]; idx: number[] }
const mk = (name: string): Group => ({ name, pos: [], nrm: [], uv: [], col: [], idx: [] })

/** Pads the colour channel up to the vertex count for geometry that skips shading. */
function fillColour(g: Group, v: number) {
  while (g.col.length < g.pos.length) g.col.push(v, v, v)
}
const liquid = mk('liquid')
const glass = mk('glass')
const cap = mk('cap')

/** Surface of revolution normal: (sin, -dr/dy, cos) / sqrt(1 + (dr/dy)^2). */
function ring(g: Group, k: number, y: number, r: number, vAt: (y: number) => number) {
  const kPrev = Math.max(0, k - 1)
  const kNext = Math.min(SLICES - 1, k + 1)
  const drdy = (rAt(kNext) - rAt(kPrev)) / (yAt(kNext) - yAt(kPrev))
  const inv = 1 / Math.hypot(1, drdy)
  const base = g.pos.length / 3
  for (let s = 0; s <= SEGMENTS; s++) {
    // Start at -pi so the texture seam falls at the back and u=0.5 is the front.
    const th = (s / SEGMENTS) * Math.PI * 2 - Math.PI
    const sin = Math.sin(th)
    const cos = Math.cos(th)
    g.pos.push(r * sin, y, r * cos)
    g.nrm.push(sin * inv, -drdy * inv, cos * inv)
    g.uv.push(s / SEGMENTS, vAt(y))
  }
  return base
}

function buildBody(g: Group, k0: number, k1: number, vAt: (y: number) => number) {
  let prev = -1
  const rings = adaptiveRings(k0, k1, RING_TOLERANCE)
  for (const k of rings) {
    const base = ring(g, k, yAt(k), rAt(k), vAt)
    if (prev >= 0) {
      for (let s = 0; s < SEGMENTS; s++) {
        const a = prev + s
        const b = prev + s + 1
        const c = base + s
        const d = base + s + 1
        g.idx.push(a, b, c, b, d, c)
      }
    }
    prev = base
  }
  console.log(`${g.name.padEnd(6)} rings ${rings.length} (from ${k1 - k0 + 1} slices)`)
  return prev
}

/**
 * Domed closure. `rise` lifts the centre relative to the rim, which is how the punt
 * is formed: the outer base is pushed up into the bottle and the cavity floor follows
 * it, leaving glass that is thickest at the rim and thinnest over the apex.
 */
function dome(g: Group, yRim: number, r: number, rise: number, up: boolean, vAt: (y: number) => number) {
  const RINGS = 10
  const yApex = yRim + rise

  // Single apex vertex fanned to the first ring; a full ring at radius 0 would emit
  // a band of zero-area triangles.
  const apex = g.pos.length / 3
  g.pos.push(0, yApex, 0)
  g.nrm.push(0, up ? 1 : -1, 0)
  g.uv.push(0.02, vAt(yApex))

  let prev = -1
  for (let i = 1; i <= RINGS; i++) {
    const t = i / RINGS
    const rr = r * t
    const y = yRim + rise * (1 - t * t)
    // Surface slope of the dome: d(rise*(1-t^2)) / d(r*t).
    const slope = r > 0 ? (-2 * rise * t) / r : 0
    const inv = 1 / Math.hypot(1, slope)
    const base = g.pos.length / 3
    for (let sgi = 0; sgi <= SEGMENTS; sgi++) {
      const th = (sgi / SEGMENTS) * Math.PI * 2 - Math.PI
      const sin = Math.sin(th)
      const cos = Math.cos(th)
      g.pos.push(rr * sin, y, rr * cos)
      const ny = up ? inv : -inv
      const nr = up ? -slope * inv : slope * inv
      g.nrm.push(nr * sin, ny, nr * cos)
      g.uv.push(0.02, vAt(y))
    }
    if (prev < 0) {
      for (let sgi = 0; sgi < SEGMENTS; sgi++) {
        if (up) g.idx.push(apex, base + sgi + 1, base + sgi)
        else g.idx.push(apex, base + sgi, base + sgi + 1)
      }
    } else {
      for (let sgi = 0; sgi < SEGMENTS; sgi++) {
        const a = prev + sgi
        const b = prev + sgi + 1
        const c = base + sgi
        const d = base + sgi + 1
        // Rings run inner -> outer, reversing the sense versus the body lathe.
        if (up) g.idx.push(a, c, b, b, c, d)
        else g.idx.push(a, b, c, b, d, c)
      }
    }
    prev = base
  }
}

function buildBody(g: Group, k0: number, k1: number, vAt: (y: number) => number) {
  let prev = -1
  const rings = adaptiveRings(k0, k1, RING_TOLERANCE)
  for (const k of rings) {
    const base = ring(g, k, yAt(k), rAt(k), vAt)
    if (prev >= 0) {
      for (let s = 0; s < SEGMENTS; s++) {
        const a = prev + s
        const b = prev + s + 1
        const c = base + s
        const d = base + s + 1
        g.idx.push(a, b, c, b, d, c)
      }
    }
    prev = base
  }
  console.log(`${g.name.padEnd(6)} rings ${rings.length} (from ${k1 - k0 + 1} slices)`)
  return prev
}

/**
 * Domed closure. `rise` lifts the centre relative to the rim, which is how the punt
 * is formed: the outer base is pushed up into the bottle and the cavity floor follows
 * it, leaving glass that is thickest at the rim and thinnest over the apex.
 */
function dome(g: Group, yRim: number, r: number, rise: number, up: boolean, vAt: (y: number) => number) {
  const RINGS = 10
  let prev = -1
  for (let i = 0; i <= RINGS; i++) {
    const t = i / RINGS
    const rr = r * t
    const y = yRim + rise * (1 - t * t)
    // Normal of the dome surface: slope is d(rise*(1-t^2))/d(r*t).
    const slope = r > 0 ? (-2 * rise * t) / r : 0
    const inv = 1 / Math.hypot(1, slope)
    const base = g.pos.length / 3
    for (let sgi = 0; sgi <= SEGMENTS; sgi++) {
      const th = (sgi / SEGMENTS) * Math.PI * 2 - Math.PI
      const sin = Math.sin(th)
      const cos = Math.cos(th)
      g.pos.push(rr * sin, y, rr * cos)
      const ny = up ? inv : -inv
      const nr = up ? -slope * inv : slope * inv
      g.nrm.push(nr * sin, ny, nr * cos)
      g.uv.push(0.02, vAt(y))
    }
    if (prev >= 0) {
      for (let sgi = 0; sgi < SEGMENTS; sgi++) {
        const a = prev + sgi
        const b = prev + sgi + 1
        const c = base + sgi
        const d = base + sgi + 1
        // Dome rings run inner -> outer, which reverses the sense relative to the
        // body lathe's lower -> upper rings.
        if (up) g.idx.push(a, c, b, b, c, d)
        else g.idx.push(a, b, c, b, d, c)
      }
    }
    prev = base
  }
}

const capK = Math.round(((CAP_Y - minY) / height) * SLICES)
// Capsule texture is authored top-down over the capsule's own extent.
const capTop = yAt(SLICES - 1)
const capBottom = yAt(capK)
const vGlobal = (y: number) => (y - minY) / height

// Glass is now one clear shell over the whole bottle; the whisky is a separate
// volume inside it rather than a tinted stretch of the same surface.
buildBody(glass, 0, capK, vGlobal)
dome(glass, minY, rAt(0), PUNT_H, false, vGlobal)

/**
 * Whisky volume. Inset by the wall so a rim of clear glass reads around it, standing
 * on the cavity floor above the solid base slab, and shaded by baked vertex colour so
 * an opaque material still reads as depth — the deeper the spirit, the darker.
 */
{
  const floorY = minY + BASE_THICK
  const floorK = Math.round(((floorY - minY) / height) * SLICES)
  // Above the capsule line the profile flares out into the capsule itself, which is
  // not bore the whisky could occupy. Clamping to the neck's bore keeps the column
  // narrow up there, where it exists only to give the free surface somewhere to go
  // when the bottle tilts -- it is always either clipped away or hidden by the cap.
  const bore = Math.max(0.001, rAt(capK) - WALL)
  const rIn = (k: number) => (k > capK ? bore : Math.max(0.001, rAt(k) - WALL))
  const depthOf = (y: number) => (FILL_Y - y) / (FILL_Y - floorY)
  const shade = (y: number) => {
    const d = Math.min(1, Math.max(0, depthOf(y)))
    return 1 - 0.55 * Math.pow(d, 0.7)
  }

  const topK = Math.round(((LIQUID_MAX_Y - minY) / height) * SLICES)
  let prev = -1
  const rings = adaptiveRings(floorK, topK, RING_TOLERANCE)
  for (const k of rings) {
    const y = yAt(k)
    const r = rIn(k)
    const kPrev = Math.max(0, k - 1)
    const kNext = Math.min(SLICES - 1, k + 1)
    const drdy = (rIn(kNext) - rIn(kPrev)) / (yAt(kNext) - yAt(kPrev))
    const inv = 1 / Math.hypot(1, drdy)
    const c = shade(y)
    const base = liquid.pos.length / 3
    for (let sgi = 0; sgi <= SEGMENTS; sgi++) {
      const th = (sgi / SEGMENTS) * Math.PI * 2 - Math.PI
      const sin = Math.sin(th)
      const cos = Math.cos(th)
      liquid.pos.push(r * sin, y, r * cos)
      liquid.nrm.push(sin * inv, -drdy * inv, cos * inv)
      liquid.uv.push(sgi / SEGMENTS, vGlobal(y))
      liquid.col.push(c, c, c)
    }
    if (prev >= 0) {
      for (let sgi = 0; sgi < SEGMENTS; sgi++) {
        const a = prev + sgi
        const b = prev + sgi + 1
        const cc = base + sgi
        const d = base + sgi + 1
        liquid.idx.push(a, b, cc, b, d, cc)
      }
    }
    prev = base
  }
  // Cavity floor follows the punt, so the whisky sits on a domed glass bed.
  dome(liquid, floorY, rIn(floorK), PUNT_H, false, vGlobal)
  fillColour(liquid, shade(floorY))
  // No cap: the clipping plane defines the free surface and a separate disc fills it.
  //
  // The runtime needs the inner radius at whatever height it cuts, and it used to
  // carry a hand-copied constant for it. That constant was read off the profile at
  // the old fill height and never updated when the fill was raised, so the disc ended
  // up 29% too wide -- wider than the outer glass -- and sliced out through the neck
  // as a hard bright ellipse. Emitting the profile here means the two cannot drift
  // apart again.
  const SAMPLES = 64
  const radii: number[] = []
  for (let i = 0; i < SAMPLES; i++) {
    const y = floorY + ((LIQUID_MAX_Y - floorY) * i) / (SAMPLES - 1)
    const k = Math.round(((y - minY) / height) * SLICES)
    radii.push(Number(rIn(Math.max(0, Math.min(SLICES - 1, k))).toFixed(5)))
  }
  mkdirSync('data', { recursive: true })
  writeFileSync(
    'data/bottle-fill.json',
    JSON.stringify(
      {
        note: 'Generated by scripts/prepare-bottle.ts. Do not hand-edit.',
        fillY: FILL_Y,
        floorY: Number(floorY.toFixed(5)),
        liquidMaxY: LIQUID_MAX_Y,
        /** Inner radius of the whisky column, evenly sampled floorY -> liquidMaxY. */
        radii,
      },
      null,
      1,
    ),
  )
  console.log(
    `fill profile: ${SAMPLES} samples ${floorY.toFixed(3)}..${LIQUID_MAX_Y}, r at fill ${
      radii[Math.round(((FILL_Y - floorY) / (LIQUID_MAX_Y - floorY)) * (SAMPLES - 1))]
    }`,
  )
  console.log(
    `liquid: floor ${floorY.toFixed(3)} -> built to ${LIQUID_MAX_Y} (rest fill ${FILL_Y}), wall ${WALL}, base ${BASE_THICK}`,
  )
}

buildBody(cap, capK, SLICES - 1, (y) => (capTop - y) / (capTop - capBottom))
dome(cap, yAt(SLICES - 1), rAt(SLICES - 1), 0, true, () => 0.02)

// ── label shell ─────────────────────────────────────────────────────────────────
const label = mk('label')
{
  const k0 = Math.round(((LABEL_Y0 - minY) / height) * SLICES)
  const k1 = Math.round(((LABEL_Y1 - minY) / height) * SLICES)
  let rSum = 0
  for (let k = k0; k <= k1; k++) rSum += rAt(k)
  const rAvg = rSum / (k1 - k0 + 1)
  // Derive the wrap from the texture so the artwork keeps its proportions.
  const arc = (LABEL_ASPECT * (LABEL_Y1 - LABEL_Y0)) / rAvg
  console.log(
    `label: y ${LABEL_Y0} .. ${LABEL_Y1}, r~${rAvg.toFixed(4)}, arc ${((arc * 180) / Math.PI).toFixed(1)}deg`,
  )
  const COLS = 96
  const rows = adaptiveRings(k0, k1, RING_TOLERANCE)
  for (const k of rows) {
    const y = yAt(k)
    const r = rAt(k) + LABEL_LIFT
    const kPrev = Math.max(0, k - 1)
    const kNext = Math.min(SLICES - 1, k + 1)
    const drdy = (rAt(kNext) - rAt(kPrev)) / (yAt(kNext) - yAt(kPrev))
    const inv = 1 / Math.hypot(1, drdy)
    const base = label.pos.length / 3
    for (let s = 0; s <= COLS; s++) {
      const th = (s / COLS - 0.5) * arc
      const sin = Math.sin(th)
      const cos = Math.cos(th)
      label.pos.push(r * sin, y, r * cos)
      label.nrm.push(sin * inv, -drdy * inv, cos * inv)
      label.uv.push(s / COLS, (LABEL_Y1 - y) / (LABEL_Y1 - LABEL_Y0))
    }
    if (k > rows[0]) {
      const prev = base - (COLS + 1)
      for (let s = 0; s < COLS; s++) {
        label.idx.push(prev + s, prev + s + 1, base + s, prev + s + 1, base + s + 1, base + s)
      }
    }
  }
}

// ── write ───────────────────────────────────────────────────────────────────────
const doc = new Document()
const buffer = doc.createBuffer()
const scene = doc.createScene('world')
const node = doc.createNode('indri_bottle')
const mesh = doc.createMesh('indri_bottle')
scene.addChild(node)
node.setMesh(mesh)
doc.getRoot().setDefaultScene(scene)

const labelTex = doc
  .createTexture('label')
  .setImage(readFileSync(LABEL_PNG))
  .setMimeType('image/png')
const capTex = doc
  .createTexture('cap')
  .setImage(readFileSync(CAP_PNG))
  .setMimeType('image/png')

// Base factors only; the runtime promotes glass to a physical transmissive material.
const matLiquid = doc
  .createMaterial('liquid')
  .setBaseColorFactor([0.78, 0.42, 0.10, 1])
  .setRoughnessFactor(0.14)
  .setMetallicFactor(0)
const matGlass = doc
  .createMaterial('glass')
  .setBaseColorFactor([1, 1, 1, 1])
  .setRoughnessFactor(0.05)
  .setMetallicFactor(0)
const matCap = doc
  .createMaterial('cap')
  .setBaseColorFactor([1, 1, 1, 1])
  .setRoughnessFactor(0.38)
  .setMetallicFactor(0.15)
matCap.setBaseColorTexture(capTex)
const matLabel = doc
  .createMaterial('label')
  .setBaseColorFactor([1, 1, 1, 1])
  .setRoughnessFactor(0.72)
  .setMetallicFactor(0)
matLabel.setBaseColorTexture(labelTex)

const acc = (arr: Float32Array, type: 'VEC2' | 'VEC3') =>
  doc.createAccessor().setType(type).setArray(arr).setBuffer(buffer)

for (const [g, mat] of [
  [liquid, matLiquid],
  [glass, matGlass],
  [cap, matCap],
  [label, matLabel],
] as const) {
  const p = doc
    .createPrimitive()
    .setAttribute('POSITION', acc(new Float32Array(g.pos), 'VEC3'))
    .setAttribute('NORMAL', acc(new Float32Array(g.nrm), 'VEC3'))
    .setAttribute('TEXCOORD_0', acc(new Float32Array(g.uv), 'VEC2'))
    .setIndices(
      doc
        .createAccessor()
        .setType('SCALAR')
        .setArray(
          g.pos.length / 3 <= 65535 ? new Uint16Array(g.idx) : new Uint32Array(g.idx),
        )
        .setBuffer(buffer),
    )
    .setMaterial(mat)
  // Baked depth shading, so an opaque spirit still reads as a volume.
  if (g.col.length === g.pos.length) {
    p.setAttribute('COLOR_0', acc(new Float32Array(g.col), 'VEC3'))
  }
  mesh.addPrimitive(p)
  console.log(`${g.name.padEnd(6)} ${(g.pos.length / 3).toString().padStart(7)} verts  ${(g.idx.length / 3).toString().padStart(7)} tris`)
}

// The source scan had half its faces inverted and it shaded as blotches; a lathe
// with flipped winding is invisible under front-face culling. Cheap to assert.
for (const g of [liquid, glass, cap, label]) {
  let disagree = 0
  for (let t = 0; t < g.idx.length / 3; t++) {
    const a = g.idx[t * 3]
    const b = g.idx[t * 3 + 1]
    const c = g.idx[t * 3 + 2]
    const e1 = [g.pos[b * 3] - g.pos[a * 3], g.pos[b * 3 + 1] - g.pos[a * 3 + 1], g.pos[b * 3 + 2] - g.pos[a * 3 + 2]]
    const e2 = [g.pos[c * 3] - g.pos[a * 3], g.pos[c * 3 + 1] - g.pos[a * 3 + 1], g.pos[c * 3 + 2] - g.pos[a * 3 + 2]]
    const gx = e1[1] * e2[2] - e1[2] * e2[1]
    const gy = e1[2] * e2[0] - e1[0] * e2[2]
    const gz = e1[0] * e2[1] - e1[1] * e2[0]
    if (Math.hypot(gx, gy, gz) < 1e-12) continue
    if (gx * g.nrm[a * 3] + gy * g.nrm[a * 3 + 1] + gz * g.nrm[a * 3 + 2] <= 0) disagree++
  }
  if (disagree) throw new Error(`${g.name}: ${disagree} triangles wound against their normals`)
}

await io.write(OUT, doc)
const { size } = await import('node:fs').then((m) => m.promises.stat(OUT))
console.log(`wrote ${OUT} (${(size / 1024 / 1024).toFixed(2)} MB)`)
