export type Expression = {
  id: string
  index: string
  name: string
  epithet: string
  cask: string
  notes: string[]
  oneLiner: string
  abv: string
  accent: string
  image: { src: string; alt: string; width: number; height: number }
}

export const EXPRESSIONS: Expression[] = [
  {
    id: 'trini',
    index: '01',
    name: 'Indri Trini',
    epithet: 'The Three Wood',
    cask: 'First-fill Bourbon · Ex-French Wine · PX Sherry',
    notes: ['Rich stewed fruit', 'Layered oak', 'Gentle baking spice', 'Long, warm finish'],
    oneLiner: 'Triple-cask maturity — the flagship of the village.',
    abv: '46%',
    accent: '#C8892A',
    image: {
      src: '/images/trini.webp',
      alt: 'Indri Trini single malt bottle with its tube and a poured glass, amber studio light',
      width: 860,
      height: 860,
    },
  },
  {
    id: 'diwali',
    index: '03',
    name: 'Diwali Collector’s Edition',
    epithet: 'Peated PX Sherry',
    cask: 'Pedro Ximénez sherry · lightly peated',
    notes: ['Whispers of smoke', 'Raisin', 'Dark chocolate', 'Festive spice'],
    oneLiner: 'A festival, bottled — smoke and raisin over sherry sweetness.',
    abv: '46%',
    accent: '#9C4A3C',
    image: {
      src: '/images/diwali.webp',
      alt: 'Indri Diwali Collector’s Edition 2023 bottle with peacock and florals artwork box',
      width: 423,
      height: 540,
    },
  },
]

export const NAV = [
  { label: 'Heritage', href: '#heritage' },
  { label: 'The Whisky', href: '#whisky' },
  { label: 'Terroir', href: '#terroir' },
  { label: 'Awards', href: '#awards' },
  { label: 'Contact', href: '#contact' },
]

export const AWARDS = [
  { title: 'Best Indian Single Malt', org: 'World Whiskies Awards', year: '2022', subject: 'Indri Trini' },
]
