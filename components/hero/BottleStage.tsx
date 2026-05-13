'use client'

import { useEffect, useState } from 'react'
import dynamic from 'next/dynamic'
import Image from 'next/image'
import type { MotionValue } from 'framer-motion'
import { useReducedMotion } from 'framer-motion'
import { webglAvailable } from '@/lib/utils'

const BottleCanvas = dynamic(() => import('@/components/hero/BottleCanvas'), {
  ssr: false,
  loading: () => <FallbackBottle />,
})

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
  const [webgl, setWebgl] = useState(false)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    setWebgl(webglAvailable())
    const id = setTimeout(() => setReady(true), 350)
    return () => clearTimeout(id)
  }, [])

  if (reduced || !webgl) return <FallbackBottle />

  return (
    <div className="absolute inset-0">
      {ready && <BottleCanvas accent={accent} scroll={scroll} />}
    </div>
  )
}
