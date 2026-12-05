import { BRACE, CODE_LINES, CONTENT, GLYPHS, LOGO_PARTS, type LogoPart } from '../logo/parts'

/**
 * The loading sequence, shared by the flat footprints drawn while three.js
 * downloads and the 3D scene that takes over from them. No three.js here, so
 * the page shell can import it.
 *
 * Logo units: the logo's own 1254-unit SVG space, y pointing down.
 * World units: 100 logo units, x to the right, z toward the viewer, y up.
 */

export const UNIT = 100
export const FOV = 30
const TAN = Math.tan(((FOV / 2) * Math.PI) / 180)

export const CX = CONTENT.x + CONTENT.w / 2
export const CY = CONTENT.y + CONTENT.h / 2
export const toWorld = (x: number, y: number): [number, number] => [(x - CX) / UNIT, (y - CY) / UNIT]

/** Silkscreen ink and ENIG pads, the same in the SVG and the board texture */
export const SILK = 'rgba(244, 239, 228, 0.46)'
export const PAD = '#c9973e'
export const INK_PX = 1.4

export interface Fit {
  w: number
  h: number
  /** Camera height above the board when looking straight down */
  H: number
  /** Half the visible board, in logo units, at that height */
  halfW: number
  halfH: number
  /** Screen pixels per logo unit at that height */
  pxPerUnit: number
  portrait: boolean
}

/** Frame the logo so it fills a set share of the screen, straight down */
export function fitStage(w: number, h: number): Fit {
  const aspect = w / h
  const portrait = aspect < 0.9
  const fillW = portrait ? 0.84 : 0.56
  const fillH = portrait ? 0.5 : 0.56
  const halfH = Math.max(CONTENT.h / 2 / fillH, CONTENT.w / 2 / fillW / aspect)
  return { w, h, H: halfH / TAN / UNIT, halfW: halfH * aspect, halfH, pxPerUnit: h / (2 * halfH), portrait }
}

export const viewBoxOf = (f: Fit) => `${CX - f.halfW} ${CY - f.halfH} ${2 * f.halfW} ${2 * f.halfH}`

/* ── Footprints ────────────────────────────────────────────────────── */

/** Code lines get a courtyard and a pad at each end; the other parts are outlined where they will sit */
export const COURTYARD = 9
export function footprintOutline(p: LogoPart) {
  if (p.kind !== 'line') return p.d
  const { x, y, w, h } = p.box
  const c = COURTYARD
  return `M${x - c} ${y - c}H${x + w + c}V${y + h + c}H${x - c}Z`
}
export function padsOf(p: LogoPart) {
  if (p.kind !== 'line') return []
  const { x, y, w, h } = p.box
  return [
    { x: x - 7, y: y - 4, w: 18, h: h + 8 },
    { x: x + w - 11, y: y - 4, w: 18, h: h + 8 },
  ]
}

/* ── Timeline, in seconds from the moment the 3D board takes over ─── */

export const FOOTPRINT_MS = 640
export const DROP = 0.32
export const HEAVY = 0.46
export const RISE = 0.3

export type PlaceMode = 'drop' | 'rise' | 'heavy'
export interface Placement {
  part: LogoPart
  index: number
  mode: PlaceMode
  at: number
  land: number
}

const placement = (part: LogoPart, mode: PlaceMode, at: number): Omit<Placement, 'index'> => ({
  part,
  mode,
  at,
  land: at + (mode === 'drop' ? DROP : mode === 'heavy' ? HEAVY : RISE),
})

const whiteGlyphs = GLYPHS.filter(g => !g.accent)
const accentO = GLYPHS.find(g => g.accent)!

/** The brace, the code lines in reading order, the letters printed left to right, and the gold O last */
export const PLACEMENTS: Placement[] = [
  placement(BRACE, 'drop', 0.12),
  ...CODE_LINES.map((p, i) => placement(p, 'drop', 0.34 + i * 0.072)),
  ...whiteGlyphs.map((p, i) => placement(p, 'rise', 0.98 + i * 0.05)),
  placement(accentO, 'heavy', 1.3),
].map((p, index) => ({ ...p, index }))

export const PART_COUNT = LOGO_PARTS.length

export const T = {
  tilt: 1.25,
  print0: 0.94,
  print1: 1.38,
  reflow0: 1.82,
  reflow1: 2.3,
  power: 2.12,
  return0: 2.24,
  return1: 2.74,
  dive0: 2.82,
  dive1: 3.36,
  /** Share of the dive after which the O starts to open onto the page */
  irisAt: 0.16,
}

export type Phase = 'footprints' | 'placing' | 'reflow' | 'power'
export function phaseAt(t: number): { phase: Phase; placed: number } {
  if (t < 0) return { phase: 'footprints', placed: 0 }
  const placed = PLACEMENTS.filter(p => p.land <= t).length
  if (placed < PLACEMENTS.length) return { phase: 'placing', placed }
  if (t < T.power + 0.12) return { phase: 'reflow', placed }
  return { phase: 'power', placed }
}

/* ── Traces from the board edges to the parts, in logo units ──────────
   Each runs from a pad on a part outward, fanning out at 45° like a bus. */

export type Route = [number, number][]
const FAR = 3400

export const ROUTES: Route[] = [
  // From the right-hand end of each row of code
  [[856, 325], [905, 325], [985, 245], [FAR, 245]],
  [[856, 404.5], [925, 404.5], [965, 364.5], [FAR, 364.5]],
  [[856, 484], [FAR, 484]],
  [[856, 563.5], [925, 563.5], [965, 603.5], [FAR, 603.5]],
  [[856, 642.5], [905, 642.5], [985, 722.5], [FAR, 722.5]],
  // From the outside of the brace
  [[396, 362], [330, 362], [250, 282], [-FAR, 282]],
  [[396, 398], [310, 398], [270, 358], [-FAR, 358]],
  [[356, 489], [-FAR, 489]],
  [[396, 575], [310, 575], [270, 615], [-FAR, 615]],
  [[396, 611], [330, 611], [270, 671], [-FAR, 671]],
  // Up from the first line of code
  [[560, 292], [560, 230], [520, 190], [520, -FAR]],
  [[650, 292], [650, -FAR]],
  [[750, 292], [750, -FAR]],
  [[820, 292], [820, 230], [860, 190], [860, -FAR]],
  // Down from the letters
  ...[172, 274, 389, 500, 806, 928, 1093].map((x): Route => {
    const y0 = x === 806 ? 932 : 924
    const s = Math.sign(x - CX)
    return [[x, y0], [x, 990], [x + s * 50, 1040], [x + s * 50, FAR]]
  }),
]
