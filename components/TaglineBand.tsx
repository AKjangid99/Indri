import MaskText from '@/components/ui/MaskText'
import Reveal from '@/components/ui/Reveal'

export default function TaglineBand() {
  return (
    <section id="tagline" className="bg-cream px-5 py-28 text-ink md:px-8 md:py-40">
      <div className="mx-auto max-w-shell text-center">
        <MaskText
          lines={['Where the Himalayas', 'meet the malt.']}
          className="font-display block text-[clamp(34px,9vw,110px)] font-medium leading-[1.02] tracking-[-0.01em]"
        />
        <Reveal delay={0.35} className="mt-12 flex flex-col items-center gap-6">
          <span className="h-px w-24 bg-copper/50" aria-hidden="true" />
          <p className="max-w-md text-sm leading-relaxed text-ink/60">
            Himalayan snowmelt, Yamuna-basin soil and six-row barley — a northern
            terroir, patient in the cask.
          </p>
        </Reveal>
      </div>
    </section>
  )
}
