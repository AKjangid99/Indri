'use client'

import { useEffect } from 'react'
import Lenis from 'lenis'
import { useMotionPreference } from '@/lib/useMotion'

export default function SmoothScroll() {
  const reduced = useMotionPreference()

  useEffect(() => {
    if (reduced !== false) return
    const lenis = new Lenis({ lerp: 0.1, smoothWheel: true })
    let raf = 0
    const loop = (time: number) => {
      lenis.raf(time)
      raf = lenis.isScrolling === 'smooth' ? requestAnimationFrame(loop) : 0
    }
    const wake = () => {
      if (raf) return
      // An idle gap must not be integrated as one very large scroll step.
      lenis.time = 0
      raf = requestAnimationFrame(loop)
    }
    lenis.on('virtual-scroll', ({ event }) => {
      if (event.type === 'wheel') wake()
    })
    window.__indriScrollTo = (target) => lenis.scrollTo(target, { offset: -72, onStart: wake })
    return () => {
      cancelAnimationFrame(raf)
      lenis.destroy()
      delete window.__indriScrollTo
    }
  }, [reduced])

  return null
}
