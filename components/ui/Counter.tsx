'use client'

import { useEffect, useRef } from 'react'
import { animate, useInView } from 'framer-motion'
import { EASE } from '@/lib/motion'

type Props = {
  value: number
  prefix?: string
  suffix?: string
  className?: string
}

export default function Counter({ value, prefix = '', suffix = '', className }: Props) {
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true, margin: '-10% 0px' })

  useEffect(() => {
    if (!inView || !ref.current) return
    const controls = animate(0, value, {
      duration: 1.8,
      ease: EASE,
      onUpdate: (v) => {
        if (ref.current) ref.current.textContent = `${prefix}${Math.round(v)}${suffix}`
      },
    })
    return () => controls.stop()
  }, [inView, value, prefix, suffix])

  return (
    <span ref={ref} className={`tabular-nums ${className ?? ''}`}>
      {prefix}0{suffix}
    </span>
  )
}
