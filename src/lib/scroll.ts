import type Lenis from 'lenis'

/* The app's smooth-scroll instance, so components can scroll without fighting it */
let lenis: Lenis | null = null

export const setLenis = (l: Lenis | null) => {
  lenis = l
}

export function scrollToY(y: number) {
  if (lenis) lenis.scrollTo(y, { duration: 1.4 })
  else window.scrollTo({ top: y, behavior: 'smooth' })
}
