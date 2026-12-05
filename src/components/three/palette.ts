import { useEffect, useState } from 'react'

/** The solder-mask colours, read from the CSS tokens so the 3D board follows the theme switch */
export type BoardPalette = {
  bg: string
  mask: string
  trace: string
  fg: string
  primary: string
  epoxy: string
  etch: string
}

function read(): BoardPalette {
  const cs = getComputedStyle(document.documentElement)
  const v = (name: string, fallback: string) => cs.getPropertyValue(name).trim() || fallback
  return {
    bg: v('--bg', '#141316'),
    mask: v('--card', '#1c1b20'),
    trace: v('--trace', '#36333e'),
    fg: v('--fg', '#f4efe4'),
    primary: v('--primary', '#e9bc52'),
    epoxy: v('--epoxy', '#0b0a0d'),
    etch: v('--etch', '#8d8899'),
  }
}

export function useBoardPalette() {
  const [palette, setPalette] = useState(read)
  useEffect(() => {
    // Tokens are fixed now, so one read on mount is enough
    setPalette(read())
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
