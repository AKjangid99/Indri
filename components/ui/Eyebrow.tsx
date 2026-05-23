'use client'

import { EASE, VIEWPORT } from '@/lib/motion'
import { motion } from 'framer-motion'

type Props = {
  children: React.ReactNode
  className?: string
}

export default function Eyebrow({ children, className }: Props) {
  return (
    <motion.p
      className={`flex items-center gap-4 text-xs uppercase tracking-eyebrow text-gold md:text-[13px] ${className ?? ''}`}
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0, transition: { duration: 0.9, ease: EASE } }}
      viewport={VIEWPORT}
    >
      <span className="inline-block h-px w-10 bg-gold/60" aria-hidden="true" />
      {children}
    </motion.p>
  )
}
