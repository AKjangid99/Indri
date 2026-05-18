import type Lenis from 'lenis'

declare global {
  interface Window {
    __lenis?: Lenis
  }
}

export function webglAvailable(): boolean {
  if (typeof window === 'undefined') return false
  try {
    const canvas = document.createElement('canvas')
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext('webgl2') || canvas.getContext('webgl'))
    )
  } catch {
    return false
  }
}

export function scrollToId(href: string) {
  const el = document.querySelector(href)
  if (!el) return
  if (window.__lenis) {
    window.__lenis.scrollTo(el as HTMLElement, { offset: -72 })
  } else {
    ;(el as HTMLElement).scrollIntoView({ behavior: 'smooth' })
  }
}
