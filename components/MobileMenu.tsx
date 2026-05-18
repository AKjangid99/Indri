'use client'

import { useEffect, useRef } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { NAV } from '@/lib/data'
import { EASE } from '@/lib/motion'
import { scrollToId } from '@/lib/utils'

type Props = { open: boolean; onClose: () => void }

export default function MobileMenu({ open, onClose }: Props) {
  const firstLink = useRef<HTMLAnchorElement>(null)

  useEffect(() => {
    if (open) {
      firstLink.current?.focus()
      const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
      window.addEventListener('keydown', onKey)
      return () => window.removeEventListener('keydown', onKey)
    }
  }, [open, onClose])

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[60] flex flex-col bg-obsidian/[0.985] px-6 pb-10 pt-6 backdrop-blur-lg lg:hidden"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.5, ease: EASE }}
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
        >
          <div className="flex h-14 items-center justify-between">
            <span className="font-display text-xl uppercase tracking-[0.32em] text-cream">Indri</span>
            <button
              type="button"
              onClick={onClose}
              className="flex h-10 w-10 items-center justify-center text-cream"
              aria-label="Close menu"
            >
              <span className="relative block h-4 w-4">
                <span className="absolute left-0 top-1/2 h-px w-full rotate-45 bg-cream" />
                <span className="absolute left-0 top-1/2 h-px w-full -rotate-45 bg-gold" />
              </span>
            </button>
          </div>

          <nav className="mt-14 flex flex-col gap-2" aria-label="Mobile">
            {NAV.map((item, i) => (
              <motion.a
                key={item.href}
                ref={i === 0 ? firstLink : undefined}
                href={item.href}
                onClick={(e) => {
                  e.preventDefault()
                  onClose()
                  setTimeout(() => scrollToId(item.href), 60)
                }}
                className="font-display text-5xl font-medium text-cream transition-colors hover:text-gold"
                initial={{ opacity: 0, y: 36 }}
                animate={{ opacity: 1, y: 0, transition: { duration: 0.8, ease: EASE, delay: 0.08 * i + 0.1 } }}
                exit={{ opacity: 0, transition: { duration: 0.2 } }}
              >
                {item.label}
              </motion.a>
            ))}
          </nav>

          <motion.div
            className="mt-auto border-t border-hairline pt-6"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { delay: 0.5, duration: 0.8 } }}
          >
            <p className="text-xs uppercase tracking-eyebrow text-gold">Find Indri</p>
            <p className="mt-2 text-sm text-cream-muted">
              From the foothills of the Himalayas. Enjoy responsibly.
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
