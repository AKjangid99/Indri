declare global {
  interface Window {
    __indriScrollTo?: (target: HTMLElement) => void
  }
}

export function webglAvailable(): boolean {
  if (typeof window === 'undefined') return false
  try {
    // This version of Three requires WebGL 2. Release the probe immediately
    // so mobile browsers don't have to keep two GPU contexts alive.
    const gl = document.createElement('canvas').getContext('webgl2')
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
    return !!gl
  } catch {
    return false
  }
}

export function scrollToId(href: string) {
  const el = document.querySelector(href)
  if (!el) return
  if (window.__indriScrollTo) {
    window.__indriScrollTo(el as HTMLElement)
  } else {
    el.scrollIntoView({ behavior: 'auto' })
  }
}
