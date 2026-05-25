'use client'

import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'

type Props = { accent: string }

const MODEL = '/models/indri_bottle_textured.glb'

/** How far light travels through the spirit before the tint saturates. */
const SPIRIT_THICKNESS = 0.62
const SPIRIT_DISTANCE = 0.44

/**
 * Brand accents are mid-tone inks meant for type, and attenuation applies them
 * exponentially over distance. Used raw they crush to scarlet; merely lightened they
 * keep too much blue and go salmon. Whisky wants blue well below red and green, so
 * only the hue carries over and saturation/lightness are pinned to an amber range —
 * the three expressions stay distinguishable by warmth without leaving the family.
 */
const SPIRIT_SATURATION = 0.68
const SPIRIT_LIGHTNESS = 0.56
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
function upgrade(scene: THREE.Group, accent: string) {
  let spirit: THREE.MeshPhysicalMaterial | null = null

  scene.traverse((o) => {
    const mesh = o as THREE.Mesh
    if (!mesh.isMesh) return
    mesh.castShadow = false
    mesh.receiveShadow = false
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material]

    mats.forEach((m, i) => {
      const std = m as THREE.MeshStandardMaterial

      if (std.name === 'liquid' || std.name === 'glass') {
        const isSpirit = std.name === 'liquid'
        const next = new THREE.MeshPhysicalMaterial({
          name: std.name,
          // Empty neck glass has nothing behind it but a dark page, so full
          // transmission just fills it with refracted studio light and it reads as
          // frosted white. A dark tint with a little transmission gives what an empty
          // neck actually looks like on a dark set: near-black with hard speculars.
          color: new THREE.Color(isSpirit ? '#ffffff' : '#2b2018'),
          roughness: 0.04,
          metalness: 0,
          transmission: isSpirit ? 1 : 0.35,
          thickness: isSpirit ? SPIRIT_THICKNESS : 0.02,
          ior: 1.47,
          attenuationColor: isSpirit ? spiritColor(accent) : new THREE.Color('#e6e0d2'),
          attenuationDistance: isSpirit ? SPIRIT_DISTANCE : 40,
          // Glass gets its highlight from ior, not a coat. Clearcoat here only adds a
          // broad white specular that reads as frosted plastic.
          clearcoat: 0,
          envMapIntensity: isSpirit ? 0.7 : 0.55,
          side: THREE.FrontSide,
        })
        if (isSpirit) spirit = next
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

export default function GltfBottle({ accent }: Props) {
  const { scene } = useGLTF(MODEL)
  // Seeded with the current accent so the first frame is already right.
  const spirit = useMemo(() => upgrade(scene, accent), [scene])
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
    </group>
  )
}

useGLTF.preload(MODEL)
