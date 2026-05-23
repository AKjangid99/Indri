import { AWARDS } from '@/lib/data'

function Laurel() {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6 text-gold/80" fill="none" aria-hidden="true">
      <path d="M12 4l1.8 3.6L18 9l-3 2.9.7 4.1L12 14l-3.7 2 .7-4.1L6 9l4.2-1.4L12 4z" stroke="currentColor" strokeWidth="0.8" strokeLinejoin="round" />
      <path d="M4 14c1.5 3.5 4.5 6 8 6s6.5-2.5 8-6" stroke="currentColor" strokeWidth="0.8" strokeLinecap="round" />
    </svg>
  )
}

export default function AwardsMarquee() {
  const items = [...AWARDS, ...AWARDS, ...AWARDS, ...AWARDS]
  return (
    <section id="awards" className="border-y border-hairline bg-obsidian py-16 md:py-20">
      <div className="marquee overflow-hidden" aria-label="Awards">
        <div className="marquee-track flex w-max animate-marquee items-center gap-16 pr-16">
          {items.map((a, i) => (
            <div
              key={`${a.year}-${i}`}
              className="flex items-center gap-6"
              aria-hidden={i >= AWARDS.length}
            >
              <Laurel />
              <p className="whitespace-nowrap text-xs uppercase tracking-eyebrow text-gold md:text-sm">
                {a.title} — {a.org} {a.year}
                <span className="ml-3 text-cream-muted">· {a.subject}</span>
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
