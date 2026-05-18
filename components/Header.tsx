'use client'

import { useEffect, useState } from 'react'
import { NAV } from '@/lib/data'
import { scrollToId } from '@/lib/utils'
import MobileMenu from '@/components/MobileMenu'

export default function Header() {
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-50 transition-all duration-700 ease-luxe ${
          scrolled
            ? 'border-b border-hairline bg-obsidian/70 backdrop-blur-md'
            : 'border-b border-transparent bg-transparent'
        }`}
      >
        <div className="mx-auto flex h-20 max-w-shell items-center justify-between px-5 md:px-8">
          <a
            href="#hero"
            onClick={(e) => {
              e.preventDefault()
              scrollToId('#hero')
            }}
            className="font-display text-xl font-medium uppercase tracking-[0.32em] text-cream"
            aria-label="Indri — back to top"
          >
            Indri
          </a>

          <nav className="hidden items-center gap-9 lg:flex" aria-label="Primary">
            {NAV.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={(e) => {
                  e.preventDefault()
                  scrollToId(item.href)
                }}
                className="link-line text-xs uppercase tracking-eyebrow text-cream-muted transition-colors hover:text-cream"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-4">
            <a
              href="#find"
              onClick={(e) => {
                e.preventDefault()
                scrollToId('#find')
              }}
              className="group relative hidden overflow-hidden border border-gold/60 px-6 py-2.5 text-xs uppercase tracking-eyebrow text-gold transition-colors duration-500 hover:text-ink sm:inline-flex"
            >
              <span
                className="absolute inset-0 origin-left scale-x-0 transition-transform duration-500 ease-luxe group-hover:scale-x-100"
                style={{ background: 'var(--liquid)' }}
                aria-hidden="true"
              />
              <span className="relative z-10">Find Indri</span>
            </a>
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="flex h-10 w-10 flex-col items-center justify-center gap-1.5 lg:hidden"
              aria-label="Open menu"
              aria-expanded={open}
            >
              <span className="h-px w-6 bg-cream" />
              <span className="h-px w-6 bg-gold" />
            </button>
          </div>
        </div>
      </header>
      <MobileMenu open={open} onClose={() => setOpen(false)} />
    </>
  )
}
