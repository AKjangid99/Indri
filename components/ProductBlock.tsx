'use client'

import { useRef } from 'react'
import Image from 'next/image'
import { motion, useScroll, useTransform } from 'framer-motion'
import type { Expression } from '@/lib/data'
import GoldLink from '@/components/ui/GoldLink'
import Reveal from '@/components/ui/Reveal'

type Props = { expression: Expression; flip: boolean }

export default function ProductBlock({ expression, flip }: Props) {
  const imgRef = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({
    target: imgRef,
    offset: ['start end', 'end start'],
  })
  const y = useTransform(scrollYProgress, [0, 1], ['9%', '-9%'])
  const scale = useTransform(scrollYProgress, [0, 0.35], [1.06, 1])

  const aspect = expression.id === 'dru' ? 'aspect-[4/3]' : 'aspect-[4/5]'
  const cap = expression.id === 'diwali' ? 'max-w-[420px] md:max-w-[500px]' : 'max-w-[640px]'

  return (
    <motion.article
      initial={{ backgroundColor: '#0B0B0C' }}
      whileInView={{ backgroundColor: '#141210' }}
      viewport={{ once: true, margin: '-25% 0px' }}
      transition={{ duration: 1.4, ease: 'easeInOut' }}
      className="border-t border-hairline py-24 md:py-36"
    >
      <div className="mx-auto grid max-w-shell grid-cols-1 items-center gap-14 px-5 md:px-8 lg:grid-cols-12 lg:gap-10">
        <div className={`group relative lg:col-span-6 ${flip ? 'lg:order-2' : ''}`}>
          <div
            className="pointer-events-none absolute inset-x-0 -inset-y-10 opacity-40 blur-3xl transition-opacity duration-1000 group-hover:opacity-70"
            style={{ background: `radial-gradient(46% 46% at 50% 50%, ${expression.accent}33, transparent 70%)` }}
            aria-hidden="true"
          />
          <div ref={imgRef} className={`relative mx-auto overflow-hidden py-3 ${cap}`}>
            <motion.div style={{ y, scale }} className="will-change-transform">
              <div className="transition-transform duration-700 ease-luxe group-hover:-translate-y-2">
                <div
                  className={
                    expression.id === 'diwali'
                      ? 'border border-hairline bg-cream p-2 md:p-3'
                      : undefined
                  }
                >
                  <Image
                    src={expression.image.src}
                    alt={expression.image.alt}
                    width={expression.image.width}
                    height={expression.image.height}
                    sizes="(max-width: 1024px) 92vw, 46vw"
                    className={`w-full object-cover transition-[filter] duration-700 group-hover:drop-shadow-[0_28px_70px_rgba(200,137,42,0.28)] ${aspect}`}
                  />
                </div>
              </div>
            </motion.div>
          </div>
        </div>

        <div className={`lg:col-span-6 ${flip ? 'lg:order-1 lg:pr-14' : 'lg:pl-14'}`}>
          <Reveal>
            <p className="font-display text-7xl font-light text-gold/45 md:text-8xl">
              {expression.index}
            </p>
          </Reveal>
          <Reveal delay={0.06}>
            <h3 className="font-display mt-4 text-4xl font-medium text-cream md:text-5xl">
              {expression.name}
            </h3>
            <p className="mt-4 text-xs uppercase tracking-eyebrow text-gold">
              {expression.epithet} · {expression.abv}
            </p>
          </Reveal>
          <Reveal delay={0.12}>
            <p className="mt-7 max-w-md text-base leading-[1.7] text-cream-muted">
              {expression.oneLiner} Cask story: {expression.cask}.
            </p>
          </Reveal>
          <Reveal delay={0.16}>
            <ul className="mt-9 max-w-md border-y border-hairline">
              {expression.notes.map((note) => (
                <li
                  key={note}
                  className="flex items-center gap-4 border-b border-hairline py-3 text-sm text-cream/85 last:border-b-0"
                >
                  <span className="h-1 w-1 rounded-full bg-gold" aria-hidden="true" />
                  {note}
                </li>
              ))}
            </ul>
          </Reveal>
          <Reveal delay={0.22}>
            <div className="mt-11 flex gap-10">
              <GoldLink href="#find">Tasting notes</GoldLink>
              <GoldLink href="#find">Where to buy</GoldLink>
            </div>
          </Reveal>
        </div>
      </div>
    </motion.article>
  )
}
