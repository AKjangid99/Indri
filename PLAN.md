# INDRI — Single Malt Whisky · Build Plan

Luxury, art-directed marketing site for Indri Single Malt (Piccadily Distilleries).
Reference rhythm: klimtwine.com (structural pacing only — original identity).

## Stack
- Next.js 14 (App Router) + React 18 + TypeScript (strict)
- Tailwind CSS 3.4 (tokens from design system below)
- Framer Motion 11 — all reveals / stagger / parallax / page transitions
- three + @react-three/fiber 8 + @react-three/drei 9 — hero 3D only (fiber 8 = React 18 compat)
- `lenis` (maintained successor of @studio-freight/lenis) — smooth scroll
- @playwright/test — visual QA harness (capture + assert, no pixel-diff during build)
- sharp (dev) — asset prep: Dru background removal, terroir resize
- bun for install/run; scripts stay npm-compatible

## Design system
- Colors: --bg-obsidian #0B0B0C · --bg-charcoal #141210 · --amber #C8892A · --gold #D4A857
  --copper #A15C2B · --cream #F5EEDC · --cream-muted rgba(245,238,220,.66) · --hairline rgba(212,168,87,.18)
  Liquid gradient: linear-gradient(135deg,#A15C2B 0%,#C8892A 45%,#D4A857 100%)
- Type: Cormorant Garamond (display, 400/500/600, leading .95–1.05) · Inter (body/labels)
  Eyebrows: uppercase, ls .22em, 12–13px, gold. Hero clamp(64,9vw,160) · H2 clamp(40,5vw,88)
- Layout: max 1560px; gutters 32/20; section pad 120–160 / 72–96; radius 0–4px; dark-first, cream breaths
- Motion: ease cubic-bezier(.22,1,.36,1); reveal .8–1.1s; stagger .06–.1; word/line mask reveals;
  parallax ±8–14%; underline-grow links; magnetic buttons; reduced-motion → fades + image fallback

## Locked decisions (from client)
- Voice: heritage / terroir / understated luxury (NO five-senses motif — declined)
- Dru block uses real Dru photo (448953-big.jpg) with white studio bg removed → transparent PNG
- Terroir full-bleed = pexels-perfectlyimperfect-2767086.jpg (6000×4000), graded: obsidian scrim +
  warm duotone edges + grain + Ken Burns (real photo > generated artwork)
- Diwali block = 2023 PX-peated webp (matches copy); 2025 banner = festive full-bleed interlude
  with heavy scrim (box text stays ambient)
- No literal intoxication celebration (responsible marketing); "Enjoy responsibly" stays

## Asset mapping (source → public/images)
| Slot | Source | Out |
|---|---|---|
| Hero fallback | trinity-2.jpg | hero-fallback.jpg |
| 01 Trini | 02.webp | trini.webp |
| 02 Dru | 448953-big.jpg (bg removed) | dru.png |
| 03 Diwali | Indri_Diwali_..._700ml.webp | diwali.webp |
| Festive interlude | Diwali-Final-Banner-2025.jpg | diwali-festive.jpg |
| Heritage portrait | img_5031.webp | heritage.webp |
| Terroir | pexels-...-2767086.jpg (→2800w) | terroir.jpg |
| CTA backdrop | elevate.jpg | elevate.jpg |
Skipped: og-urhp-1762519994.jpg, Diwali-Final-Banner-2025-Mobile.jpg

## Sections (top→bottom)
0 Preloader (0→100 gold counter, serif line, mask-slide up, once/session)
1 Header (sticky transparent→frosted; INDRI wordmark; nav; gold CTA; overlay menu <900px)
2 Hero (word-split headline; R3F bottle: lathe + transmission glass + Lightformer env,
  pointer-lerp + scroll rotation, ember particles; 5s Trini→Dru→Diwali carousel w/ tint shift;
  dots; Suspense + dpr[1,2] + lazy mount; Image fallback for no-WebGL/reduced-motion)
3 Tagline band (cream; "Where the Himalayas meet the malt." line-mask)
4 Heritage (sticky heading "A village named Indri."; parallax portrait; counters 2022/6-row/3)
5 Showcase (01 Trini / 02 Dru / 03 Diwali; alternating; gold index; parallax bottle; hover lift+glow;
  bg warms obsidian→charcoal)
6 Terroir (full-bleed graded Ken Burns; "The land shaped the spirit."; India map SVG, Karnal pulse dot)
6.5 Festive interlude (2025 banner, scrim, "a celebration, bottled once a year")
7 Awards marquee (pause on hover; 2022 WWA · 2023 Double Gold Best in Show)
8 CTA ("Discover your expression."; magnetic Find a store / Join the cask society)
9 Footer (charcoal; big wordmark; columns; newsletter; © 2026; responsibility disclaimer)

## QA process
PASS 1 build → PASS 2 run harness (1920/1440/1024/768/390; full + per-section shots in
tests/__shots__/<w>/; assertions: no x-overflow, zero console/page errors, imgs loaded,
canvas-or-fallback, right-edge check honoring overflow-hidden ancestors, focus ring) →
PASS 3 vision review of shots → PASS 4 refine → PASS 5 re-run + tsc --noEmit + next build.

## Brand facts (never invent)
Indri village, Karnal, Haryana — Himalayan foothills, Yamuna basin · Piccadily Distilleries ·
indigenous 6-row barley, hand-harvested, family farmers · Trini: WWA Best Indian Single Malt 2022 ·
Diwali CE 2023: Double Gold Best in Show, Whiskies of the World · Trini casks: ex-bourbon,
French wine, PX sherry · Dru: cask strength 57.2%, bourbon oak, hand-selected casks,
nose mixed fruit/vanilla/honey/gentle spice, palate sweet fruit/vanilla/chocolate/citrus,
finish long chewable · Diwali: lightly peated PX sherry — smoke, raisin, dark chocolate, festive spice.
