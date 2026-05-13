'use client'

import { useRef } from 'react'
import Image from 'next/image'
import { motion, useScroll, useTransform } from 'framer-motion'
import Eyebrow from '@/components/ui/Eyebrow'
import MaskText from '@/components/ui/MaskText'
import Reveal from '@/components/ui/Reveal'
import Counter from '@/components/ui/Counter'

export default function Heritage() {
  const imgRef = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({
    target: imgRef,
    offset: ['start end', 'end start'],
  })
  const y = useTransform(scrollYProgress, [0, 1], ['-8%', '8%'])
  const scale = useTransform(scrollYProgress, [0, 0.4], [1.08, 1])

  return (
    <section id="heritage" className="bg-obsidian px-5 py-24 md:px-8 md:py-40">
      <div className="mx-auto grid max-w-shell grid-cols-1 gap-14 lg:grid-cols-12 lg:gap-10">
        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-32">
            <Eyebrow>Heritage</Eyebrow>
            <h2 className="font-display mt-6 text-[clamp(34px,5vw,88px)] font-medium leading-[1.0] text-cream">
              <MaskText lines={['A village', 'named Indri.']} />
            </h2>
            <Reveal delay={0.2}>
              <p className="mt-8 max-w-sm text-base leading-relaxed text-cream-muted">
                In Karnal, Haryana, where the plains rise toward the Himalayas,
                Piccadily Distilleries keeps a quiet craft.
              </p>
            </Reveal>
          </div>
        </div>

        <div className="lg:col-span-7">
          <div ref={imgRef} className="relative h-[64vh] overflow-hidden md:h-[78vh]">
            <motion.div style={{ y, scale }} className="absolute inset-0 will-change-transform">
              <Image
                src="/images/heritage.webp"
                alt="Indri bottle and tube resting on jute among hand-harvested barley grains"
                fill
                sizes="(max-width: 1024px) 92vw, 56vw"
                className="object-cover"
              />
            </motion.div>
            <div
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-obsidian/60 via-transparent to-obsidian/20"
              aria-hidden="true"
            />
          </div>

          <div className="mt-12 space-y-6 text-base leading-[1.7] text-cream-muted md:text-lg">
            <Reveal>
              <p>
                Indri is made where it is named — in the village of Indri, Karnal
                district, in the foothills of the Himalayas near the Yamuna basin.
                The barley is indigenous six-row, hand-harvested by family farmers
                who have worked these fields for generations.
              </p>
            </Reveal>
            <Reveal delay={0.08}>
              <p>
                Northern heat and winter chill shape a subtropical maturation of
                their own: casks breathe deeper, spirit deepens faster, and every
                vatting carries the grain of the place it was grown.
              </p>
            </Reveal>
            <Reveal delay={0.16}>
              <p>
                Nothing is rushed, nothing is added — non-chill filtered, no added
                colour. Only time, wood and the village’s water.
              </p>
            </Reveal>
          </div>

          <Reveal delay={0.1} className="mt-16 grid grid-cols-1 gap-10 border-t border-hairline pt-10 sm:grid-cols-3">
            <div>
              <p className="font-display text-5xl font-medium text-gold md:text-6xl">
                <Counter value={2022} />
              </p>
              <p className="mt-3 text-xs uppercase tracking-eyebrow text-cream-muted">
                World Whiskies Awards
              </p>
            </div>
            <div>
              <p className="font-display text-5xl font-medium text-gold md:text-6xl">
                <Counter value={6} suffix="-row" />
              </p>
              <p className="mt-3 text-xs uppercase tracking-eyebrow text-cream-muted">
                Indigenous barley
              </p>
            </div>
            <div>
              <p className="font-display text-5xl font-medium text-gold md:text-6xl">
                <Counter value={3} />
              </p>
              <p className="mt-3 text-xs uppercase tracking-eyebrow text-cream-muted">
                Cask types
              </p>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  )
}
