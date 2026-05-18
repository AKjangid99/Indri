'use client'

import { useRef } from 'react'
import { motion, useMotionValue, useSpring } from 'framer-motion'

type Props = {
  children: React.ReactNode
  variant?: 'primary' | 'outline'
  href?: string
  className?: string
}

export default function MagneticButton({ children, variant = 'primary', href = '#', className }: Props) {
  const ref = useRef<HTMLAnchorElement>(null)
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const sx = useSpring(x, { stiffness: 180, damping: 14, mass: 0.2 })
  const sy = useSpring(y, { stiffness: 180, damping: 14, mass: 0.2 })

  const onMove = (e: React.MouseEvent) => {
    const r = ref.current?.getBoundingClientRect()
    if (!r) return
    x.set((e.clientX - (r.left + r.width / 2)) * 0.22)
    y.set((e.clientY - (r.top + r.height / 2)) * 0.3)
  }
  const onLeave = () => {
    x.set(0)
    y.set(0)
  }

  const base =
    'group relative inline-flex items-center justify-center overflow-hidden px-9 py-4 text-xs uppercase tracking-eyebrow transition-transform duration-500 ease-luxe hover:scale-[1.02]'
  const skin =
    variant === 'primary'
      ? 'bg-gold text-ink'
      : 'border border-gold/60 text-gold'

  return (
    <motion.a
      ref={ref}
      href={href}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      style={{ x: sx, y: sy }}
      className={`${base} ${skin} ${className ?? ''}`}
    >
      <span
        className="absolute inset-0 origin-left scale-x-0 transition-transform duration-500 ease-luxe group-hover:scale-x-100"
        style={{ background: 'var(--liquid)' }}
        aria-hidden="true"
      />
      <span className="relative z-10 transition-colors duration-500 group-hover:text-ink">
        {children}
      </span>
    </motion.a>
  )
}
