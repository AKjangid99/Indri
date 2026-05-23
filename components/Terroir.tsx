'use client'

import { useRef } from 'react'
import Image from 'next/image'
import { motion, useScroll, useTransform } from 'framer-motion'
import Eyebrow from '@/components/ui/Eyebrow'
import MaskText from '@/components/ui/MaskText'
import Reveal from '@/components/ui/Reveal'
import IndiaMap from '@/components/IndiaMap'

export default function Terroir() {
  const ref = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  })
  const y = useTransform(scrollYProgress, [0, 1], ['-10%', '10%'])
  const scale = useTransform(scrollYProgress, [0, 0.5, 1], [1.16, 1.06, 1.0])

  return (
    <section
      ref={ref}
      id="terroir"
      className="relative flex min-h-[96vh] items-center overflow-hidden"
    >
      <motion.div style={{ y, scale }} className="absolute -inset-y-[12%] inset-x-0 will-change-transform">
        <Image
          src="/images/terroir.jpg"
          alt="Himalayan foothills — a glacial river winding through a valley beneath snow-wrapped peaks"
          fill
          priority={false}
          sizes="100vw"
          className="object-cover"
        />
      </motion.div>

      <div className="absolute inset-0 bg-obsidian/45" aria-hidden="true" />
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(to top, #0B0B0C 2%, rgba(11,11,12,0.25) 30%, rgba(11,11,12,0.15) 60%, rgba(11,11,12,0.7) 98%), radial-gradient(60% 50% at 80% 20%, rgba(161,92,43,0.18), transparent 70%)',
        }}
        aria-hidden="true"
      />

      <div className="relative mx-auto grid w-full max-w-shell grid-cols-1 items-center gap-16 px-5 py-32 md:px-8 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <Eyebrow>Terroir</Eyebrow>
          <h2 className="font-display mt-6 text-[clamp(34px,5.5vw,96px)] font-medium leading-[1.0] text-cream">
            <MaskText lines={['The land shaped', 'the spirit.']} />
          </h2>
          <Reveal delay={0.2}>
            <p className="mt-8 max-w-lg text-base leading-[1.7] text-cream/80 md:text-lg">
              Snowmelt rivers, alluvial soil and a sky that turns from furnace to
              frost — the Yamuna basin gives Indri its grain, its water and its
              patience.
            </p>
          </Reveal>
        </div>

        <div className="lg:col-span-5">
          <Reveal delay={0.15}>
            <IndiaMap />
          </Reveal>
        </div>
      </div>
    </section>
  )
}
