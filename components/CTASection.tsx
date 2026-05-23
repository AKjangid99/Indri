'use client'

import Image from 'next/image'
import MaskText from '@/components/ui/MaskText'
import MagneticButton from '@/components/ui/MagneticButton'
import Reveal from '@/components/ui/Reveal'

export default function CTASection() {
  return (
    <section id="find" className="relative overflow-hidden py-32 md:py-44">
      <Image
        src="/images/elevate.jpg"
        alt=""
        fill
        aria-hidden="true"
        sizes="100vw"
        className="object-cover opacity-[0.14] saturate-[0.55]"
      />
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(50% 42% at 50% 46%, rgba(200,137,42,0.16), transparent 70%), linear-gradient(#0B0B0C, rgba(11,11,12,0.4) 30%, rgba(11,11,12,0.4) 70%, #0B0B0C)',
        }}
        aria-hidden="true"
      />

      <div className="relative mx-auto max-w-shell px-5 text-center md:px-8">
        <Reveal>
          <p className="text-xs uppercase tracking-eyebrow text-gold">Find Indri</p>
        </Reveal>
        <h2 className="font-display mx-auto mt-6 text-[clamp(34px,6vw,104px)] font-medium leading-[1.02] text-cream">
          <MaskText lines={['Discover your', 'expression.']} />
        </h2>
        <Reveal delay={0.25} className="mt-14 flex flex-col items-center justify-center gap-5 sm:flex-row">
          <MagneticButton variant="primary" href="#contact">
            Find a store
          </MagneticButton>
          <MagneticButton variant="outline" href="#contact">
            Join the cask society
          </MagneticButton>
        </Reveal>
        <Reveal delay={0.35}>
          <p className="mt-12 text-xs uppercase tracking-eyebrow text-cream-muted">
            Piccadily Distilleries · Indri, Karnal, Haryana
          </p>
        </Reveal>
      </div>
    </section>
  )
}
