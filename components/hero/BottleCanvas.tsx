'use client'

import { Suspense, useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { ContactShadows, Environment, Lightformer } from '@react-three/drei'
import type { MotionValue } from 'framer-motion'
import * as THREE from 'three'
import Bottle from '@/components/hero/GltfBottle'
import Particles from '@/components/hero/Particles'

type Props = { accent: string; scroll: MotionValue<number> }
type CanvasProps = Props & { onReady?: () => void }

/**
 * Sits inside Suspense, so its effect only runs once the model and its textures have
 * resolved. That is the moment the stage can fade in without showing an empty bottle.
 */
function SignalReady({ onReady }: { onReady?: () => void }) {
  useEffect(() => {
    onReady?.()
  }, [onReady])
  return null
}

function smooth(a: number, b: number, v: number) {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

function Rig({ accent, scroll }: Props) {
  const group = useRef<THREE.Group>(null)
  const idle = useRef(0)
  // ?bottle-front parks the idle rotation so QA can shoot the label square-on.
  const front = useMemo(
    () => typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('bottle-front'),
    [],
  )

  useFrame((state, delta) => {
    if (!group.current) return
    if (!front) idle.current += delta * 0.14
    const p = scroll.get()
    const wide = state.size.width >= 1024
    const narrow = state.size.width < 768

    const tumbleRise = smooth(0.08, 0.2, p)
    const tumbleFall = smooth(0.3, 0.42, p)
    const tumble = tumbleRise * (1 - tumbleFall)
    const handoff = smooth(0.42, 0.5, p)

    const s = (1.05 + tumble * 0.42 - handoff * 0.1) * (narrow ? 0.9 : 1)
    const baseX = (wide ? 1.15 : 0) * (1 - tumbleRise)
    const targetX = THREE.MathUtils.lerp(baseX, wide ? -0.5 : -0.2, handoff)
    const targetY = -1.38 + handoff * 0.1

    const spin = idle.current * 0.6 + p * Math.PI * 2
    const nearest = Math.round(spin / (Math.PI * 2)) * Math.PI * 2

    group.current.rotation.y = THREE.MathUtils.lerp(spin, nearest, handoff)
    group.current.rotation.z = tumble * -0.5 + handoff * -0.35
    group.current.rotation.x = THREE.MathUtils.lerp(
      group.current.rotation.x,
      state.pointer.y * -0.07,
      0.06,
    )
    group.current.scale.set(s, s, s)
    group.current.position.x = THREE.MathUtils.lerp(
      group.current.position.x,
      targetX + state.pointer.x * 0.12,
      0.08,
    )
    group.current.position.y = THREE.MathUtils.lerp(group.current.position.y, targetY, 0.08)
  })

  return (
    <group ref={group} position={[0, -1.38, 0]} scale={1.05}>
      <Bottle accent={accent} />
    </group>
  )
}

export default function BottleCanvas({ accent, scroll, onReady }: CanvasProps) {
  return (
    <Canvas
      dpr={[1, 2]}
      camera={{ position: [0, 0.15, 6.2], fov: 35 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping
      }}
    >
      <ambientLight intensity={0.24} color="#ffe8c4" />
      <spotLight position={[4, 6, 4]} angle={0.5} penumbra={1} intensity={2.1} color="#ffd9a0" />
      <directionalLight position={[-5, 3, -4]} intensity={1.2} color="#C8892A" />
      {/* Grazing key from the front-left is what lights the label paper. */}
      <directionalLight position={[-2.2, 1.4, 5]} intensity={1.5} color="#fff4e2" />
      <pointLight position={[0, 1.2, -3]} intensity={0.7} color="#A15C2B" />

      <Suspense fallback={null}>
        <Rig accent={accent} scroll={scroll} />
        <SignalReady onReady={onReady} />
        <Particles />
        <ContactShadows position={[0, -1.42, 0]} opacity={0.55} scale={7} blur={2.6} far={3} color="#000000" />
        {/*
          Transmission refracts the environment, so this is doing real work now rather
          than only lighting — hence the higher resolution and the tall soft strips,
          which give the glass the vertical highlights a studio softbox would.
        */}
        <Environment resolution={256} frames={1}>
          <Lightformer intensity={1.6} position={[0, 2, 4]} scale={[6, 3, 1]} color="#fff2dd" />
          <Lightformer form="rect" intensity={1.7} position={[-2.6, 0.6, 3]} rotation-y={0.5} scale={[1.1, 5, 1]} color="#fffaf0" />
          <Lightformer form="rect" intensity={1.1} position={[2.8, 0.4, 2.4]} rotation-y={-0.6} scale={[0.8, 4.5, 1]} color="#ffe7c2" />
          <Lightformer intensity={1.3} position={[-4, 1, -2]} rotation-y={0.6} scale={[4, 2, 1]} color="#C8892A" />
          <Lightformer intensity={0.9} position={[4, 0, -2]} rotation-y={-0.6} scale={[3, 2, 1]} color="#8a5a20" />
        </Environment>
      </Suspense>
    </Canvas>
  )
}
