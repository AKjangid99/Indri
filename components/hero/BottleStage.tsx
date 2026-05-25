'use client'

import { useCallback, useEffect, useState } from 'react'
import dynamic from 'next/dynamic'
import Image from 'next/image'
import type { MotionValue } from 'framer-motion'
import { useReducedMotion } from 'framer-motion'
import { webglAvailable } from '@/lib/utils'

// No loading placeholder: a static bottle that pops out for the 3D one reads as a
// glitch on landing. The stage stays empty until the model is ready, then fades in.
const BottleCanvas = dynamic(() => import('@/components/hero/BottleCanvas'), { ssr: false })

function FallbackBottle() {
  return (
    <div className="absolute inset-0 flex items-center justify-center">
      <div className="relative h-[52vh] w-full max-w-[420px] md:h-[62vh]">
        <Image
          src="/images/hero-fallback.jpg"
          alt="Indri Trini single malt bottle beside a poured glass in low amber light"
          fill
          priority
          sizes="(max-width: 1024px) 90vw, 60vw"
          className="object-contain"
        />
      </div>
    </div>
  )
}

type Props = { accent: string; scroll: MotionValue<number> }

export default function BottleStage({ accent, scroll }: Props) {
  const reduced = useReducedMotion()
  // null while undetermined, so we never flash the fallback before knowing.
  const [webgl, setWebgl] = useState<boolean | null>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    setWebgl(webglAvailable())
  }, [])

  const onReady = useCallback(() => setReady(true), [])

  // The static image is for people who genuinely cannot see the 3D one.
  if (reduced || webgl === false) return <FallbackBottle />
  if (webgl === null) return <div className="absolute inset-0" />

  return (
    <div
      className="absolute inset-0 transition-opacity duration-[900ms] ease-luxe"
      style={{ opacity: ready ? 1 : 0 }}
    >
      <BottleCanvas accent={accent} scroll={scroll} onReady={onReady} />
    </div>
  )
}
