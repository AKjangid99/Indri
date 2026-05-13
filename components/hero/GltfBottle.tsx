'use client'

import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'

type Props = { accent: string }

export default function GltfBottle({ accent }: Props) {
  const { scene } = useGLTF('/models/indri_bottle_textured.glb')
  const target = useMemo(() => new THREE.Color(accent), [accent])
  const amber = useMemo<THREE.MeshStandardMaterial | null>(() => {
    let m: THREE.MeshStandardMaterial | null = null
    scene.traverse((o) => {
      const mesh = o as THREE.Mesh
      if (!mesh.isMesh) return
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
      for (const mm of mats) if (mm.name === 'amber') m = mm as THREE.MeshStandardMaterial
    })
    return m
  }, [scene])

  useFrame((_, delta) => {
    amber?.color.lerp(target, Math.min(1, delta * 3))
  })

  return (
    <group position={[0, 1.47, 0]} scale={1.5}>
      <primitive object={scene} />
    </group>
  )
}

useGLTF.preload('/models/indri_bottle_textured.glb')
