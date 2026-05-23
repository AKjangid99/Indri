'use client'

import { useState } from 'react'
import { NAV, EXPRESSIONS } from '@/lib/data'
import { scrollToId } from '@/lib/utils'
import Reveal from '@/components/ui/Reveal'

const SOCIALS = ['Instagram', 'Facebook', 'YouTube']

export default function Footer() {
  const [lang, setLang] = useState<'EN' | 'हिं'>('EN')

  return (
    <footer id="contact" className="border-t border-hairline bg-charcoal">
      <div className="mx-auto max-w-shell px-5 pb-10 pt-20 md:px-8 md:pt-28">
        <Reveal>
          <p
            className="font-display select-none text-center text-[clamp(88px,17vw,280px)] font-medium uppercase leading-[0.85] tracking-[0.08em] text-cream/[0.07]"
            aria-hidden="true"
          >
            Indri
          </p>
        </Reveal>

        <div className="mt-16 grid grid-cols-2 gap-12 md:grid-cols-5">
          <div className="col-span-2 md:col-span-2">
            <p className="text-xs uppercase tracking-eyebrow text-gold">The Cask Society</p>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-cream-muted">
              Releases, tastings and festival editions — a few letters a year,
              nothing more.
            </p>
            <form className="mt-8 flex max-w-sm items-end gap-4" onSubmit={(e) => e.preventDefault()}>
              <label className="flex-1">
                <span className="sr-only">Email address</span>
                <input type="email" placeholder="Your email" className="input-line" required />
              </label>
              <button
                type="submit"
                className="link-line pb-3 text-xs uppercase tracking-eyebrow text-gold"
              >
                Join
              </button>
            </form>
          </div>

          <nav aria-label="Explore">
            <p className="text-xs uppercase tracking-eyebrow text-gold">Explore</p>
            <ul className="mt-5 space-y-3">
              {NAV.map((n) => (
                <li key={n.href}>
                  <a
                    href={n.href}
                    onClick={(e) => {
                      e.preventDefault()
                      scrollToId(n.href)
                    }}
                    className="link-line text-sm text-cream-muted hover:text-cream"
                  >
                    {n.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Whisky">
            <p className="text-xs uppercase tracking-eyebrow text-gold">Whisky</p>
            <ul className="mt-5 space-y-3">
              {EXPRESSIONS.map((e) => (
                <li key={e.id}>
                  <a
                    href="#whisky"
                    onClick={(e2) => {
                      e2.preventDefault()
                      scrollToId('#whisky')
                    }}
                    className="link-line text-sm text-cream-muted hover:text-cream"
                  >
                    {e.name}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div>
            <p className="text-xs uppercase tracking-eyebrow text-gold">Follow</p>
            <ul className="mt-5 space-y-3">
              {SOCIALS.map((s) => (
                <li key={s}>
                  <a href="#contact" onClick={(e) => e.preventDefault()} className="link-line text-sm text-cream-muted hover:text-cream">
                    {s}
                  </a>
                </li>
              ))}
            </ul>
            <p className="mt-8 text-xs uppercase tracking-eyebrow text-gold">Legal</p>
            <ul className="mt-5 space-y-3">
              {['Privacy', 'Terms'].map((s) => (
                <li key={s}>
                  <a href="#contact" onClick={(e) => e.preventDefault()} className="link-line text-sm text-cream-muted hover:text-cream">
                    {s}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-20 flex flex-col gap-5 border-t border-hairline pt-8 text-xs text-cream-muted md:flex-row md:items-center md:justify-between">
          <p>© 2026 Indri · Piccadily Distilleries</p>
          <p className="text-gold/80">Enjoy responsibly. Not for sale to minors.</p>
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2" role="group" aria-label="Language">
              {(['EN', 'हिं'] as const).map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => setLang(l)}
                  className={`text-xs uppercase tracking-wide2 transition-colors ${
                    lang === l ? 'text-gold' : 'text-cream-muted hover:text-cream'
                  }`}
                  aria-pressed={lang === l}
                >
                  {l}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </footer>
  )
}
