import { useEffect, useState } from 'react'

/** The solder-mask colours, read from the CSS tokens so the 3D board follows the theme switch */
export type BoardPalette = {
  theme: string
  bg: string
  mask: string
  trace: string
  fg: string
  primary: string
  epoxy: string
  etch: string
}

function read(): BoardPalette {
  const root = document.documentElement
  const cs = getComputedStyle(root)
  const v = (name: string, fallback: string) => cs.getPropertyValue(name).trim() || fallback
  return {
    theme: root.getAttribute('data-theme') || 'purple',
    bg: v('--bg', '#221338'),
    mask: v('--card', '#2c1a49'),
    trace: v('--trace', '#4d3378'),
    fg: v('--fg', '#f4efe4'),
    primary: v('--primary', '#e9bc52'),
    epoxy: v('--epoxy', '#17141d'),
    etch: v('--etch', '#9a93ab'),
  }
}

export function useBoardPalette() {
  const [palette, setPalette] = useState(read)
  useEffect(() => {
    const update = () =>
      setPalette(prev => {
        const next = read()
        return next.bg === prev.bg && next.mask === prev.mask && next.theme === prev.theme ? prev : next
      })
    update()
    const mo = new MutationObserver(update)
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class'] })
    return () => mo.disconnect()
  }, [])
  return palette
}

export function hasWebGL() {
  try {
    const c = document.createElement('canvas')
    return !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    return false
  }
}

/** Deterministic random numbers, so the board looks the same on every visit */
export function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
