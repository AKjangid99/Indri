'use client'

import Image from 'next/image'
import { motion } from 'framer-motion'
import { EASE, VIEWPORT } from '@/lib/motion'
import Eyebrow from '@/components/ui/Eyebrow'

export default function FestiveInterlude() {
  return (
    <section id="festive" className="relative flex h-[68vh] items-end overflow-hidden md:h-[76vh]">
      <motion.div
        className="absolute inset-0 will-change-transform"
        initial={{ scale: 1.12 }}
        whileInView={{ scale: 1.02 }}
        viewport={VIEWPORT}
        transition={{ duration: 6, ease: EASE }}
      >
        <Image
          src="/images/diwali-festive.jpg"
          alt="Diwali Collector’s Edition bottle and box on a palace terrace with painted elephants and lanterns"
          fill
          sizes="100vw"
          className="object-cover object-center"
        />
      </motion.div>
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(to top, #0B0B0C 4%, rgba(11,11,12,0.35) 40%, rgba(11,11,12,0.55) 100%)',
        }}
        aria-hidden="true"
      />

      <div className="relative mx-auto w-full max-w-shell px-5 pb-16 md:px-8 md:pb-20">
        <Eyebrow>The Diwali Collector’s Series</Eyebrow>
        <motion.p
          className="font-display mt-5 max-w-2xl text-3xl font-medium leading-tight text-cream md:text-5xl"
          initial={{ opacity: 0, y: 32 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={VIEWPORT}
          transition={{ duration: 1.1, ease: EASE, delay: 0.15 }}
        >
          A celebration, bottled once a year.
        </motion.p>
      </div>
    </section>
  )
}
