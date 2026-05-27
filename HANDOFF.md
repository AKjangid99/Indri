# Handoff — where the bottle work stands

Pipeline and architecture live in `README.md`. This file is only the current state:
what is where, what is parked, and what would be expensive to rediscover.

## Position

- Branch **`ritual-3d`** — but this is *bottle* work, not ritual work. Run `git log --oneline -5`
  for the current head rather than trusting a hash written here.
- Base is `e855ccf` (phase 3). The whole 3D-ritual attempt is parked in `stash@{0}`.
- `main` is behind and does not have the fixes below.

## Parked: replacing the ritual video with 3D

Abandoned by decision, not by failure — but it got far enough to be worth keeping.
`stash@{0}` has a working tracker, timeline, cut-crystal tumbler, pour ribbon and a
Playwright IoU gate. It reached ~0.65 mean silhouette IoU against the footage with
pose registration provably optimal, and stalled on glassware realism: three.js will
not refract one transmissive surface through another, and on a white cyclorama clear
glass has almost no contrast without that. If it is ever revived, the recommendation
in the notes was to bake the tumbler offline rather than keep fighting the renderer.

`tmp-frames/` (untracked, 149 PNGs) is the extracted footage that work used. Safe to
delete; regenerate with `ffmpeg -i public/video/ritual.mov -vsync 0 tmp-frames/f%03d.png`.

## Done in this session

Three defects, separate causes. 1 and 2 are the whisky free surface; 3 is the profile.

**1. The surface disc cut out through the neck as a bright ellipse.** Its radius was a
hand-typed `0.131 - 0.018` — the profile's bore at `y = 0.40`, correct when the fill
sat at 0.37, never updated when phase 1 raised the fill to 0.62 where the bore is
0.088. The disc ended up 29% too wide, wider than the *outer* glass.

The real cause was the runtime holding its own copy of geometry the generator already
computes. `prepare-bottle.ts` now emits the bore profile to `data/bottle-fill.json`;
`GltfBottle.tsx` samples it at the height the plane actually cuts. That also fixes a
case the old constant could not: while the level is still settling the cut is not at
the rest height, and the neck tapers.

**2. The whisky sat too low and read as pressed down.** Measured off the reference,
not judged: the real whisky top is 14.0% of the bottle's length below the capsule tip
(model `y = 0.683`). The model had 4.1% headspace against the reference's 0.9%.
`FILL_Y` 0.62 → 0.68.

Raising it needs somewhere for the surface to go when the bottle tips, so
`LIQUID_MAX_Y` went 0.70 → 0.78 **with the radius clamped to the neck bore above the
capsule line** — the raw profile flares into the capsule up there, which is not bore
the whisky could occupy. Leaves 51° of headroom against a 29° maximum tumble.

**3. The side read as a thick white rim and the label stood off the glass.** The wall
was 2.89mm -- correct for a real spirits bottle -- but the shell does not refract, so
at the silhouette it renders as bright Fresnel instead of the amber a real bottle
shows through its own wall. `WALL` 0.018 -> 0.009 (1.45mm); the band at the silhouette
went from 9.1% of the radius to 4.0%. Separately `LABEL_LIFT` was 0.64mm against real
label stock of ~0.1mm, so at grazing angles the paper's silhouette jutted past the
bottle's outline; now 0.0008 (0.13mm), still clear of z-fighting.

## Things that cost real time to learn

- **three.js clipping keeps the half-space the normal points into.** `vClipPosition`
  is the *negated* view position, so the shader test reduces to `distanceToPoint > 0`.
  The bottle's plane normal is `(0,-1,0)` to keep the whisky below the surface.
- **`thickness` is scaled by world scale.** Geometry authored in small units loses its
  attenuation entirely and renders white.
- **Flipping `transmission` on a live material keeps the old shader program.** Build a
  new material instead of mutating.
- **Transmission refracts what the renderer already drew.** On an alpha canvas with
  nothing behind it, every transmissive surface comes out white.
- **Geometrically correct is not visually correct here.** Because the glass shell has
  no refraction, wall thickness and label lift both have to be set below their real
  values or they render as artefacts. Do not "fix" them back to physical numbers.
- The generator asserts winding *and* zero-area triangles. It throws on both; a silent
  skip once hid a whole apex fan of degenerate triangles for weeks.

## Rebuilding

```bash
bun scripts/prepare-bottle.ts    # GLB + data/bottle-fill.json  (must be re-run together)
bun scripts/make-label.ts        # label + capsule textures
bun scripts/trace-artwork.ts     # SVGs from the product photo (rarely needed)
npx tsc --noEmit
```

`data/bottle-fill.json` is generated and committed. Never hand-edit it, and never
re-introduce its numbers as constants in the runtime — that is exactly the bug above.

## Open

- Never verified on a GPU. Everything so far is software WebGL, so frame rate and
  colour on the M5 are unmeasured.
- Pre-existing ~140px horizontal overflow at 768px — offenders are the ritual `<video>`,
  showcase images and the parallax `will-change-transform` wrappers. Untouched by any
  of this work.
