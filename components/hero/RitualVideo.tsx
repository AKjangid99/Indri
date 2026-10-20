'use client'

import { useEffect, useRef } from 'react'
import type { MotionValue } from 'framer-motion'

type Props = { scroll: MotionValue<number>; start: number; end: number }

// The original edit has a short first sample followed by 148 frames at 24 fps.
// Seek into the middle of a frame, away from timestamp rounding at its edges.
const LAST_FRAME = 148
const FPS = 24

export default function RitualVideo({ scroll, start, end }: Props) {
  const ref = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    const video = ref.current
    if (!video) return
    let requested = 0

    // A new seek can cancel the one the decoder is working on. Read the
    // latest scroll position on completion instead of queuing every event.
    const sync = () => {
      if (document.hidden || video.seeking || !Number.isFinite(video.duration)) return
      const progress = Math.min(1, Math.max(0, (scroll.get() - start) / (end - start)))
      const frame = Math.round(progress * LAST_FRAME)
      if (frame === requested) return
      requested = frame
      video.currentTime = frame === 0 ? 0 : video.duration - (LAST_FRAME - frame + 0.5) / FPS
    }

    const unsubscribe = scroll.on('change', sync)
    video.addEventListener('loadedmetadata', sync)
    video.addEventListener('seeked', sync)
    document.addEventListener('visibilitychange', sync)
    sync()
    return () => {
      unsubscribe()
      video.removeEventListener('loadedmetadata', sync)
      video.removeEventListener('seeked', sync)
      document.removeEventListener('visibilitychange', sync)
    }
  }, [scroll, start, end])

  return (
    <video
      ref={ref}
      src="/video/ritual.mp4"
      muted
      playsInline
      preload="auto"
      tabIndex={-1}
      className="h-full w-full object-contain"
    />
  )
}
