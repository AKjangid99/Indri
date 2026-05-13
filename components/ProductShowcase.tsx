import { EXPRESSIONS } from '@/lib/data'
import Eyebrow from '@/components/ui/Eyebrow'
import MaskText from '@/components/ui/MaskText'
import ProductBlock from '@/components/ProductBlock'

export default function ProductShowcase() {
  return (
    <section id="whisky" className="relative">
      <div className="mx-auto max-w-shell px-5 pt-24 md:px-8 md:pt-40">
        <Eyebrow>The Whisky</Eyebrow>
        <h2 className="font-display mt-6 max-w-4xl text-[clamp(34px,5vw,88px)] font-medium leading-[1.02] text-cream">
          <MaskText lines={['Three expressions.', 'One village.']} />
        </h2>
      </div>
      <div className="mt-10 md:mt-20">
        {EXPRESSIONS.map((e, i) => (
          <ProductBlock key={e.id} expression={e} flip={i % 2 === 1} />
        ))}
      </div>
    </section>
  )
}
