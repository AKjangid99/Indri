'use client'

import { useEffect, useRef, useState } from 'react'
import {
  AnimatePresence,
  motion,
  useScroll,
  useTransform,
  type MotionValue,
} from 'framer-motion'
import { EXPRESSIONS } from '@/lib/data'
import { EASE } from '@/lib/motion'
import { useMotionPreference } from '@/lib/useMotion'
import Eyebrow from '@/components/ui/Eyebrow'
import BottleStage from '@/components/hero/BottleStage'
import RitualVideo from '@/components/hero/RitualVideo'

const HEADLINE = ['The', 'Spirit', 'of', 'India,']
const BOTTLE_END = 0.56
const STATEMENT =
  'Born in the foothills of the Himalayas, INDRI carries the patience of the mountains - shaped by oak, amber and time.'

function StatementWord({
  progress,
  from,
  to,
  word,
}: {
  progress: MotionValue<number>
  from: number
  to: number
  word: string
}) {
  const opacity = useTransform(progress, [from, to], [0.14, 1])
  return (
    <motion.span style={{ opacity }} className="inline-block">
      {word}
      {'\u00A0'}
    </motion.span>
  )
}

export default function Hero() {
  const ref = useRef<HTMLElement>(null)
  const reduced = useMotionPreference()
  const [running, setRunning] = useState(true)
  const [active, setActive] = useState(0)
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start start', 'end end'],
  })

  const sand = useTransform(scrollYProgress, [0.1, 0.18, 0.56, 0.94], [0, 1, 1, 0])
  const studio = useTransform(scrollYProgress, [0.5, BOTTLE_END, 0.94, 0.99], [0, 1, 1, 0])
  const glowOpacity = useTransform(scrollYProgress, [0.1, 0.18, 0.94, 0.99], [1, 0, 0, 1])
  const canvasOpacity = useTransform(scrollYProgress, [0.5, BOTTLE_END], [1, 0])
  const videoOpacity = useTransform(scrollYProgress, [0.52, 0.58, 0.94, 0.99], [0, 1, 1, 0])
  const copyOpacity = useTransform(scrollYProgress, [0.04, 0.09], [1, 0])
  const copyY = useTransform(scrollYProgress, [0.04, 0.09], [0, -70])
  const cueOpacity = useTransform(scrollYProgress, [0.01, 0.04], [1, 0])
  const statementFade = useTransform(scrollYProgress, [0.14, 0.2, 0.36, 0.44], [0, 1, 1, 0])
  const barOpacity = useTransform(scrollYProgress, [0.42, 0.48, 0.9, 0.96], [1, 0, 0, 1])
  const barVisibility = useTransform(barOpacity, (opacity) => opacity === 0 ? 'hidden' : 'visible')
  const barInk = useTransform(
    scrollYProgress,
    [0.1, 0.18, 0.94, 0.99],
    ['#F5EEDC', '#241B12', '#241B12', '#F5EEDC'],
  )
  const barMuted = useTransform(
    scrollYProgress,
    [0.1, 0.18, 0.94, 0.99],
    ['rgba(245,238,220,0.66)', 'rgba(36,27,18,0.7)', 'rgba(36,27,18,0.7)', 'rgba(245,238,220,0.66)'],
  )
  const ritualEyebrow = useTransform(scrollYProgress, [0.56, 0.6, 0.94, 0.98], [0, 1, 1, 0])
  const cap1 = useTransform(scrollYProgress, [0.58, 0.62, 0.68, 0.72], [0, 1, 1, 0])
  const cap2 = useTransform(scrollYProgress, [0.72, 0.76, 0.82, 0.86], [0, 1, 1, 0])
  const cap3 = useTransform(scrollYProgress, [0.88, 0.92, 0.96, 0.99], [0, 1, 1, 0])

  // Keep the loaded scene for reverse scroll, but stop its render loop as soon
  // as the crossfade finishes. Only notify React on a boundary crossing.
  useEffect(() => {
    let previous: boolean | undefined
    const update = () => {
      const visible = !document.hidden && scrollYProgress.get() < BOTTLE_END
      if (previous !== visible) setRunning(visible)
      previous = visible
    }
    update()
    const unsubscribe = scrollYProgress.on('change', update)
    document.addEventListener('visibilitychange', update)
    return () => {
      unsubscribe()
      document.removeEventListener('visibilitychange', update)
    }
  }, [scrollYProgress])

  const expression = EXPRESSIONS[active]

  const words = STATEMENT.split(' ')
  const wordStep = 0.16 / words.length

  useEffect(() => {
    if (reduced !== false || !running) return
    const id = setInterval(() => setActive((a) => (a + 1) % EXPRESSIONS.length), 5000)
    return () => clearInterval(id)
  }, [reduced, running])

  return (
    <section
      ref={ref}
      id="hero"
      className={`relative bg-obsidian ${reduced ? 'h-screen' : 'h-[640vh]'}`}
    >
      <div className="sticky top-0 h-screen overflow-hidden bg-[#0B0908]">
        <motion.div className="absolute inset-0 bg-[#B4A795]" style={{ opacity: sand }} aria-hidden="true" />
        <motion.div className="absolute inset-0 bg-[#FAFAFA]" style={{ opacity: studio }} aria-hidden="true" />
        <motion.div
          className="pointer-events-none absolute inset-0"
          style={{
            opacity: glowOpacity,
            background:
              'radial-gradient(52% 44% at 72% 38%, rgba(200,137,42,0.16), transparent 68%), radial-gradient(38% 30% at 18% 78%, rgba(161,92,43,0.10), transparent 70%)',
          }}
          aria-hidden="true"
        />

        <motion.div className="absolute inset-0 z-10" style={reduced ? undefined : { opacity: canvasOpacity }}>
          {reduced !== null && (
            <BottleStage accent={expression.accent} scroll={scrollYProgress} running={running} reduced={reduced} />
          )}
        </motion.div>

        {reduced === false && (
          <motion.div
            className="pointer-events-none absolute inset-0"
            style={{ opacity: videoOpacity }}
            aria-hidden="true"
          >
            <RitualVideo scroll={scrollYProgress} start={BOTTLE_END} end={0.94} />
          </motion.div>
        )}

        {!reduced && (
          <div className="pointer-events-none absolute left-6 top-24 md:left-8">
            <motion.p
              style={{ opacity: ritualEyebrow }}
              className="text-[11px] uppercase tracking-eyebrow text-[#241B12]/70"
            >
              The Ritual
            </motion.p>
            <div className="relative mt-4 h-24 max-w-xs md:max-w-sm">
              <motion.p
                style={{ opacity: cap1 }}
                className="font-display absolute inset-x-0 top-0 text-2xl italic leading-snug text-[#241B12] md:text-4xl"
              >
                The cork lifts.
              </motion.p>
              <motion.p
                style={{ opacity: cap2 }}
                className="font-display absolute inset-x-0 top-0 text-2xl italic leading-snug text-[#241B12] md:text-4xl"
              >
                The amber falls.
              </motion.p>
              <motion.p
                style={{ opacity: cap3 }}
                className="font-display absolute inset-x-0 top-0 text-2xl italic leading-snug text-[#241B12] md:text-4xl"
              >
                Indri. Unhurried.
              </motion.p>
            </div>
          </div>
        )}

        <div className="pointer-events-none absolute inset-0 z-0 flex items-center px-6">
          <motion.p
            style={{ opacity: reduced ? 0 : statementFade }}
            className="mx-auto max-w-4xl text-center font-display text-3xl font-medium leading-[1.2] text-balance text-[#241b12] md:text-5xl"
          >
            {words.map((word, i) => (
              <StatementWord
                key={`${word}-${i}`}
                progress={scrollYProgress}
                from={0.18 + i * wordStep}
                to={0.21 + i * wordStep}
                word={word}
              />
            ))}
          </motion.p>
        </div>

        <div className="hero-copy pointer-events-none absolute inset-x-5 top-0 flex h-full flex-col justify-center md:inset-x-8 landscape:w-[48%] lg:pt-16">
          <motion.div style={reduced ? undefined : { opacity: copyOpacity, y: copyY }}>
            <Eyebrow>Piccadily Distilleries · Single Malt</Eyebrow>

            <h1 className="font-display mt-8 text-[clamp(56px,8vw,140px)] font-medium leading-[0.95] tracking-[-0.02em] text-cream">
              {HEADLINE.map((word, i) => (
                <span
                  key={word}
                  className="inline-block overflow-hidden pb-[0.06em] -mb-[0.06em] align-top"
                >
                  <motion.span
                    className="inline-block"
                    initial={{ y: '112%' }}
                    animate={{ y: '0%' }}
                    transition={{ duration: 1.1, ease: EASE, delay: 0.35 + i * 0.09 }}
                  >
                    {word}
                    {'\u00A0'}
                  </motion.span>
                </span>
              ))}
              <span className="inline-block overflow-hidden pb-[0.08em] -mb-[0.08em] align-top">
                <motion.span
                  className="text-liquid inline-block italic"
                  initial={{ y: '112%' }}
                  animate={{ y: '0%' }}
                  transition={{ duration: 1.1, ease: EASE, delay: 0.35 + HEADLINE.length * 0.09 }}
                >
                  Distilled.
                </motion.span>
              </span>
            </h1>

            <motion.p
              className="font-display mt-8 max-w-md text-xl italic leading-relaxed text-cream-muted md:text-2xl"
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1, ease: EASE, delay: 1.05 }}
            >
              From the foothills of the Himalayas.
            </motion.p>
          </motion.div>
        </div>

        <motion.div
          style={reduced ? undefined : { opacity: cueOpacity }}
          className="pointer-events-none absolute bottom-24 right-8 hidden items-center gap-4 lg:flex"
        >
          <span className="text-[11px] uppercase tracking-eyebrow text-cream-muted">
            Scroll to explore
          </span>
          <svg
            className="animate-cue-bounce h-5 w-5 text-gold"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
          >
            <path d="M12 3v16m0 0l-6-6m6 6l6-6" stroke="currentColor" strokeWidth="1" />
          </svg>
        </motion.div>

        <motion.div
          style={reduced ? undefined : { opacity: barOpacity, visibility: barVisibility }}
          className="pointer-events-none absolute inset-x-5 bottom-6 z-20 flex items-end justify-between gap-6 md:inset-x-8"
        >
          <div className="min-h-[72px]">
            <AnimatePresence mode="wait">
              <motion.div
                key={expression.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.6, ease: EASE }}
              >
                <motion.p className="font-display text-2xl md:text-3xl" style={{ color: barInk }}>
                  {expression.name}
                </motion.p>
                <motion.p className="mt-1 text-sm" style={{ color: barMuted }}>
                  {expression.oneLiner}
                </motion.p>
              </motion.div>
            </AnimatePresence>
          </div>
          <div className="pointer-events-auto flex gap-3 pb-2" role="tablist" aria-label="Expressions carousel">
            {EXPRESSIONS.map((e, i) => (
              <button
                key={e.id}
                type="button"
                role="tab"
                aria-selected={i === active}
                aria-label={`Show ${e.name}`}
                onClick={() => setActive(i)}
                className={`h-2.5 w-2.5 rounded-full border border-gold/70 transition-all duration-500 ease-luxe ${i === active ? 'scale-110 bg-gold' : 'bg-transparent hover:bg-gold/30'
                  }`}
              />
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  )
}
