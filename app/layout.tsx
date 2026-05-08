import type { Metadata } from 'next'
import { Cormorant_Garamond, Inter } from 'next/font/google'
import './globals.css'
import SmoothScroll from '@/components/SmoothScroll'
import Preloader from '@/components/Preloader'
import Header from '@/components/Header'

const display = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  style: ['normal', 'italic'],
  variable: '--font-display',
  display: 'swap',
})

const body = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-body',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'INDRI — The Spirit of India, Distilled.',
  description:
    'Indri single malt Indian whisky. From the foothills of the Himalayas — indigenous six-row barley, triple-cask maturity, award-winning craft. A Piccadily Distilleries original.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[200] focus:bg-gold focus:px-4 focus:py-2 focus:text-xs focus:uppercase focus:tracking-eyebrow focus:text-ink"
        >
          Skip to content
        </a>
        <SmoothScroll />
        <Preloader />
        <div className="grain-overlay" aria-hidden="true" />
        <Header />
        <main id="main">{children}</main>
      </body>
    </html>
  )
}
