import { useEffect } from 'react'

const CARD = ':has(> span > .lock-corner)'
const PULL = 0.22
const MAX = 8

/**
 * One pointer listener for the whole site. It feeds the cursor position to
 * the card under the pointer (for the spotlight in index.css) and nudges any
 * [data-magnetic] element toward the cursor while it is hovered.
 */
export default function PointerEffects() {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    if (!window.matchMedia('(pointer: fine)').matches) return

    let raf = 0
    let last: PointerEvent | null = null
    let magnet: HTMLElement | null = null

    const release = () => {
      if (magnet) magnet.style.transform = ''
      magnet = null
    }

    const frame = () => {
      raf = 0
      const e = last
      if (!e) return
      const target = e.target as Element | null

      const card = target?.closest?.(CARD) as HTMLElement | null
      if (card) {
        const r = card.getBoundingClientRect()
        card.style.setProperty('--mx', `${e.clientX - r.left}px`)
        card.style.setProperty('--my', `${e.clientY - r.top}px`)
      }

      const m = target?.closest?.('[data-magnetic]') as HTMLElement | null
      if (m !== magnet) release()
      if (m) {
        magnet = m
        const r = m.getBoundingClientRect()
        const dx = Math.max(-MAX, Math.min(MAX, (e.clientX - (r.left + r.width / 2)) * PULL))
        const dy = Math.max(-MAX, Math.min(MAX, (e.clientY - (r.top + r.height / 2)) * PULL))
        m.style.transform = `translate(${dx}px, ${dy}px)`
      }
    }

    const onMove = (e: PointerEvent) => {
      last = e
      if (!raf) raf = requestAnimationFrame(frame)
    }

    document.addEventListener('pointermove', onMove, { passive: true })
    document.addEventListener('pointerleave', release)
    return () => {
      cancelAnimationFrame(raf)
      document.removeEventListener('pointermove', onMove)
      document.removeEventListener('pointerleave', release)
      release()
    }
  }, [])

  return null
}
