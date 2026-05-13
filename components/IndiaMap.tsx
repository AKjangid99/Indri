'use client'

const INDIA_PATH =
  'M35 6 C38 9 41 12 44 14 L52 18 L58 17 L66 16 L72 19 L70 26 L62 24 L60 30 L55 40 L50 52 L45 64 L40 78 L35 64 L31 52 L28 44 L20 42 L14 38 L18 32 L24 22 L28 14 Z'

export default function IndiaMap() {
  return (
    <div className="relative mx-auto w-full max-w-[420px]">
      <svg viewBox="0 0 100 92" className="w-full" role="img" aria-label="Map of India marking Indri, Karnal in Haryana">
        <path
          d={INDIA_PATH}
          fill="rgba(212,168,87,0.06)"
          stroke="rgba(212,168,87,0.5)"
          strokeWidth="0.4"
          strokeLinejoin="round"
        />
        <circle cx="30" cy="17" r="1.1" fill="#D4A857" />
        <circle cx="30" cy="17" r="1.1" fill="none" stroke="#D4A857" strokeWidth="0.3" className="origin-[28px_14px] animate-pulse-ring" style={{ transformBox: 'fill-box', transformOrigin: 'center' }} />
        <line x1="31" y1="17" x2="52" y2="17" stroke="rgba(212,168,87,0.4)" strokeWidth="0.3" strokeDasharray="1.4 1.2" />
      </svg>

      <div className="relative mt-6 w-full max-w-xs border border-hairline bg-obsidian/70 p-5 backdrop-blur-sm md:absolute md:left-[52%] md:top-[9%] md:mt-0 md:w-56">
        <p className="text-xs uppercase tracking-eyebrow text-gold">Indri · Karnal, Haryana</p>
        <p className="mt-2 text-xs leading-relaxed text-cream-muted">
          29.69° N, 76.99° E — Yamuna basin, Himalayan foothills.
        </p>
      </div>
    </div>
  )
}
