'use client'

import { motion } from 'framer-motion'
import { EASE, VIEWPORT } from '@/lib/motion'

type Props = {
  lines: string[]
  className?: string
  lineClassName?: string
  stagger?: number
  delay?: number
}

export default function MaskText({
  lines,
  className,
  lineClassName,
  stagger = 0.09,
  delay = 0,
}: Props) {
  return (
    <motion.span
      className={className}
      initial="hidden"
      whileInView="show"
      viewport={VIEWPORT}
    >
      {lines.map((line, i) => (
        <span key={i} className="block overflow-hidden pb-[0.08em] -mb-[0.08em]">
          <motion.span
            className={`block will-change-transform ${lineClassName ?? ''}`}
            variants={{
              hidden: { y: '112%' },
              show: {
                y: '0%',
                transition: { duration: 1.05, ease: EASE, delay: delay + i * stagger },
              },
            }}
          >
            {line}
          </motion.span>
        </span>
      ))}
    </motion.span>
  )
}
