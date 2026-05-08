export const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1]

export const VIEWPORT = { once: true, margin: '0px 0px -12% 0px' } as const

export const fadeRise = {
  hidden: { opacity: 0, y: 40 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 1, ease: EASE },
  },
}

export const maskWord = {
  hidden: { y: '112%' },
  show: (i: number) => ({
    y: '0%',
    transition: { duration: 1.05, ease: EASE, delay: 0.08 * i },
  }),
}
