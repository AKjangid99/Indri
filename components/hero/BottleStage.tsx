'use client'

import { Component, useCallback, useEffect, useState, type ReactNode } from 'react'
import dynamic from 'next/dynamic'
import Image from 'next/image'
import type { MotionValue } from 'framer-motion'
import { webglAvailable } from '@/lib/utils'

// No loading placeholder: a static bottle that pops out for the 3D one reads as a
// glitch on landing. The stage stays empty until the model is ready, then fades in.
const BottleCanvas = dynamic(() => import('@/components/hero/BottleCanvas'), { ssr: false })

function FallbackBottle() {
  return (
    <div className="absolute inset-0 flex items-center justify-center portrait:bottom-[15%] portrait:top-[38%] landscape:left-1/2">
      <div className="relative h-full w-full max-w-[420px] landscape:h-[62vh]">
        <Image
          src="/images/hero-fallback.jpg"
          alt="Indri Trini single malt bottle beside a poured glass in low amber light"
          fill
          priority
          sizes="(max-width: 420px) 100vw, 420px"
          className="object-contain"
        />
      </div>
    </div>
  )
}

// A driver can refuse the actual antialiased context even after a successful
// capability probe. Keep the rest of the page usable if that or the GLB fails.
class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? <FallbackBottle /> : this.props.children
  }
}

type Props = { accent: string; scroll: MotionValue<number>; running: boolean; reduced: boolean }

export default function BottleStage({ accent, scroll, running, reduced }: Props) {
  // null while undetermined, so we never flash the fallback before knowing.
  const [webgl, setWebgl] = useState<boolean | null>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    if (!reduced) setWebgl(webglAvailable())
  }, [reduced])

  const onReady = useCallback(() => setReady(true), [])
  const onLost = useCallback(() => setWebgl(false), [])

  // The static image is for people who genuinely cannot see the 3D one.
  if (reduced || webgl === false) return <FallbackBottle />
  if (webgl === null) return <div className="absolute inset-0" />

  return (
    <SceneBoundary>
      <div
        className="absolute inset-0 transition-opacity duration-[900ms] ease-luxe"
        style={{ opacity: ready ? 1 : 0 }}
      >
        <BottleCanvas accent={accent} scroll={scroll} running={running} onReady={onReady} onLost={onLost} />
      </div>
    </SceneBoundary>
  )
}
