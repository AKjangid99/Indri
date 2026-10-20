# INDRI — The Spirit of India, Distilled.

A luxury, art-directed marketing site for Indri Single Malt Indian Whisky
(Piccadily Distilleries). Next.js 14 App Router · React 18 · TypeScript ·
Tailwind · Framer Motion · react-three-fiber · Lenis · Playwright visual QA.

## Run

```bash
bun install          # or: npm install
bun run assets       # prepares /public/images (copies, resizes, Dru cutout)
bun run dev          # http://localhost:3000
```

Production:

```bash
bun run build && bun run start
```

Checks:

```bash
bun run typecheck    # tsc --noEmit
bun run qa           # Playwright visual QA harness (5 viewport widths)
```

`qa` honours `PORT` / `BASE_URL`, so it can run against an already-running dev
server: `BASE_URL=http://localhost:3100 bun run qa`.

## Hero bottle pipeline

Three scripts, run in order. All outputs are committed, so this only needs
re-running when a source asset changes.

```bash
bun run artwork      # product photo -> traced SVG artwork
bun run label        # SVG artwork + type -> public/images/bottle-label.png
bun run model        # scan + label -> public/models/indri_bottle_textured.glb
```

**`artwork`** rectifies the Indri close-up — the bottle in it is tilted and the
label is wrapped around a cylinder, so it de-rotates and applies an inverse
cylindrical unwrap — then isolates ink by connected component and traces it with
potrace. The brush logotype comes off the photo; the typographic lockup and the
Piccadily crest come off clean brand rasters. Vector output means the label can
be rasterised at any size instead of upscaling a photograph.

**`label`** composes those SVGs with Cormorant Garamond converted to outlines by
opentype.js. Element positions are expressed in the coordinate frame of the
rectified photo (`WIN_W`/`WIN_H` in the script), so every number is traceable to
something measured. `SHOW_FIVE_SENSES` toggles the two fine-print lines carrying
the five-senses motif without disturbing the layout.

**`model`** rebuilds the bottle as a lathe. The source scan is 205k triangles
with no normals and roughly half its faces wound inward, which shades as
blotches; it measures as a surface of revolution to within 1.2% at every height,
so the script extracts the radial profile, smooths it with an edge-preserving
filter (a plain blur would round off the characteristic shoulder knee) and
lathes it. The finished model has 40,000 triangles with analytic normals. The label rides on its own
partial-cylinder shell whose wrap arc is derived from the texture aspect, so the
artwork never stretches. The glass and liquid are separate meshes. The generator
rejects reversed winding and zero-area triangles before writing the GLB.

Materials stay plain PBR in the GLB so it remains valid glTF; `GltfBottle.tsx`
promotes them at runtime.

### Glass, spirit and refraction

The bottle is a clear shell with a thin wall, a thick base and a domed punt.
The generator uses model units for the wall and base dimensions.

Which material carries the transmission matters: three.js will not refract one
transmissive material through another, so the **spirit** is transmissive (IOR
1.36, the value for an ethanol-water mix at 46% ABV) and the **glass shell** is a
thin alpha-blended surface carrying Fresnel and specular at IOR 1.52. That keeps
the whisky volumetric, which is the thing worth spending the effect on.

Attenuation takes a single scalar thickness, which renders flat, so a generated
depth ramp is fed in as a `thicknessMap`: pale at the meniscus, richer near the
base. The amber is solved rather than eyeballed — the ritual video's whisky
measures `#c69552`, and because attenuation is exponential the attenuation colour
is that target raised to the inverse of thickness/distance.

A clear bottle on an obsidian page has nothing to refract, so the environment
carries a warm backdrop panel behind the bottle stand-ing in for the video's white
studio wall, plus rim kickers to draw the silhouette.

### Level free surface

The whisky volume is built past its rest level and clipped by a world-horizontal
plane, so the surface stays level however the bottle tumbles. The exposed cut is
filled by a disc: within the straight body a horizontal slice through a tilted
cylinder is a true ellipse (semi-minor `r`, semi-major `r/cos tilt`), so the disc
is scaled rather than rebuilt. Height and tilt both lag, which reads as inertia
settling. This needs `gl.localClippingEnabled`.

The disc's radius is **not** a runtime constant. `prepare-bottle.ts` emits the
whisky column's bore profile to `data/bottle-fill.json` and the runtime samples it
at the height the plane actually cuts. A hand-copied constant went stale once when
the fill level was raised and left the disc wider than the bottle; emitting it
keeps the two from drifting, and sampling at the real cut height also keeps the
disc correct while the level is still settling.

Append `?bottle-front` to any URL to park the idle rotation square-on, which is
what the bottle screenshots use:

```bash
BASE_URL=http://localhost:3100 bunx playwright test tests/bottle-shots.spec.ts
```

Note that transmission is expensive under software WebGL — on a machine without
a GPU the full QA suite runs several minutes per viewport and back-to-back
viewports can exhaust the renderer. Run a single width when debugging.

## Rendering and scroll performance

The hero retains the loaded WebGL scene for reverse scrolling. Its render loop and
carousel pause while the document is hidden or after the bottle fades out at 56%
of the hero scroll range. The upright bottle reuses its contact shadow when its
position and tilt have settled. The shadow updates live during the tumble.

The silent pour uses the original H.264 stream from `video/example.mov`. Rebuild
the web copy without re-encoding by running

```bash
ffmpeg -i video/example.mov -map 0:v:0 -c:v copy -movflags +faststart public/video/ritual.mp4
```

`RitualVideo.tsx` maps scroll to the 149 frames of this edit. If the clip changes,
check frame count, timestamps and the first-frame pose in `BottleCanvas.tsx`.
While a seek is in progress, the player waits for completion and then uses the
most recent scroll position. Only photos near the viewport track parallax.

Run `bunx playwright test tests/hero-performance.spec.ts` to check that WebGL
draws stop and resume, video seeking follows scroll in both directions and
reduced motion skips the video and model downloads.

## Visual QA harness

`tests/visual-qa.spec.ts` loads the site headless at 1920 / 1440 / 1024 / 768 / 390,
captures full-page + per-section screenshots into `tests/__shots__/<width>/`,
and asserts (no baselines, no pixel-diffing during build):

- no horizontal overflow (`scrollWidth <= innerWidth + 1`)
- zero console / page errors
- every `<img>` complete with `naturalWidth > 0`
- hero shows a WebGL canvas **or** the image fallback
- no element extends past the viewport right edge (clipped ancestors honored)
- keyboard Tab produces a visible gold focus ring

The preloader is skipped in QA via a `sessionStorage` flag set by the harness.

## Image assets in /public/images

Drop-in slots (regenerated by `bun run assets` from the source files in the
repo root):

| File | Source | Used in |
|---|---|---|
| `hero-fallback.jpg` | trinity-2.jpg | hero (no-WebGL / reduced motion) |
| `trini.webp` | 02.webp | 01 Trini block |
| `dru.webp` | Indri+Dru-3.webp | 02 Dru block |
| `dru.png` | 448953-big.jpg (AI matting) | spare cutout |
| `diwali.webp` | Indri Diwali 700ml webp | 03 Diwali block |
| `diwali-festive.jpg` | Diwali-Final-Banner-2025.jpg | festive interlude |
| `heritage.webp` | img_5031.webp | heritage portrait |
| `terroir.jpg` | pexels-…2767086.jpg (resized 2800w) | terroir full-bleed |
| `elevate.jpg` | elevate.jpg | CTA backdrop |
| `bottle-label.png` | `bun run label` (not a photo) | hero bottle label texture |

Replace any slot with a higher-res photo of the same name and the site picks
it up with no code changes.

## Notes

- `lenis` is the maintained successor of `@studio-freight/lenis` (same API).
- Dru background removal uses `@imgly/background-removal-node` (local ONNX).
- Reduced-motion users get simple fades and the static bottle image; the 3D
  canvas, particles and parallax are disabled.
- Brand facts are limited to verified claims (awards, casks, ABV, provenance);
  the site never celebrates intoxication and carries the responsibility line.
