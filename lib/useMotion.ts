'use client'

import { useEffect, useSyncExternalStore, type RefObject } from 'react'
import { scroll, useInView, useMotionValue, useTransform } from 'framer-motion'

const preference = typeof window === 'undefined' ? null : window.matchMedia('(prefers-reduced-motion: reduce)')

function subscribe(update: () => void) {
  preference?.addEventListener('change', update)
  return () => preference?.removeEventListener('change', update)
}

// null during hydration so we never start downloading a scene that will be skipped.
export function useMotionPreference() {
  return useSyncExternalStore(subscribe, () => preference?.matches ?? false, () => null)
}

// The long hero can scroll for several screens before the first photo appears.
// Only measure and promote an image while it's in or approaching the viewport.
export function useParallax(
  ref: RefObject<HTMLElement>,
  travel: number,
  scaleTimes: number[],
  scales: number[],
) {
  const reduced = useMotionPreference()
  const near = useInView(ref, { margin: '320px 0px' })
  const progress = useMotionValue(0)
  const y = useTransform(progress, [0, 1], [`${-travel}%`, `${travel}%`])
  const scale = useTransform(progress, scaleTimes, scales)

  useEffect(() => {
    if (!near || reduced !== false || !ref.current) return
    return scroll((p: number) => progress.set(p), {
      target: ref.current,
      offset: ['start end', 'end start'],
    })
  }, [near, reduced, ref, progress])

  if (reduced !== false) return { y: 0, scale: 1 }
  return { y, scale, willChange: near ? 'transform' : 'auto' }
}
