'use client'

import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

const COUNT = 170

export default function Particles() {
  const points = useRef<THREE.Points>(null)

  const { positions, speeds } = useMemo(() => {
    const positions = new Float32Array(COUNT * 3)
    const speeds = new Float32Array(COUNT)
    for (let i = 0; i < COUNT; i++) {
      const r = 1.2 + Math.random() * 1.8
      const a = Math.random() * Math.PI * 2
      positions[i * 3] = Math.cos(a) * r
      positions[i * 3 + 1] = -1.4 + Math.random() * 4.6
      positions[i * 3 + 2] = Math.sin(a) * r * 0.7 - 0.4
      speeds[i] = 0.08 + Math.random() * 0.22
    }
    return { positions, speeds }
  }, [])

  useFrame((_, delta) => {
    const attr = points.current?.geometry.attributes.position
    if (!attr) return
    const dt = Math.min(delta, 0.1)
    for (let i = 0; i < COUNT; i++) {
      let y = attr.getY(i) + speeds[i] * dt
      if (y > 3.4) y = -1.5
      attr.setY(i, y)
    }
    attr.needsUpdate = true
  })

  return (
    <points ref={points} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} usage={THREE.DynamicDrawUsage} />
      </bufferGeometry>
      <pointsMaterial
        size={0.028}
        color="#D4A857"
        transparent
        opacity={0.8}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
        sizeAttenuation
      />
    </points>
  )
}
