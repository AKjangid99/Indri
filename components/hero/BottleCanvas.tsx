'use client'

import { memo, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { ContactShadows, Environment, Lightformer } from '@react-three/drei'
import type { MotionValue } from 'framer-motion'
import * as THREE from 'three'
import Bottle from '@/components/hero/GltfBottle'
import Particles from '@/components/hero/Particles'

type Props = { accent: string; scroll: MotionValue<number> }
type CanvasProps = Props & { running: boolean; onReady: () => void; onLost: () => void }

/**
 * Sits inside Suspense, so its effect only runs once the model and its textures have
 * resolved. That is the moment the stage can fade in without showing an empty bottle.
 */
function SignalReady({ onReady }: { onReady: () => void }) {
  useEffect(() => {
    onReady()
  }, [onReady])
  return null
}

function smooth(a: number, b: number, v: number) {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

/**
 * Pose of the bottle in the first frame of the ritual video, measured off that frame
 * by principal-axis analysis of the bottle silhouette. Used to land the 3D bottle on
 * top of the filmed one so the cross-fade reads as one continuous object rather than
 * two bottles ghosting through each other.
 */
const VIDEO = {
  frame: { w: 900, h: 720 },
  tipX: 530,
  tipY: 30,
  baseX: 335,
  baseY: 576,
  /**
   * Refinement on the raw silhouette measurement, found by cross-correlating the
   * rendered 3D mask against the rendered video frame (IoU 0.64 -> 0.72). The raw
   * axis endpoints sit slightly off because the silhouette extremes include the
   * capsule apex and the base shadow.
   */
  calibX: -12,
  calibY: 17.3,
}

/** Bottle extent along its own axis in Rig-local units, from the model's Y range. */
const MODEL_MIN_Y = -0.9985
const MODEL_MAX_Y = 0.9589
const BOTTLE_OFFSET_Y = 1.47
const BOTTLE_SCALE = 1.5
const LOCAL_BASE = BOTTLE_OFFSET_Y + BOTTLE_SCALE * MODEL_MIN_Y
const LOCAL_TIP = BOTTLE_OFFSET_Y + BOTTLE_SCALE * MODEL_MAX_Y
const LOCAL_LEN = LOCAL_TIP - LOCAL_BASE
const LOCAL_MID = (LOCAL_TIP + LOCAL_BASE) / 2

type Match = { x: number; y: number; scale: number; tilt: number }

/**
 * Solves the Rig transform that puts the model exactly where the video's bottle is.
 * Derived from the viewport on resize — the video is
 * object-contain, so its framing shifts with the container's aspect.
 */
function matchVideoPose(vw: number, vh: number, camera: THREE.PerspectiveCamera): Match {
  const contain = Math.min(vw / VIDEO.frame.w, vh / VIDEO.frame.h)
  const ox = (vw - VIDEO.frame.w * contain) / 2
  const oy = (vh - VIDEO.frame.h * contain) / 2

  // Screen space -> world space on the z = 0 plane the bottle sits in.
  const dist = camera.position.z
  const halfH = Math.tan(((camera.fov / 2) * Math.PI) / 180) * dist
  const halfW = halfH * (vw / vh)
  const toWorld = (sx: number, sy: number) => ({
    x: ((sx - vw / 2) / (vw / 2)) * halfW,
    y: camera.position.y + ((vh / 2 - sy) / (vh / 2)) * halfH,
  })

  const cx = VIDEO.calibX * contain
  const cy = VIDEO.calibY * contain
  const tip = toWorld(ox + VIDEO.tipX * contain + cx, oy + VIDEO.tipY * contain + cy)
  const base = toWorld(ox + VIDEO.baseX * contain + cx, oy + VIDEO.baseY * contain + cy)

  const dx = tip.x - base.x
  const dy = tip.y - base.y
  const scale = Math.hypot(dx, dy) / LOCAL_LEN
  // Axis measured from vertical; negative rotation.z leans the tip to the right.
  const tilt = -Math.atan2(dx, dy)

  // Undo the rotation of the model's own midpoint to get the group origin.
  const midLocal = LOCAL_MID * scale
  return {
    scale,
    tilt,
    x: (tip.x + base.x) / 2 + midLocal * Math.sin(tilt),
    y: (tip.y + base.y) / 2 - midLocal * Math.cos(tilt),
  }
}

/**
 * The grounding shadow belongs under the hero bottle, not under the filmed one — it
 * floats in mid-air against a white set — so it lifts away with the handoff.
 */
function Grounding({ scroll, live }: { scroll: MotionValue<number>; live: boolean }) {
  const ref = useRef<THREE.Group>(null)
  const mat = useRef<THREE.Material | null>(null)

  useFrame(({ size }) => {
    if (ref.current) ref.current.position.y = restingY(size.width, size.height, scroll.get()) - 0.04
    if (!mat.current) {
      ref.current?.traverse((o) => {
        const m = (o as THREE.Mesh).material as THREE.Material | undefined
        if (m && 'opacity' in m) mat.current = m
      })
    }
    if (mat.current) mat.current.opacity = 0.55 * (1 - smooth(0.42, 0.5, scroll.get()))
  }, -1)

  return (
    <ContactShadows
      ref={ref}
      frames={live ? Infinity : 1}
      position={[0, -1.42, 0]}
      opacity={0.55}
      scale={7}
      blur={2.6}
      far={3}
      color="#000000"
    />
  )
}

function restingY(width: number, height: number, progress: number) {
  return -1.38 + (width <= height ? 0.26 * (1 - smooth(0.04, 0.14, progress)) : 0)
}

function Rig({ accent, scroll }: Props) {
  const group = useRef<THREE.Group>(null)
  const idle = useRef(0)
  const [liveShadow, setLiveShadow] = useState(true)
  const { width, height } = useThree((s) => s.size)
  const camera = useThree((s) => s.camera)
  const match = useMemo(
    () => matchVideoPose(width, height, camera as THREE.PerspectiveCamera),
    [width, height, camera],
  )
  // ?bottle-front parks the idle rotation so QA can shoot the label square-on.
  const front = useMemo(
    () => typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('bottle-front'),
    [],
  )

  useFrame((state, delta) => {
    if (!group.current) return
    const p = scroll.get()
    const dt = Math.min(delta, 0.1)
    const portrait = width <= height
    const narrow = width < 768

    const tumbleRise = smooth(0.08, 0.2, p)
    const tumbleFall = smooth(0.3, 0.42, p)
    const tumble = tumbleRise * (1 - tumbleFall)
    const handoff = smooth(0.42, 0.5, p)

    // On tall screens keep the opening bottle below the headline. Restore
    // its full scale as the copy exits, before the tumble and video match.
    const stacked = portrait ? 1 - smooth(0.04, 0.14, p) : 0
    const full = (1.05 + tumble * 0.42) * (narrow ? 0.9 : 1)
    const free = THREE.MathUtils.lerp(full, 0.58, stacked)
    const s = THREE.MathUtils.lerp(free, match.scale, handoff)
    const baseX = (portrait ? 0 : Math.min(1.15, (0.85 * width) / height)) * (1 - tumbleRise)
    const targetX = THREE.MathUtils.lerp(baseX, match.x, handoff)
    const targetY = THREE.MathUtils.lerp(restingY(width, height, p), match.y, handoff)

    // Lock the destination for the entire crossfade. Rounding the changing
    // angle every frame could switch revolutions halfway through the turn.
    if (!front && p < 0.42) idle.current += dt * 0.084
    const turn = Math.PI * 2
    const spin = idle.current + p * turn
    const nearest = Math.round(idle.current / turn + 0.5) * turn

    group.current.rotation.y = THREE.MathUtils.lerp(spin, nearest, handoff)
    group.current.rotation.z = THREE.MathUtils.lerp(tumble * -0.5, match.tilt, handoff)
    // Pointer parallax and the positional damping both pull the bottle off the match,
    // so both are eased out as the handoff completes.
    const freedom = 1 - handoff
    // Preserve the 60 Hz feel on both slower devices and high-refresh panels.
    const follow = 1 - Math.pow(1 - THREE.MathUtils.lerp(0.08, 0.5, handoff), dt * 60)
    const pointerTilt = state.pointer.y * -0.07 * freedom
    const x = targetX + state.pointer.x * 0.12 * freedom
    group.current.rotation.x = THREE.MathUtils.lerp(
      group.current.rotation.x,
      pointerTilt,
      1 - Math.pow(0.94, dt * 60),
    )
    group.current.scale.setScalar(s)
    group.current.position.x = THREE.MathUtils.lerp(group.current.position.x, x, follow)
    group.current.position.y = THREE.MathUtils.lerp(group.current.position.y, targetY, follow)

    // Turning an upright round bottle leaves its footprint unchanged. Cache
    // the full-resolution contact shadow once translation and tilt have settled.
    const moving = handoff < 1 && (
      tumble > 0 || handoff > 0 ||
      Math.abs(group.current.position.x - x) > 0.0001 ||
      Math.abs(group.current.position.y - targetY) > 0.0001 ||
      Math.abs(group.current.rotation.x - pointerTilt) > 0.0001
    )
    if (moving !== liveShadow) setLiveShadow(moving)
  }, -1)

  return (
    <>
      <group ref={group} position={[0, -1.38, 0]} scale={1.05}>
        <Bottle accent={accent} />
      </group>
      <Grounding scroll={scroll} live={liveShadow} />
    </>
  )
}

export default function BottleCanvas({ accent, scroll, running, onReady, onLost }: CanvasProps) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const element = canvas.current
    element?.addEventListener('webglcontextlost', onLost)
    return () => element?.removeEventListener('webglcontextlost', onLost)
  }, [onLost])

  return (
    <Canvas
      ref={canvas}
      frameloop={running ? 'always' : 'never'}
      resize={{ scroll: false }}
      dpr={[1, 2]}
      camera={{ position: [0, 0.15, 6.2], fov: 35 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping
        // The whisky volume is clipped per-material to keep its surface level.
        gl.localClippingEnabled = true
      }}
    >
      <ambientLight intensity={0.24} color="#ffe8c4" />
      <spotLight position={[4, 6, 4]} angle={0.5} penumbra={1} intensity={2.1} color="#ffd9a0" />
      <directionalLight position={[-5, 3, -4]} intensity={1.2} color="#C8892A" />
      {/* Grazing key from the front-left is what lights the label paper. */}
      <directionalLight position={[-2.2, 1.4, 5]} intensity={1.5} color="#fff4e2" />
      <pointLight position={[0, 1.2, -3]} intensity={0.7} color="#A15C2B" />
      {/* Rim kickers: a clear bottle on a dark page needs its edges drawn. */}
      <directionalLight position={[-3.4, 1.2, -2.6]} intensity={1.8} color="#ffd9a0" />
      <directionalLight position={[3.6, 0.8, -2.2]} intensity={1.3} color="#ffe9c8" />

      <Suspense fallback={null}>
        <Rig accent={accent} scroll={scroll} />
        <SignalReady onReady={onReady} />
        <Particles />
        <Studio />
      </Suspense>
    </Canvas>
  )
}

// Keep the lightformers stable. Recreating the children of Environment
// recaptures all six faces of the cube map on each carousel change.
const Studio = memo(function Studio() {
  return (
    <Environment resolution={256} frames={1}>
      {/*
        The backdrop panel is the important one. Clear glass has nothing to show
        on a dark page, and transmission refracts the environment — so this stands
        in for the white studio wall the reference video is shot against, lighting
        the whisky from behind without lifting the page itself.
      */}
      <Lightformer
        form="rect"
        intensity={5.5}
        position={[0, 0.3, -3.2]}
        scale={[2.6, 4.6, 1]}
        color="#fff0d4"
      />
      <Lightformer intensity={1.4} position={[0, 2, 4]} scale={[6, 3, 1]} color="#fff2dd" />
      {/* Tall side strips read as softboxes down the glass edges. */}
      <Lightformer form="rect" intensity={2.0} position={[-2.6, 0.6, 2.6]} rotation-y={0.5} scale={[1.0, 5, 1]} color="#fffaf0" />
      <Lightformer form="rect" intensity={1.3} position={[2.8, 0.4, 2.2]} rotation-y={-0.6} scale={[0.8, 4.5, 1]} color="#ffe7c2" />
      <Lightformer intensity={1.1} position={[-4, 1, -2]} rotation-y={0.6} scale={[4, 2, 1]} color="#C8892A" />
      <Lightformer intensity={0.8} position={[4, 0, -2]} rotation-y={-0.6} scale={[3, 2, 1]} color="#8a5a20" />
    </Environment>
  )
})
