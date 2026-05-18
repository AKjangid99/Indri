'use client'

import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { EASE } from '@/lib/motion'

const KEY = 'indri-intro-done'

export default function Preloader() {
  const reduced = useReducedMotion()
  const [enabled, setEnabled] = useState(false)
  const [progress, setProgress] = useState(0)
  const [done, setDone] = useState(false)

  useEffect(() => {
    if (!sessionStorage.getItem(KEY)) setEnabled(true)
  }, [])

  useEffect(() => {
    if (!enabled) return
    document.body.style.overflow = 'hidden'
    const duration = reduced ? 400 : 2200
    const t0 = performance.now()
    let raf = 0
    let finish = 0
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / duration)
      const eased = 1 - Math.pow(1 - p, 3)
      setProgress(Math.round(eased * 100))
      if (p < 1) {
        raf = requestAnimationFrame(tick)
      } else {
        finish = window.setTimeout(() => {
          setDone(true)
          document.body.style.overflow = ''
          sessionStorage.setItem(KEY, '1')
        }, reduced ? 0 : 350)
      }
    }
    raf = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(raf)
      clearTimeout(finish)
      document.body.style.overflow = ''
    }
  }, [enabled, reduced])

  if (!enabled) return null

  return (
    <AnimatePresence onExitComplete={() => sessionStorage.setItem(KEY, '1')}>
      {!done && (
        <motion.div
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-obsidian"
          exit={{ y: '-100%' }}
          transition={{ duration: 1, ease: EASE }}
          aria-hidden="true"
        >
          <motion.p
            className="font-display mb-10 text-lg italic text-cream-muted md:text-xl"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.1, ease: EASE }}
          >
            Distilled in the foothills of the Himalayas…
          </motion.p>
          <div className="font-display text-liquid text-7xl font-medium tabular-nums md:text-8xl">
            {progress}
          </div>
          <div className="mt-10 h-px w-40 overflow-hidden bg-hairline">
            <div
              className="h-full bg-gold transition-[width] duration-150 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
