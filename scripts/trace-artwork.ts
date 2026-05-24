/**
 * Traces every piece of Indri label artwork to SVG so the texture can be built at
 * any resolution without ever upscaling a photograph.
 *
 * Two kinds of source:
 *   - the product close-up, which is a tilted bottle: the artwork on it is both
 *     rotated and wrapped around a cylinder, so we undo both (rotate, then inverse
 *     cylindrical unwrap) before isolating ink. Only the brush logotype needs this.
 *   - clean brand rasters (the typographic lockup, the Piccadily crest), which are
 *     already flat and only need masking.
 *
 * Outputs are committed. Re-run only if a source image changes.
 *
 *   bun scripts/trace-artwork.ts
 */
import sharp from 'sharp'
import potrace from 'potrace'
import { writeFile } from 'node:fs/promises'

const DIR = 'assets/label-src'

/** Measured from the label's left edge in the close-up (rms 1.6px over 113 samples). */
const TILT_DEG = -17.51
/** Cylinder projection of the label once de-rotated. */
const AXIS_X = 548
const RADIUS = 189
const LABEL_TOP = 418
const LABEL_BOTTOM = 1121
/** Past ~78 degrees the cylinder edge carries stretch, not detail. */
const ARC_DEG = 78
const SUPERSAMPLE = 3

type Raw = { data: Buffer; width: number; height: number; channels: number }
type Frac = { x0: number; y0: number; x1: number; y1: number }

async function loadRaw(path: string, rotate = 0): Promise<Raw> {
  let img = sharp(path)
  if (rotate) img = img.rotate(rotate, { background: { r: 32, g: 32, b: 32, alpha: 0 } })
  const { data, info } = await img.ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  return { data, width: info.width, height: info.height, channels: info.channels }
}

/** Inverse cylindrical projection: screen x = axis + R*sin(theta); output x is arc length. */
function unwrap(src: Raw): Raw {
  const arc = (ARC_DEG * Math.PI) / 180
  const width = Math.round(2 * RADIUS * arc * SUPERSAMPLE)
  const height = Math.round((LABEL_BOTTOM - LABEL_TOP) * SUPERSAMPLE)
  const out = Buffer.alloc(width * height * 4, 255)
  const { data, width: sw, height: sh, channels } = src

  for (let j = 0; j < width; j++) {
    const theta = (j / (width - 1) - 0.5) * 2 * arc
    const fx = AXIS_X + RADIUS * Math.sin(theta)
    const xa = Math.max(0, Math.min(sw - 1, Math.floor(fx)))
    const xb = Math.min(sw - 1, xa + 1)
    const tx = fx - Math.floor(fx)

    for (let i = 0; i < height; i++) {
      const fy = LABEL_TOP + i / SUPERSAMPLE
      const ya = Math.max(0, Math.min(sh - 1, Math.floor(fy)))
      const yb = Math.min(sh - 1, ya + 1)
      const ty = fy - Math.floor(fy)
      const p = (i * width + j) * 4
      for (let c = 0; c < 3; c++) {
        const a = data[(ya * sw + xa) * channels + c]
        const b = data[(ya * sw + xb) * channels + c]
        const e = data[(yb * sw + xa) * channels + c]
        const f = data[(yb * sw + xb) * channels + c]
        out[p + c] = Math.round((a * (1 - tx) + b * tx) * (1 - ty) + (e * (1 - tx) + f * tx) * ty)
      }
    }
  }
  return { data: out, width, height, channels: 4 }
}

function inkTest(img: Raw, ink: 'alpha' | 'dark', threshold: number) {
  const { data, width, channels } = img
  if (ink === 'alpha') return (x: number, y: number) => data[(y * width + x) * channels + 3] > threshold
  return (x: number, y: number) => {
    const p = (y * width + x) * channels
    if (channels === 4 && data[p + 3] < 128) return false
    return (data[p] + data[p + 1] + data[p + 2]) / 3 < threshold
  }
}

function windowOf(img: Raw, f: Frac) {
  return {
    x0: Math.max(0, Math.floor(img.width * f.x0)),
    y0: Math.max(0, Math.floor(img.height * f.y0)),
    x1: Math.min(img.width, Math.ceil(img.width * f.x1)),
    y1: Math.min(img.height, Math.ceil(img.height * f.y1)),
  }
}

/** All ink pixels in the window, or only those in its single largest 4-connected run. */
function collectInk(
  img: Raw,
  win: { x0: number; y0: number; x1: number; y1: number },
  isInk: (x: number, y: number) => boolean,
  mode: 'all' | 'largest',
) {
  const { width } = img
  const bbox = (pixels: number[]) => {
    let x0 = Infinity
    let y0 = Infinity
    let x1 = -Infinity
    let y1 = -Infinity
    for (const idx of pixels) {
      const x = idx % width
      const y = (idx / width) | 0
      if (x < x0) x0 = x
      if (x > x1) x1 = x
      if (y < y0) y0 = y
      if (y > y1) y1 = y
    }
    return { pixels, x0, y0, x1, y1 }
  }

  if (mode === 'all') {
    const pixels: number[] = []
    for (let y = win.y0; y < win.y1; y++)
      for (let x = win.x0; x < win.x1; x++) if (isInk(x, y)) pixels.push(y * width + x)
    if (!pixels.length) throw new Error('no ink in window')
    return bbox(pixels)
  }

  const seen = new Uint8Array(width * img.height)
  let best: number[] = []
  for (let y = win.y0; y < win.y1; y++) {
    for (let x = win.x0; x < win.x1; x++) {
      if (seen[y * width + x] || !isInk(x, y)) continue
      const stack = [y * width + x]
      seen[y * width + x] = 1
      const run: number[] = []
      while (stack.length) {
        const idx = stack.pop()!
        run.push(idx)
        const cx = idx % width
        const cy = (idx / width) | 0
        const nbs = [
          [cx + 1, cy],
          [cx - 1, cy],
          [cx, cy + 1],
          [cx, cy - 1],
        ]
        for (const [nx, ny] of nbs) {
          if (nx < win.x0 || nx >= win.x1 || ny < win.y0 || ny >= win.y1) continue
          if (seen[ny * width + nx] || !isInk(nx, ny)) continue
          seen[ny * width + nx] = 1
          stack.push(ny * width + nx)
        }
      }
      if (run.length > best.length) best = run
    }
  }
  if (!best.length) throw new Error('no ink component found')
  return bbox(best)
}

type Comp = ReturnType<typeof collectInk>

/**
 * Crops the region as greyscale rather than a thresholded mask. For very small
 * sources the antialiasing carries most of the edge information, so handing potrace
 * the greys traces far smoother curves than binarising first would.
 */
async function greyPng(img: Raw, comp: Comp, upscale: number, blur: number) {
  const pad = 4
  const x0 = Math.max(0, comp.x0 - pad)
  const y0 = Math.max(0, comp.y0 - pad)
  const w = Math.min(img.width - x0, comp.x1 - comp.x0 + 1 + pad * 2)
  const h = Math.min(img.height - y0, comp.y1 - comp.y0 + 1 + pad * 2)
  const grey = Buffer.alloc(w * h, 255)
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = ((y0 + y) * img.width + (x0 + x)) * img.channels
      const lum = (img.data[p] + img.data[p + 1] + img.data[p + 2]) / 3
      const a = img.channels === 4 ? img.data[p + 3] / 255 : 1
      grey[y * w + x] = Math.round(255 - (255 - lum) * a)
    }
  }
  return sharp(grey, { raw: { width: w, height: h, channels: 1 } })
    .resize(Math.round(w * upscale), Math.round(h * upscale), { kernel: 'lanczos3' })
    .blur(blur)
    .normalise()
    .png()
    .toBuffer()
}

async function maskPng(img: Raw, comp: Comp, upscale: number, blur: number) {
  const pad = 6
  const w = comp.x1 - comp.x0 + 1 + pad * 2
  const h = comp.y1 - comp.y0 + 1 + pad * 2
  const mask = Buffer.alloc(w * h, 255)
  for (const idx of comp.pixels) {
    const x = (idx % img.width) - comp.x0 + pad
    const y = ((idx / img.width) | 0) - comp.y0 + pad
    mask[y * w + x] = 0
  }
  let s = sharp(mask, { raw: { width: w, height: h, channels: 1 } })
  if (upscale !== 1) s = s.resize(Math.round(w * upscale), Math.round(h * upscale), { kernel: 'lanczos3' })
  if (blur > 0) s = s.blur(blur)
  return s.png().toBuffer()
}

function trace(png: Buffer, opts: Record<string, unknown>): Promise<string> {
  return new Promise((resolve, reject) =>
    potrace.trace(png, opts, (err: Error | null, svg: string) => (err ? reject(err) : resolve(svg))),
  )
}

const FINE = { threshold: 128, turdSize: 2, alphaMax: 1, optCurve: true, optTolerance: 0.12 }
const BRUSH = { threshold: 128, turdSize: 4, alphaMax: 1, optCurve: true, optTolerance: 0.18 }

// The close-up needs rectifying; the brand rasters are already flat.
const rectified = unwrap(await loadRaw(`${DIR}/closeup.webp`, TILT_DEG))
await sharp(rectified.data, {
  raw: { width: rectified.width, height: rectified.height, channels: 4 },
})
  .png()
  .toFile(`${DIR}/label-rectified.png`)
console.log(`rectified close-up -> ${rectified.width}x${rectified.height}`)

const lockup = await loadRaw(`${DIR}/wordmark-band.webp`)
const crestSrc = await loadRaw(`${DIR}/piccadily-logo.png`)

const jobs: Array<{
  name: string
  img: Raw
  win: Frac
  ink: 'alpha' | 'dark'
  threshold: number
  mode: 'all' | 'largest'
  upscale: number
  blur: number
  grey?: boolean
  opts: Record<string, unknown>
}> = [
  // Brush logotype: the only piece that must come off the photograph.
  { name: 'calligraphy', img: rectified, win: { x0: 0.45, y0: 0.07, x1: 1, y1: 0.62 }, ink: 'dark', threshold: 125, mode: 'largest', upscale: 2, blur: 0.6, opts: BRUSH },
  // Typographic lockup, straight off the brand raster's alpha.
  { name: 'wordmark-indri', img: lockup, win: { x0: 0, y0: 0.0, x1: 1, y1: 0.36 }, ink: 'alpha', threshold: 128, mode: 'all', upscale: 3, blur: 0.5, opts: FINE },
  { name: 'line-single-malt', img: lockup, win: { x0: 0, y0: 0.38, x1: 1, y1: 0.57 }, ink: 'alpha', threshold: 128, mode: 'all', upscale: 3, blur: 0.5, opts: FINE },
  { name: 'line-indian-whisky', img: lockup, win: { x0: 0, y0: 0.58, x1: 1, y1: 0.76 }, ink: 'alpha', threshold: 128, mode: 'all', upscale: 3, blur: 0.5, opts: FINE },
  // Band lettering is dark type sitting on the gold panel; the panel itself is redrawn as vector.
  { name: 'band-text', img: lockup, win: { x0: 0.06, y0: 0.79, x1: 0.94, y1: 0.98 }, ink: 'dark', threshold: 110, mode: 'all', upscale: 3, blur: 0.5, opts: FINE },
  // Piccadily horse emblem only; the words below it are set as type.
  { name: 'crest', img: crestSrc, win: { x0: 0, y0: 0, x1: 1, y1: 0.58 }, ink: 'dark', threshold: 190, mode: 'all', upscale: 8, blur: 2.2, grey: true, opts: { threshold: 150, turdSize: 3, alphaMax: 1.2, optCurve: true, optTolerance: 0.4 } },
]

for (const j of jobs) {
  const comp = collectInk(j.img, windowOf(j.img, j.win), inkTest(j.img, j.ink, j.threshold), j.mode)
  const png = j.grey
    ? await greyPng(j.img, comp, j.upscale, j.blur)
    : await maskPng(j.img, comp, j.upscale, j.blur)
  const svg = await trace(png, j.opts)
  await writeFile(`${DIR}/${j.name}.svg`, svg)
  const w = comp.x1 - comp.x0
  const h = comp.y1 - comp.y0
  console.log(
    `${j.name.padEnd(20)} ${String(comp.pixels.length).padStart(7)}px  bbox ${w}x${h}  aspect ${(w / h).toFixed(3)}  ${(svg.length / 1024).toFixed(1)}kB`,
  )
}
