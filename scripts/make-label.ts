/**
 * Builds the Indri front-label texture as pure vector, then rasterises once.
 *
 * Every mark is either traced artwork (see trace-artwork.ts) or type converted to
 * outlines with opentype.js, so the label stays crisp at any texture size. Element
 * positions were measured off the rectified product photo and are expressed as
 * fractions of the paper, so changing LABEL_W rescales everything coherently.
 *
 *   bun scripts/make-label.ts
 */
import sharp from 'sharp'
import opentype from 'opentype.js'
import { readFileSync } from 'node:fs'

const DIR = 'assets/label-src'
const OUT = 'public/images/bottle-label.png'

/**
 * Element positions below are in the coordinate frame of the rectified photo
 * (assets/label-src/label-rectified.png), which covers a 156-degree arc of the
 * bottle. The paper itself wraps further than the photo can see, so the texture is
 * widened to a 180-degree arc and the measured frame is centred inside it. Working
 * in the measured frame keeps every number traceable to something observed.
 */
const WIN_W = 1544
const WIN_H = 2109
const WIN_ARC = 156
const PAPER_ARC = 180

const PAPER_W = (WIN_W * PAPER_ARC) / WIN_ARC
const WIN_OFFSET = (PAPER_W - WIN_W) / 2
const ASPECT = PAPER_W / WIN_H

const LABEL_W = 2048
const LABEL_H = Math.round(LABEL_W / ASPECT)

/** Measured-frame pixel -> texture pixel. */
const PX = (xw: number) => ((xw + WIN_OFFSET) / PAPER_W) * LABEL_W
const PY = (yw: number) => (yw / WIN_H) * LABEL_H

/**
 * The real label carries the brand's five-senses line. It reads as authentic fine
 * print at render scale rather than as messaging, but the client declined the motif
 * as site copy — so it stays switchable without touching the layout.
 */
const SHOW_FIVE_SENSES = true

const INK = '#12100e'
const PAPER = '#f7f4ec'

const font = (f: string) => opentype.parse(readFileSync(`${DIR}/../fonts/${f}`).buffer as ArrayBuffer)
const REGULAR = font('CormorantGaramond-Regular.ttf')
const MEDIUM = font('CormorantGaramond-Medium.ttf')
const SEMIBOLD = font('CormorantGaramond-SemiBold.ttf')
const ITALIC = font('CormorantGaramond-Italic.ttf')

type Anchor = 'start' | 'middle' | 'end'

/** opentype has no tracking, so glyphs are advanced by hand. Returns outline + width. */
function typeset(
  f: opentype.Font,
  text: string,
  size: number,
  tracking = 0,
): { d: string; width: number } {
  const scale = size / f.unitsPerEm
  const glyphs = f.stringToGlyphs(text)
  let x = 0
  const parts: string[] = []
  glyphs.forEach((g, i) => {
    const p = g.getPath(x, 0, size)
    const d = p.toPathData(2)
    if (d) parts.push(d)
    x += (g.advanceWidth ?? 0) * scale
    if (i < glyphs.length - 1) x += tracking
  })
  return { d: parts.join(' '), width: x }
}

function text(
  f: opentype.Font,
  str: string,
  opts: { x: number; y: number; size: number; tracking?: number; anchor?: Anchor; fill?: string },
) {
  const { d, width } = typeset(f, str, opts.size, opts.tracking ?? 0)
  const anchor: Anchor = opts.anchor ?? 'start'
  const dx = anchor === 'middle' ? -width / 2 : anchor === 'end' ? -width : 0
  return `<g transform="translate(${(opts.x + dx).toFixed(2)} ${opts.y.toFixed(2)})"><path d="${d}" fill="${opts.fill ?? INK}"/></g>`
}

/** Pulls the path data and viewBox out of a potrace document so it can be re-placed. */
function traced(name: string) {
  const svg = readFileSync(`${DIR}/${name}.svg`, 'utf8')
  const vb = svg.match(/viewBox="([\d.\s-]+)"/)
  const wh = svg.match(/width="([\d.]+)(?:pt)?"\s+height="([\d.]+)(?:pt)?"/)
  let w: number
  let h: number
  if (vb) {
    const [, , vw, vh] = vb[1].trim().split(/\s+/).map(Number)
    w = vw
    h = vh
  } else if (wh) {
    w = Number(wh[1])
    h = Number(wh[2])
  } else throw new Error(`${name}: no viewBox or size`)
  const paths = [...svg.matchAll(/<path[^>]*\sd="([^"]+)"/g)].map((m) => m[1])
  const inner = svg.match(/<g([^>]*)>/)
  // potrace separates counters by winding, so the rule has to travel with the path.
  const rule = /fill-rule="evenodd"/.test(svg) ? 'evenodd' : 'nonzero'
  return { d: paths.join(' '), w, h, rule, gAttrs: inner ? inner[1] : '' }
}

/** Places traced artwork into a target box, preserving aspect. */
function art(name: string, box: { x: number; y: number; w?: number; h?: number }, fill = INK) {
  const a = traced(name)
  const s = box.w != null ? box.w / a.w : box.h! / a.h
  // potrace emits a flipped, scaled group; re-derive the transform from the raw path box.
  const m = a.gAttrs.match(/transform="([^"]+)"/)
  const g = m ? ` transform="${m[1]}"` : ''
  return `<g transform="translate(${box.x.toFixed(2)} ${box.y.toFixed(2)}) scale(${s.toFixed(6)})"><g${g}><path d="${a.d}" fill="${fill}" fill-rule="${a.rule}"/></g></g>`
}

function artBox(name: string) {
  const a = traced(name)
  return { w: a.w, h: a.h }
}

// ── layout ──────────────────────────────────────────────────────────────────────
// X/Y take fractions of the *texture*; PX/PY take measured-frame pixels.
const X = (u: number) => u * LABEL_W
const Y = (v: number) => v * LABEL_H

/** Paper side margins, outside the printed design. */
const RULE_L = 0.028
const RULE_R = 0.972

const rule = (v: number, sw = 0.0016, opacity = 0.85) =>
  `<line x1="${X(RULE_L).toFixed(1)}" y1="${PY(v * WIN_H).toFixed(1)}" x2="${X(RULE_R).toFixed(1)}" y2="${PY(v * WIN_H).toFixed(1)}" stroke="${INK}" stroke-width="${(sw * LABEL_W).toFixed(2)}" opacity="${opacity}"/>`

const dashRule = (v: number) =>
  `<line x1="${X(RULE_L).toFixed(1)}" y1="${Y(v).toFixed(1)}" x2="${X(RULE_R).toFixed(1)}" y2="${Y(v).toFixed(1)}" stroke="${INK}" stroke-width="${(0.0014 * LABEL_W).toFixed(2)}" stroke-dasharray="${(0.008 * LABEL_W).toFixed(1)} ${(0.006 * LABEL_W).toFixed(1)}" opacity="0.8"/>`

const vDash = (u: number, v0: number, v1: number) =>
  `<line x1="${X(u).toFixed(1)}" y1="${Y(v0).toFixed(1)}" x2="${X(u).toFixed(1)}" y2="${Y(v1).toFixed(1)}" stroke="${INK}" stroke-width="${(0.0020 * LABEL_W).toFixed(2)}" stroke-dasharray="${(0.009 * LABEL_W).toFixed(1)} ${(0.007 * LABEL_W).toFixed(1)}" opacity="0.85"/>`

/** Statutory cell dividers, measured off the rectified photo. */
const DIV_1 = PX(450) / LABEL_W
const DIV_2 = PX(945) / LABEL_W
const CENTRE = PX(764) / LABEL_W

const body: string[] = [
  // Piccadily crest block, upper left
  art('crest', { x: PX(159), y: PY(105), w: PX(286) - PX(159) }),
  text(MEDIUM, 'PICCADILY', { x: PX(217), y: PY(308), size: LABEL_H * 0.0215, tracking: LABEL_W * 0.0072, anchor: 'middle' }),
  text(REGULAR, '\u2013  SINCE : 1967  \u2013', { x: PX(219), y: PY(347), size: LABEL_H * 0.0104, tracking: LABEL_W * 0.0024, anchor: 'middle' }),

  // brush logotype and its bindu
  `<circle cx="${PX(937).toFixed(1)}" cy="${PY(138).toFixed(1)}" r="${((PX(982) - PX(893)) / 2).toFixed(1)}" fill="#b21e28" transform="scale(1)"/>`,
  art('calligraphy', { x: PX(734), y: PY(207), w: PX(1496) - PX(734) }),

  // primary lockup
  art('wordmark-indri', { x: PX(32), y: PY(784), w: PX(674) - PX(32) }, 'url(#goldText)'),
  art('line-single-malt', { x: PX(34), y: PY(1021), w: PX(685) - PX(34) }),
  art('line-indian-whisky', { x: PX(28), y: PY(1129), w: PX(688) - PX(28) }),

  // provenance strip
  rule(0.657),
  text(MEDIUM, 'NON CHILL-FILTERED', { x: X(RULE_L + 0.006), y: Y(0.695), size: LABEL_H * 0.0163, tracking: LABEL_W * 0.0013 }),
  text(MEDIUM, 'NO ADDED COLOUR', { x: X(RULE_R - 0.006), y: Y(0.695), size: LABEL_H * 0.0163, tracking: LABEL_W * 0.0013, anchor: 'end' }),
  rule(0.705),
]

if (SHOW_FIVE_SENSES) {
  body.push(
    text(ITALIC, 'Indri in Sanskrit Refers to The Five Senses or Indriya', { x: X(CENTRE), y: Y(0.7435), size: LABEL_H * 0.0208, anchor: 'middle' }),
    text(MEDIUM, 'SMELL  \u2022  TASTE  \u2022  TOUCH  \u2022  SIGHT  \u2022  SOUND', { x: X(CENTRE), y: Y(0.7865), size: LABEL_H * 0.0186, tracking: LABEL_W * 0.0028, anchor: 'middle' }),
  )
}

const GOLD_V0 = 0.798
const GOLD_V1 = 0.858

body.push(
  rule(0.793),
  // gold expression band, full bleed across the paper
  `<rect x="0" y="${Y(GOLD_V0).toFixed(1)}" width="${LABEL_W}" height="${(Y(GOLD_V1) - Y(GOLD_V0)).toFixed(1)}" fill="url(#goldBand)"/>`,
  art('band-text', { x: X(CENTRE) - (PX(1180) - PX(430)) / 2, y: Y(0.812), w: PX(1180) - PX(430) }),
  rule(0.862),

  // statutory row
  vDash(DIV_1, 0.874, 0.936),
  vDash(DIV_2, 0.874, 0.936),
  text(REGULAR, '46 % v/v', { x: X((RULE_L + DIV_1) / 2), y: Y(0.9235), size: LABEL_H * 0.0242, anchor: 'middle' }),
  text(MEDIUM, 'NET QTY.', { x: X((DIV_1 + DIV_2) / 2), y: Y(0.8955), size: LABEL_H * 0.0140, tracking: LABEL_W * 0.0010, anchor: 'middle' }),
  text(REGULAR, '750 ml', { x: X((DIV_1 + DIV_2) / 2), y: Y(0.9295), size: LABEL_H * 0.0262, anchor: 'middle' }),
  text(REGULAR, '80.5\u00b0 Proof', { x: X((DIV_2 + RULE_R) / 2), y: Y(0.9235), size: LABEL_H * 0.0232, anchor: 'middle' }),
  dashRule(0.9415),
  text(SEMIBOLD, 'PRODUCE OF INDIA', { x: X(CENTRE), y: Y(0.9755), size: LABEL_H * 0.0140, tracking: LABEL_W * 0.0026, anchor: 'middle' }),
)

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${LABEL_W}" height="${LABEL_H}" viewBox="0 0 ${LABEL_W} ${LABEL_H}">
  <defs>
    <linearGradient id="goldBand" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0"    stop-color="#8a6118"/>
      <stop offset="0.10" stop-color="#c9a353"/>
      <stop offset="0.26" stop-color="#e8d49a"/>
      <stop offset="0.42" stop-color="#c49a44"/>
      <stop offset="0.60" stop-color="#dcc07e"/>
      <stop offset="0.80" stop-color="#b8882f"/>
      <stop offset="1"    stop-color="#7d5514"/>
    </linearGradient>
    <linearGradient id="goldText" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0"    stop-color="#d8ab5c"/>
      <stop offset="0.45" stop-color="#c08f3c"/>
      <stop offset="1"    stop-color="#9d6c25"/>
    </linearGradient>
    <linearGradient id="paperShade" x1="0" y1="0" x2="1" y2="0.2">
      <stop offset="0"    stop-color="#ffffff" stop-opacity="0.0"/>
      <stop offset="0.5"  stop-color="#ffffff" stop-opacity="0.35"/>
      <stop offset="1"    stop-color="#e7dfcd" stop-opacity="0.30"/>
    </linearGradient>
  </defs>
  <rect width="100%" height="100%" fill="${PAPER}"/>
  <rect width="100%" height="100%" fill="url(#paperShade)"/>
  ${body.join('\n  ')}
</svg>`

// Faint woven-paper tooth so the label doesn't read as flat digital white.
const NW = 512
const noise = Buffer.alloc(NW * NW * 4)
let seed = 20260906
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296)
for (let y = 0; y < NW; y++) {
  for (let x = 0; x < NW; x++) {
    const weave = (Math.sin(x * 1.7) + Math.sin(y * 1.9)) * 2.0
    const v = 128 + weave + (rnd() - 0.5) * 14
    const p = (y * NW + x) * 4
    noise[p] = noise[p + 1] = noise[p + 2] = Math.max(0, Math.min(255, v))
    noise[p + 3] = 26
  }
}

const base = await sharp(Buffer.from(svg), { density: 72 }).png().toBuffer()
const tooth = await sharp(noise, { raw: { width: NW, height: NW, channels: 4 } })
  .resize(LABEL_W, LABEL_H, { kernel: 'nearest' })
  .png()
  .toBuffer()

await sharp(base)
  .composite([{ input: tooth, blend: 'overlay' }])
  .png({ compressionLevel: 9 })
  .toFile(OUT)

const meta = await sharp(OUT).metadata()
console.log(`${OUT}: ${meta.width}x${meta.height}  aspect ${(meta.width! / meta.height!).toFixed(4)}`)
console.log(`five-senses lines: ${SHOW_FIVE_SENSES ? 'on' : 'off'}`)

// ── capsule ─────────────────────────────────────────────────────────────────────
/**
 * The neck capsule, unwrapped. The mesh maps u=0.5 to the front of the bottle, so
 * the logotype sits at the centre of the texture and the seam falls at the back.
 * Ridge bands are painted rather than modelled — at capsule scale the geometry
 * would cost triangles nobody can see.
 */
const CAP_W = 1024
const CAP_H = 512
const capArt = traced('calligraphy')
const capLogoH = CAP_H * 0.40
const capLogoW = (capArt.w / capArt.h) * capLogoH

const ridge = (v: number, h: number, col: string, op: number) =>
  `<rect x="0" y="${(v * CAP_H).toFixed(1)}" width="${CAP_W}" height="${(h * CAP_H).toFixed(1)}" fill="${col}" opacity="${op}"/>`

const capSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${CAP_W}" height="${CAP_H}" viewBox="0 0 ${CAP_W} ${CAP_H}">
  <defs>
    <linearGradient id="capSheen" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0"    stop-color="#000000" stop-opacity="0.55"/>
      <stop offset="0.28" stop-color="#3a3632" stop-opacity="0.25"/>
      <stop offset="0.5"  stop-color="#4a453f" stop-opacity="0.10"/>
      <stop offset="0.72" stop-color="#3a3632" stop-opacity="0.25"/>
      <stop offset="1"    stop-color="#000000" stop-opacity="0.55"/>
    </linearGradient>
    <linearGradient id="capGold" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0"   stop-color="#e6bb6a"/>
      <stop offset="0.5" stop-color="#c89a3f"/>
      <stop offset="1"   stop-color="#a97c28"/>
    </linearGradient>
  </defs>
  <rect width="100%" height="100%" fill="#0d0c0b"/>
  <rect width="100%" height="100%" fill="url(#capSheen)"/>
  ${ridge(0.07, 0.012, '#5a544c', 0.5)}
  ${ridge(0.105, 0.010, '#000000', 0.6)}
  ${ridge(0.155, 0.012, '#5a544c', 0.45)}
  ${ridge(0.19, 0.010, '#000000', 0.55)}
  ${ridge(0.90, 0.014, '#5a544c', 0.35)}
  <g transform="translate(${(CAP_W / 2 - capLogoW / 2).toFixed(1)} ${(CAP_H * 0.42).toFixed(1)}) scale(${(capLogoH / capArt.h).toFixed(6)})">
    <path d="${capArt.d}" fill="url(#capGold)" fill-rule="${capArt.rule}"/>
  </g>
</svg>`

const CAP_OUT = 'public/images/bottle-cap.png'
await sharp(Buffer.from(capSvg), { density: 72 }).png({ compressionLevel: 9 }).toFile(CAP_OUT)
const capMeta = await sharp(CAP_OUT).metadata()
console.log(`${CAP_OUT}: ${capMeta.width}x${capMeta.height}`)
