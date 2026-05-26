'use client'

import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import fill from '@/data/bottle-fill.json'

type Props = { accent: string }

const MODEL = '/models/indri_bottle_textured.glb'

/** Liquid extent in the model's global V, used to drive the depth ramp. */
const LIQUID_V0 = 0.059
const LIQUID_V1 = 0.807

/**
 * Attenuation uses a single scalar thickness, so without this every part of the
 * spirit absorbs identically and it reads flat. Ramping thickness with depth below
 * the free surface is what gives whisky its gradient — pale at the meniscus,
 * saturated near the base.
 */
function depthRamp() {
  const N = 256
  const data = new Uint8Array(N * 4)
  for (let i = 0; i < N; i++) {
    const v = i / (N - 1)
    const t = Math.min(1, Math.max(0, (LIQUID_V1 - v) / (LIQUID_V1 - LIQUID_V0)))
    // Narrow range: the reference stays golden near the base rather than going
    // red, so the gradient is a lift in richness, not a slide into another hue.
    const g = Math.round((0.70 + 0.30 * Math.pow(t, 0.65)) * 255)
    data[i * 4] = data[i * 4 + 1] = data[i * 4 + 2] = g
    data[i * 4 + 3] = 255
  }
  const tex = new THREE.DataTexture(data, 1, N)
  tex.flipY = false
  tex.wrapS = THREE.ClampToEdgeWrapping
  tex.wrapT = THREE.ClampToEdgeWrapping
  tex.minFilter = THREE.LinearFilter
  tex.magFilter = THREE.LinearFilter
  tex.needsUpdate = true
  return tex
}

/** How far light travels through the spirit before the tint saturates. */
const SPIRIT_THICKNESS = 0.72
const SPIRIT_DISTANCE = 0.39

/**
 * Brand accents are mid-tone inks meant for type, and attenuation applies them
 * exponentially over distance. Used raw they crush to scarlet; merely lightened they
 * keep too much blue and go salmon. Whisky wants blue well below red and green, so
 * only the hue carries over and saturation/lightness are pinned to an amber range —
 * the three expressions stay distinguishable by warmth without leaving the family.
 */
/**
 * Solved rather than eyeballed. Attenuation is exponential, so the rendered ratios
 * are the attenuation colour raised to thickness/distance (~1.6 here). Target is the
 * mean whisky measured off the ritual video, #c69552 — G/R 0.75, B/R 0.41 — which
 * inverts to an attenuation colour of roughly (1, 0.84, 0.57): near-full saturation
 * but light, because the exponent does the deepening.
 */
const SPIRIT_SATURATION = 0.95
const SPIRIT_LIGHTNESS = 0.70
/** Cask amber, ~38deg. Accent hues are pulled toward it so none reads as fruit juice. */
const WHISKY_HUE = 38 / 360
const HUE_PULL = 0.45

function spiritColor(accent: string, out = new THREE.Color()) {
  out.set(accent)
  const hsl = { h: 0, s: 0, l: 0 }
  out.getHSL(hsl)
  const h = THREE.MathUtils.lerp(hsl.h, WHISKY_HUE, HUE_PULL)
  return out.setHSL(h, SPIRIT_SATURATION, SPIRIT_LIGHTNESS)
}

/**
 * The GLB carries plain PBR factors so it stays a valid glTF. Glass is promoted here
 * to a physical transmissive material, which is what makes it read as a bottle of
 * whisky rather than tinted plastic: light passes through and picks up colour from
 * attenuation over distance, so thin edges stay bright and the body deepens.
 */
function upgrade(scene: THREE.Group, accent: string, thicknessMap: THREE.Texture) {
  let spirit: THREE.MeshPhysicalMaterial | null = null

  scene.traverse((o) => {
    const mesh = o as THREE.Mesh
    if (!mesh.isMesh) return
    mesh.castShadow = false
    mesh.receiveShadow = false
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material]

    mats.forEach((m, i) => {
      const std = m as THREE.MeshStandardMaterial

      // Clear bottle glass. Its own IOR does the refracting; the whisky is a
      // separate volume behind it rather than a tint baked into this surface.
      if (std.name === 'glass') {
        const next = new THREE.MeshPhysicalMaterial({
          name: 'glass',
          color: new THREE.Color('#ffffff'),
          roughness: 0.03,
          metalness: 0,
          // Not transmissive: three.js will not refract one transmissive material
          // through another, and the spirit is the volume worth spending it on. The
          // shell keeps its Fresnel and specular, which is most of what reads as
          // glass anyway, and does not occlude the whisky behind it.
          transmission: 0,
          transparent: true,
          opacity: 0.07,
          depthWrite: false,
          ior: 1.52,
          clearcoat: 0,
          envMapIntensity: 0.95,
          side: THREE.FrontSide,
        })
        if (Array.isArray(mesh.material)) mesh.material[i] = next
        else mesh.material = next
        std.dispose()
        return
      }

      /**
       * The whisky. Three.js will not refract one transmissive material through
       * another, so the spirit is opaque and lands in the pass the glass's
       * transmission samples — that is what makes it visible through the bottle.
       * Depth is carried by vertex colour baked in the generator rather than by
       * real absorption, and the low roughness gives the free surface its mirror.
       */
      if (std.name === 'liquid') {
        const next = new THREE.MeshPhysicalMaterial({
          name: 'liquid',
          color: new THREE.Color('#ffffff'),
          // Baked depth would double-count now that attenuation does it properly.
          vertexColors: false,
          roughness: 0.035,
          metalness: 0,
          transmission: 1,
          thickness: SPIRIT_THICKNESS,
          ior: 1.36,
          attenuationColor: spiritColor(accent),
          attenuationDistance: SPIRIT_DISTANCE,
          thicknessMap,
          clearcoat: 0,
          // With a warm backdrop panel behind the bottle this is now carrying the
          // glow through the spirit rather than washing it with neutral studio white.
          envMapIntensity: 0.55,
          side: THREE.FrontSide,
        })
        spirit = next
        if (Array.isArray(mesh.material)) mesh.material[i] = next
        else mesh.material = next
        std.dispose()
        return
      }

      if (std.name === 'label') {
        const map = std.map
        if (map) {
          map.colorSpace = THREE.SRGBColorSpace
          map.anisotropy = 16
          map.generateMipmaps = true
          map.minFilter = THREE.LinearMipmapLinearFilter
          map.magFilter = THREE.LinearFilter
          map.needsUpdate = true
        }
        std.roughness = 0.72
        std.metalness = 0
        std.envMapIntensity = 0.5
        // Paper is opaque and sits proud of the glass; no blending, no sorting games.
        std.transparent = false
        std.side = THREE.FrontSide
        return
      }

      if (std.name === 'cap') {
        const map = std.map
        if (map) {
          map.colorSpace = THREE.SRGBColorSpace
          map.anisotropy = 16
          map.needsUpdate = true
        }
        std.roughness = 0.38
        std.metalness = 0.15
        std.envMapIntensity = 0.8
        std.side = THREE.FrontSide
      }
    })
  })

  return spirit as THREE.MeshPhysicalMaterial | null
}

/**
 * Fill geometry, emitted by scripts/prepare-bottle.ts.
 *
 * This used to be two hand-copied constants. The radius was read off the profile at
 * the fill height of the day, and when the fill was later raised into the neck the
 * radius stayed behind at its old value -- leaving the free surface 29% wider than
 * the neck, wider even than the outer glass, so it cut out through the silhouette as
 * a hard bright ellipse. Reading the generator's own numbers removes the chance of
 * that drifting again.
 */
const FILL_Y = fill.fillY

/** Inner radius of the whisky column at a local height, from the emitted profile. */
function fillRadiusAt(y: number) {
  const t = (y - fill.floorY) / (fill.liquidMaxY - fill.floorY)
  const f = Math.min(1, Math.max(0, t)) * (fill.radii.length - 1)
  const i = Math.min(fill.radii.length - 2, Math.floor(f))
  return fill.radii[i] + (fill.radii[i + 1] - fill.radii[i]) * (f - i)
}

/**
 * Keeps the whisky's free surface level while the bottle tumbles.
 *
 * The volume is built past its rest level and clipped by a world-horizontal plane,
 * so however the bottle rotates the spirit stays flat on top — the thing your eye
 * checks first. The exposed cut is filled by a disc held horizontal in world space;
 * within the straight body a horizontal slice through a tilted cylinder is a true
 * ellipse (semi-minor r, semi-major r/cos tilt), so the disc is scaled rather than
 * rebuilt. Height and tilt both lag, which reads as inertia settling instead of
 * liquid welded to the glass.
 */
function useLevelSurface(spirit: THREE.MeshPhysicalMaterial | null) {
  const plane = useMemo(() => new THREE.Plane(new THREE.Vector3(0, -1, 0), 0), [])
  const disc = useRef<THREE.Mesh>(null)
  const state = useRef({ h: 0, tilt: 0, ready: false })

  const scratch = useMemo(
    () => ({
      origin: new THREE.Vector3(),
      quat: new THREE.Quaternion(),
      scale: new THREE.Vector3(),
      axis: new THREE.Vector3(),
      fill: new THREE.Vector3(),
      u: new THREE.Vector3(),
      v: new THREE.Vector3(),
      up: new THREE.Vector3(0, 1, 0),
      world: new THREE.Matrix4(),
      basis: new THREE.Matrix4(),
      inv: new THREE.Matrix4(),
    }),
    [],
  )

  useEffect(() => {
    if (spirit) spirit.clippingPlanes = [plane]
  }, [spirit, plane])

  useFrame((_, delta) => {
    const mesh = disc.current
    const parent = mesh?.parent
    if (!mesh || !parent) return

    parent.updateWorldMatrix(true, false)
    const k = scratch
    parent.matrixWorld.decompose(k.origin, k.quat, k.scale)
    const s = k.scale.x
    k.axis.set(0, 1, 0).applyQuaternion(k.quat)

    // World height of the bottle's own fill point. Following it keeps the amount of
    // spirit believable as the bottle tips; the plane stays horizontal regardless, so
    // the surface never rotates with the glass.
    k.fill.set(0, FILL_Y, 0).applyMatrix4(parent.matrixWorld)
    const targetH = k.fill.y
    const targetTilt = Math.acos(THREE.MathUtils.clamp(k.axis.y, -1, 1))

    const st = state.current
    if (!st.ready) {
      st.h = targetH
      st.tilt = targetTilt
      st.ready = true
    }
    const follow = 1 - Math.exp(-delta * 7)
    st.h += (targetH - st.h) * follow
    st.tilt += (targetTilt - st.tilt) * follow
    plane.constant = st.h

    // Horizontal basis: X along the bottle's lean, Z straight up.
    if (Math.abs(k.axis.x) < 1e-5 && Math.abs(k.axis.z) < 1e-5) k.u.set(1, 0, 0)
    else k.u.set(k.axis.x, 0, k.axis.z).normalize()
    k.v.crossVectors(k.up, k.u).normalize()

    // Local height the horizontal plane actually cuts the bottle's axis at. While the
    // level is still settling this is not FILL_Y, and the neck tapers, so the disc is
    // sized from where the cut really is rather than from where it will end up.
    const localCut = Math.abs(k.axis.y) < 1e-4 ? FILL_Y : (st.h - k.origin.y) / (s * k.axis.y)
    const rFill = fillRadiusAt(localCut)

    const cos = Math.max(0.3, Math.cos(st.tilt))
    const rMajor = (s * rFill) / cos
    const rMinor = s * rFill

    k.basis.makeBasis(
      k.u.clone().multiplyScalar(rMajor),
      k.v.clone().multiplyScalar(rMinor),
      k.up.clone(),
    )
    // Circle geometry lies in XY with unit radius, so the basis above both orients
    // and sizes it; only the centre still has to be placed.
    k.world.copy(k.basis)
    k.world.setPosition(k.origin.x + (st.h - k.origin.y) * (k.axis.x / (k.axis.y || 1e-6)), st.h, k.origin.z + (st.h - k.origin.y) * (k.axis.z / (k.axis.y || 1e-6)))

    k.inv.copy(parent.matrixWorld).invert()
    mesh.matrixAutoUpdate = false
    mesh.matrix.multiplyMatrices(k.inv, k.world)
    mesh.matrixWorldNeedsUpdate = true
  })

  return disc
}

export default function GltfBottle({ accent }: Props) {
  const { scene } = useGLTF(MODEL)
  // Seeded with the current accent so the first frame is already right.
  const ramp = useMemo(depthRamp, [])
  const spirit = useMemo(() => upgrade(scene, accent, ramp), [scene, ramp])
  const surface = useLevelSurface(spirit)
  const target = useMemo(() => new THREE.Color(), [])

  useEffect(() => {
    spiritColor(accent, target)
  }, [accent, target])

  // Expression changes tint the spirit itself rather than the glass surface.
  useFrame((_, delta) => {
    spirit?.attenuationColor.lerp(target, Math.min(1, delta * 2.4))
  })

  return (
    <group position={[0, 1.47, 0]} scale={1.5}>
      <primitive object={scene} />
      {/* Free surface. Unit circle; the frame loop supplies orientation and size. */}
      <mesh ref={surface} renderOrder={2}>
        <circleGeometry args={[1, 96]} />
        {/*
          The meniscus. Real spirit mirrors the room at grazing angles but is still
          whisky face-on, so reflectivity stays modest — cranked up it reads as a
          disc of chrome sitting in the neck.
        */}
        <meshPhysicalMaterial
          color={spiritColor(accent).multiplyScalar(0.62)}
          roughness={0.14}
          metalness={0}
          reflectivity={0.3}
          envMapIntensity={0.5}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  )
}

useGLTF.preload(MODEL)
