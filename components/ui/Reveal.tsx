'use client'

import { motion } from 'framer-motion'
import { fadeRise, VIEWPORT } from '@/lib/motion'

type Props = {
  children: React.ReactNode
  delay?: number
  className?: string
  y?: number
}

export default function Reveal({ children, delay = 0, className, y = 40 }: Props) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{
        opacity: 1,
        y: 0,
        transition: { duration: 1, ease: [0.22, 1, 0.36, 1], delay },
      }}
      viewport={VIEWPORT}
    >
      {children}
    </motion.div>
  )
}
