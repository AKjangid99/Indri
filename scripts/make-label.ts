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

/** Paper aspect (width / height), measured from the rectified label. */
const ASPECT = 0.765
const LABEL_W = 2048
const LABEL_H = Math.round(LABEL_W / ASPECT)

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

// ── layout, as fractions of the paper ───────────────────────────────────────────
const X = (u: number) => u * LABEL_W
const Y = (v: number) => v * LABEL_H

const RULE_L = 0.035
const RULE_R = 0.965

const rule = (v: number, sw = 0.0016, opacity = 0.85) =>
  `<line x1="${X(RULE_L).toFixed(1)}" y1="${Y(v).toFixed(1)}" x2="${X(RULE_R).toFixed(1)}" y2="${Y(v).toFixed(1)}" stroke="${INK}" stroke-width="${(sw * LABEL_W).toFixed(2)}" opacity="${opacity}"/>`

const dashRule = (v: number) =>
  `<line x1="${X(RULE_L).toFixed(1)}" y1="${Y(v).toFixed(1)}" x2="${X(RULE_R).toFixed(1)}" y2="${Y(v).toFixed(1)}" stroke="${INK}" stroke-width="${(0.0016 * LABEL_W).toFixed(2)}" stroke-dasharray="${(0.009 * LABEL_W).toFixed(1)} ${(0.007 * LABEL_W).toFixed(1)}" opacity="0.8"/>`

const vDash = (u: number, v0: number, v1: number) =>
  `<line x1="${X(u).toFixed(1)}" y1="${Y(v0).toFixed(1)}" x2="${X(u).toFixed(1)}" y2="${Y(v1).toFixed(1)}" stroke="${INK}" stroke-width="${(0.0022 * LABEL_W).toFixed(2)}" stroke-dasharray="${(0.010 * LABEL_W).toFixed(1)} ${(0.008 * LABEL_W).toFixed(1)}" opacity="0.85"/>`

const crestBox = artBox('crest')
const calliBox = artBox('calligraphy')
const indriBox = artBox('wordmark-indri')
const smBox = artBox('line-single-malt')
const iwBox = artBox('line-indian-whisky')
const btBox = artBox('band-text')

const GOLD_V0 = 0.798
const GOLD_V1 = 0.858
const DIV_1 = 0.3005
const DIV_2 = 0.6072

const body: string[] = [
  // Piccadily crest block, upper left
  art('crest', { x: X(0.1202), y: Y(0.0498), w: X(0.1989 - 0.1202) }),
  text(MEDIUM, 'PICCADILY', { x: X(0.156), y: Y(0.1460), size: LABEL_H * 0.0215, tracking: LABEL_W * 0.0085, anchor: 'middle' }),
  text(REGULAR, '–  SINCE : 1967  –', { x: X(0.156), y: Y(0.1645), size: LABEL_H * 0.0104, tracking: LABEL_W * 0.0028, anchor: 'middle' }),

  // brush logotype and its bindu
  `<circle cx="${X(0.6023).toFixed(1)}" cy="${Y(0.0654).toFixed(1)}" r="${(0.0276 * LABEL_W).toFixed(1)}" fill="#b21e28"/>`,
  art('calligraphy', { x: X(0.4764), y: Y(0.0982), w: X(0.9486 - 0.4764) }),

  // primary lockup
  art('wordmark-indri', { x: X(0.0415), y: Y(0.3717), w: X(0.4393 - 0.0415) }, 'url(#goldText)'),
  art('line-single-malt', { x: X(0.0427), y: Y(0.4841), w: X(0.4461 - 0.0427) }),
  art('line-indian-whisky', { x: X(0.0390), y: Y(0.5353), w: X(0.4480 - 0.0390) }),

  // provenance strip
  rule(0.657),
  text(MEDIUM, 'NON CHILL-FILTERED', { x: X(RULE_L + 0.004), y: Y(0.695), size: LABEL_H * 0.0163, tracking: LABEL_W * 0.0015 }),
  text(MEDIUM, 'NO ADDED COLOUR', { x: X(RULE_R - 0.004), y: Y(0.695), size: LABEL_H * 0.0163, tracking: LABEL_W * 0.0015, anchor: 'end' }),
  rule(0.705),
]

if (SHOW_FIVE_SENSES) {
  body.push(
    text(ITALIC, 'Indri in Sanskrit Refers to The Five Senses or Indriya', { x: X(0.5), y: Y(0.7435), size: LABEL_H * 0.0208, anchor: 'middle' }),
    text(MEDIUM, 'SMELL  •  TASTE  •  TOUCH  •  SIGHT  •  SOUND', { x: X(0.5), y: Y(0.7865), size: LABEL_H * 0.0186, tracking: LABEL_W * 0.0032, anchor: 'middle' }),
  )
}

body.push(
  rule(0.793),
  // gold expression band
  `<rect x="0" y="${Y(GOLD_V0).toFixed(1)}" width="${LABEL_W}" height="${(Y(GOLD_V1) - Y(GOLD_V0)).toFixed(1)}" fill="url(#goldBand)"/>`,
  art('band-text', { x: X(0.5) - X(0.5 * 0.585), y: Y(0.812), w: X(0.585) }),
  rule(0.862),

  // statutory row
  vDash(DIV_1, 0.874, 0.936),
  vDash(DIV_2, 0.874, 0.936),
  text(REGULAR, '46 % v/v', { x: X(DIV_1 / 2), y: Y(0.9235), size: LABEL_H * 0.0242, anchor: 'middle' }),
  text(MEDIUM, 'NET QTY.', { x: X((DIV_1 + DIV_2) / 2), y: Y(0.8955), size: LABEL_H * 0.0140, tracking: LABEL_W * 0.0012, anchor: 'middle' }),
  text(REGULAR, '750 ml', { x: X((DIV_1 + DIV_2) / 2), y: Y(0.9295), size: LABEL_H * 0.0262, anchor: 'middle' }),
  text(REGULAR, '80.5° Proof', { x: X((DIV_2 + 1) / 2), y: Y(0.9235), size: LABEL_H * 0.0232, anchor: 'middle' }),
  dashRule(0.9415),
  text(SEMIBOLD, 'PRODUCE OF INDIA', { x: X(0.5), y: Y(0.9755), size: LABEL_H * 0.0140, tracking: LABEL_W * 0.0030, anchor: 'middle' }),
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
