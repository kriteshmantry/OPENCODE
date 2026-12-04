import * as THREE from 'three'
import { DOMAINS } from '../../data/domains'
import { BOARD, CORE_XZ, DIE, FOOT, PINS, SIDES, pinPos, routeBoard, toWorld, type Path } from './geometry'
import { rng, type BoardPalette } from './palette'

const GOLD = '#c99b3a'

/** Small parts around U1; their reference designators are printed on the board */
export type PartKind = 'cap' | 'res' | 'xtal' | 'elec' | 'header' | 'soic'
export const PARTS: { kind: PartKind; x: number; z: number; rot: number; ref: string }[] = [
  { kind: 'cap', x: 4.65, z: 4.65, rot: Math.PI / 4, ref: 'C1' },
  { kind: 'cap', x: -4.65, z: 4.65, rot: -Math.PI / 4, ref: 'C2' },
  { kind: 'cap', x: 4.65, z: -4.65, rot: -Math.PI / 4, ref: 'C3' },
  { kind: 'cap', x: -4.65, z: -4.65, rot: Math.PI / 4, ref: 'C4' },
  { kind: 'res', x: 7.4, z: 6.4, rot: 0, ref: 'R1' },
  { kind: 'res', x: 6.4, z: 7.6, rot: Math.PI / 2, ref: 'R2' },
  { kind: 'res', x: -7.4, z: -6.6, rot: 0, ref: 'R3' },
  { kind: 'res', x: 7.3, z: -6.6, rot: 0, ref: 'R4' },
  { kind: 'res', x: -6.6, z: 7.4, rot: Math.PI / 2, ref: 'R5' },
  { kind: 'xtal', x: -8.8, z: 8.6, rot: 0, ref: 'Y1' },
  { kind: 'elec', x: 9.2, z: -8.8, rot: 0, ref: 'C5' },
  { kind: 'header', x: -10.5, z: -9.4, rot: 0, ref: 'J1' },
  { kind: 'soic', x: 10.2, z: 9.6, rot: 0, ref: 'U2' },
]

const fontsReady = () =>
  Promise.all([
    document.fonts.load("800 64px 'Saira Variable'"),
    document.fonts.load("500 32px 'Martian Mono Variable'"),
  ]).catch(() => undefined)

/** Draw into a canvas now, and again once the web fonts are ready */
function canvasTexture(size: number, draw: (g: CanvasRenderingContext2D, size: number) => void, onUpdate?: () => void) {
  const c = document.createElement('canvas')
  c.width = c.height = size
  const g = c.getContext('2d')!
  draw(g, size)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  fontsReady().then(() => {
    g.clearRect(0, 0, size, size)
    draw(g, size)
    tex.needsUpdate = true
    onUpdate?.()
  })
  return tex
}

function setStretch(g: CanvasRenderingContext2D, stretch: 'normal' | 'expanded' | 'ultra-expanded') {
  if ('fontStretch' in g) g.fontStretch = stretch
}

const distToSegment = (px: number, pz: number, [ax, az]: [number, number], [bx, bz]: [number, number]) => {
  const dx = bx - ax
  const dz = bz - az
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz || 1)))
  return Math.hypot(px - (ax + t * dx), pz - (az + t * dz))
}

/** The bare board: solder mask, copper under it, pads, vias and silkscreen */
export function boardTexture(pal: BoardPalette, onUpdate?: () => void) {
  const { long, short } = routeBoard()
  return canvasTexture(
    2048,
    (g, size) => {
      const k = size / BOARD
      const X = (v: number) => (v + BOARD / 2) * k

      g.fillStyle = pal.mask
      g.fillRect(0, 0, size, size)

      // Copper pour seen through the mask
      g.save()
      g.strokeStyle = pal.trace
      g.globalAlpha = 0.2
      g.lineWidth = 1.4
      for (let d = -size; d < size * 2; d += 15) {
        g.beginPath()
        g.moveTo(d, 0)
        g.lineTo(d + size, size)
        g.stroke()
      }
      g.restore()

      // Clearance in the pour around each trace, then the trace itself
      const stroke = (path: Path) => {
        g.beginPath()
        path.forEach(([x, z], n) => (n ? g.lineTo(X(x), X(z)) : g.moveTo(X(x), X(z))))
        g.stroke()
      }
      g.lineJoin = 'round'
      g.lineCap = 'round'
      g.strokeStyle = pal.mask
      g.lineWidth = 0.44 * k
      long.forEach(stroke)
      short.forEach(s => stroke(s.path))
      g.strokeStyle = pal.trace
      g.lineWidth = 0.14 * k
      long.forEach(stroke)
      short.forEach(s => stroke(s.path))

      const via = (x: number, z: number, r = 0.17) => {
        g.beginPath()
        g.arc(X(x), X(z), r * k, 0, Math.PI * 2)
        g.fillStyle = GOLD
        g.fill()
        g.beginPath()
        g.arc(X(x), X(z), r * 0.45 * k, 0, Math.PI * 2)
        g.fillStyle = '#0c0a10'
        g.fill()
      }
      short.forEach(s => via(...s.via))

      // Stitching vias wherever there is room
      const rand = rng(3)
      const segs: [[number, number], [number, number]][] = []
      for (const p of [...long, ...short.map(s => s.path)]) for (let n = 1; n < p.length; n++) segs.push([p[n - 1], p[n]])
      for (let x = -20.8; x <= 20.8; x += 1.6) {
        for (let z = -20.8; z <= 20.8; z += 1.6) {
          if (Math.abs(x) < 5.6 && Math.abs(z) < 5.6) continue
          if (rand() < 0.55) continue
          if (PARTS.some(p => Math.hypot(p.x - x, p.z - z) < 1.9)) continue
          if (segs.some(([a, b]) => distToSegment(x, z, a, b) < 0.55)) continue
          via(x, z, 0.12)
        }
      }

      // Mounting holes
      for (const sx of [-1, 1])
        for (const sz of [-1, 1]) {
          g.beginPath()
          g.arc(X(sx * 18), X(sz * 18), 1.1 * k, 0, Math.PI * 2)
          g.fillStyle = GOLD
          g.fill()
          g.beginPath()
          g.arc(X(sx * 18), X(sz * 18), 0.7 * k, 0, Math.PI * 2)
          g.fillStyle = '#0c0a10'
          g.fill()
        }

      // Exposed pads under every pin foot
      g.fillStyle = GOLD
      for (const side of SIDES)
        for (let i = 0; i < PINS; i++) {
          const [x0, z0] = toWorld(side, pinPos(i) - 0.13, FOOT - 0.4)
          const [x1, z1] = toWorld(side, pinPos(i) + 0.13, FOOT + 0.08)
          g.fillRect(X(Math.min(x0, x1)), X(Math.min(z0, z1)), Math.abs(x1 - x0) * k, Math.abs(z1 - z0) * k)
        }

      // Silkscreen
      g.save()
      g.globalAlpha = 0.62
      g.fillStyle = g.strokeStyle = pal.fg
      g.lineWidth = 0.07 * k
      const c = FOOT + 0.3
      for (const sx of [-1, 1])
        for (const sz of [-1, 1]) {
          g.beginPath()
          g.moveTo(X(sx * c), X(sz * (c - 0.9)))
          g.lineTo(X(sx * c), X(sz * c))
          g.lineTo(X(sx * (c - 0.9)), X(sz * c))
          g.stroke()
        }
      g.beginPath()
      g.arc(X(-c - 0.35), X(-c - 0.35), 0.14 * k, 0, Math.PI * 2)
      g.fill()

      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.font = `500 ${0.5 * k}px 'Martian Mono Variable', monospace`
      g.fillText('U1', X(c + 0.2), X(-c - 0.55))
      g.font = `500 ${0.34 * k}px 'Martian Mono Variable', monospace`
      for (const p of PARTS) g.fillText(p.ref, X(p.x), X(p.z + (p.kind === 'header' || p.kind === 'xtal' || p.kind === 'elec' || p.kind === 'soic' ? 1.25 : 0.55)))

      // Each core's name next to its corner of the chip
      const codes: Record<string, string> = { aiml: 'AI/ML', cyber: 'SEC', web: 'WEB', oss: 'OSS' }
      g.font = `500 ${0.38 * k}px 'Martian Mono Variable', monospace`
      for (const d of DOMAINS) {
        const [x, z] = CORE_XZ[d.id]
        g.fillText(codes[d.id], X(Math.sign(x) * 5.35), X(Math.sign(z) * 5.95))
      }

      g.font = `800 ${0.78 * k}px 'Saira Variable', sans-serif`
      setStretch(g, 'expanded')
      g.fillText('OPENCODE MAIN BOARD', X(0), X(12.4))
      setStretch(g, 'normal')
      g.font = `500 ${0.36 * k}px 'Martian Mono Variable', monospace`
      g.fillText('REV 2026-27   NIT ROURKELA, ODISHA', X(0), X(13.4))
      g.restore()
    },
    onUpdate,
  )
}

/** The epoxy lid, etched with the part marking */
export function lidTexture(pal: BoardPalette, onUpdate?: () => void) {
  return canvasTexture(
    1024,
    (g, s) => {
      g.fillStyle = pal.epoxy
      g.fillRect(0, 0, s, s)
      const r = rng(7)
      for (let i = 0; i < 6000; i++) {
        g.fillStyle = `rgba(255,255,255,${r() * 0.04})`
        g.fillRect(r() * s, r() * s, 2, 2)
      }
      // Ejector-pin dimples; the deeper one marks pin 1
      const dimple = (x: number, y: number, rad: number, a: number) => {
        const rg = g.createRadialGradient(x - rad * 0.3, y - rad * 0.3, rad * 0.1, x, y, rad)
        rg.addColorStop(0, `rgba(0,0,0,${a})`)
        rg.addColorStop(1, 'rgba(255,255,255,0.05)')
        g.fillStyle = rg
        g.beginPath()
        g.arc(x, y, rad, 0, Math.PI * 2)
        g.fill()
      }
      dimple(s * 0.12, s * 0.12, s * 0.045, 0.7)
      dimple(s * 0.88, s * 0.88, s * 0.06, 0.25)

      g.fillStyle = pal.etch
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      setStretch(g, 'ultra-expanded')
      g.font = "800 100px 'Saira Variable', sans-serif"
      const w = g.measureText('OPENCODE').width || 600
      const size = Math.min(170, (100 * s * 0.76) / w)
      g.font = `800 ${size}px 'Saira Variable', sans-serif`
      g.fillText('OPENCODE', s / 2, s * 0.47)
      setStretch(g, 'normal')
      g.globalAlpha = 0.85
      g.font = "500 44px 'Martian Mono Variable', monospace"
      g.fillText('OC-4C 2627', s / 2, s * 0.6)
      g.globalAlpha = 0.65
      g.font = "500 32px 'Martian Mono Variable', monospace"
      g.fillText('NIT ROURKELA IN', s / 2, s * 0.67)
      g.globalAlpha = 1
    },
    onUpdate,
  )
}

/** The die's surface: standard-cell grid, the four core outlines, the shared bus and the bond pads */
export function dieTexture(onUpdate?: () => void) {
  return canvasTexture(
    1024,
    (g, s) => {
      const k = s / DIE
      const X = (v: number) => (v + DIE / 2) * k
      g.strokeStyle = 'rgba(255,255,255,0.07)'
      g.lineWidth = 1
      for (let v = 0; v <= s; v += 9) {
        g.beginPath()
        g.moveTo(v, 0)
        g.lineTo(v, s)
        g.moveTo(0, v)
        g.lineTo(s, v)
        g.stroke()
      }
      // Seal ring around the die
      g.strokeStyle = 'rgba(255,255,255,0.35)'
      g.lineWidth = 3
      g.strokeRect(X(-2.16), X(-2.16), 4.32 * k, 4.32 * k)

      for (const d of DOMAINS) {
        const [x, z] = CORE_XZ[d.id]
        g.strokeStyle = d.color
        g.globalAlpha = 0.75
        g.lineWidth = 3
        g.strokeRect(X(x - 0.98), X(z - 0.98), 1.96 * k, 1.96 * k)
        g.globalAlpha = 0.1
        g.fillStyle = d.color
        g.fillRect(X(x - 0.98), X(z - 0.98), 1.96 * k, 1.96 * k)
      }
      g.globalAlpha = 1

      // The shared bus runs between the cores
      g.strokeStyle = '#e9bc52'
      g.lineWidth = 2.5
      for (const o of [-0.045, 0, 0.045]) {
        g.beginPath()
        g.moveTo(X(-2.02), X(o))
        g.lineTo(X(2.02), X(o))
        g.moveTo(X(o), X(-2.02))
        g.lineTo(X(o), X(2.02))
        g.stroke()
      }

      g.fillStyle = 'rgba(232,224,242,0.95)'
      for (const side of SIDES)
        for (let i = 0; i < PINS; i++) {
          const [x, z] = toWorld(side, pinPos(i) * 0.66, 2.08)
          g.fillRect(X(x) - 0.05 * k, X(z) - 0.05 * k, 0.1 * k, 0.1 * k)
        }
    },
    onUpdate,
  )
}

let glow: THREE.Texture | null = null
/** A soft round spot for glows and signal pulses */
export function glowTexture() {
  if (glow) return glow
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')!
  const rg = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  rg.addColorStop(0, 'rgba(255,255,255,1)')
  rg.addColorStop(0.22, 'rgba(255,255,255,0.55)')
  rg.addColorStop(0.55, 'rgba(255,255,255,0.12)')
  rg.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = rg
  g.fillRect(0, 0, 128, 128)
  glow = new THREE.CanvasTexture(c)
  return glow
}

