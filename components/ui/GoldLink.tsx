'use client'

import { scrollToId } from '@/lib/utils'

type Props = {
  href: string
  children: React.ReactNode
  className?: string
}

export default function GoldLink({ href, children, className }: Props) {
  return (
    <a
      href={href}
      onClick={(e) => {
        if (href.startsWith('#')) {
          e.preventDefault()
          scrollToId(href)
        }
      }}
      className={`link-line inline-block text-xs uppercase tracking-eyebrow text-gold transition-colors hover:text-cream ${className ?? ''}`}
    >
      {children}
    </a>
  )
}
