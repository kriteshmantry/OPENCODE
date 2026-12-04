import type { DomainId } from '../../data/domains'

/* Board geometry in world units. The board lies on the XZ plane at y = 0 and
   the chip sits at the origin. The camera looks from +z, so -z is "back". */

export const BOARD = 44 // board edge length
export const BODY = 6 // package edge length
export const PINS = 12 // pins per side
export const PITCH = BODY / (PINS + 1)
export const pinPos = (i: number) => -BODY / 2 + PITCH * (i + 1)
export const FOOT = BODY / 2 + 0.62 // outer end of each gull-wing foot

export const BASE_Y0 = 0.1 // stand-off under the package
export const BASE_Y1 = 0.42 // top of the moulded base, where the cavity opens
export const LID_H = 0.4
export const DIE = 4.4
export const DIE_TOP = BASE_Y1 + 0.07

/** Where each core sits on the die, clockwise from the back left */
export const CORE_XZ: Record<DomainId, [number, number]> = {
  aiml: [-1.1, -1.1],
  cyber: [1.1, -1.1],
  web: [1.1, 1.1],
  oss: [-1.1, 1.1],
}

export type Side = 'n' | 'e' | 's' | 'w'
export const SIDES: Side[] = ['n', 'e', 's', 'w']

/** Map a point given along a pin row (u) and outward from the chip (v) to world x, z */
export function toWorld(side: Side, u: number, v: number): [number, number] {
  switch (side) {
    case 'e':
      return [v, u]
    case 'w':
      return [-v, u]
    case 'n':
      return [u, -v]
    case 's':
      return [u, v]
  }
}

export type Path = [number, number][]

/**
 * Copper from every pin: most pins run straight out, bend 45° to fan away
 * from their neighbours and run to the edge of the board; every fourth pin
 * only drops to a nearby via.
 */
export function routeBoard() {
  const long: Path[] = []
  const short: { path: Path; via: [number, number] }[] = []
  const edge = BOARD / 2 + 1
  for (const side of SIDES) {
    for (let i = 0; i < PINS; i++) {
      const u = pinPos(i)
      if (i % 4 === 3) {
        const reach = FOOT + 0.55 + (i % 3) * 0.4
        const path: Path = [toWorld(side, u, FOOT - 0.2), toWorld(side, u, reach)]
        short.push({ path, via: path[1] })
        continue
      }
      const off = (i - (PINS - 1) / 2) * 0.5
      const a = Math.abs(off)
      const lead = 0.35
      long.push([
        toWorld(side, u, FOOT - 0.2),
        toWorld(side, u, FOOT + lead),
        toWorld(side, u + off, FOOT + lead + a),
        toWorld(side, u + off, edge),
      ])
    }
  }
  return { long, short }
}

export const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x))
export const easeOutBack = (t: number) => {
  const c1 = 1.5
  const c3 = c1 + 1
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2)
}

/* ── The hero's scroll script ──────────────────────────────────────────
   Progress p runs 0..1 across the pinned hero. The lid comes off first,
   then the camera visits each core in turn, then pulls back. */
export const P_DECAP0 = 0.05
export const P_DECAP1 = 0.22
export const P_TOUR0 = 0.25
export const P_TOUR1 = 0.93
export const SEG = (P_TOUR1 - P_TOUR0) / 4

export type Stage = 'intro' | 'overview' | 'outro' | 0 | 1 | 2 | 3

export function stageAt(p: number): Stage {
  if (p < P_DECAP0 + 0.05) return 'intro'
  if (p < P_TOUR0) return 'overview'
  if (p < P_TOUR1) return Math.min(3, Math.floor((p - P_TOUR0) / SEG)) as 0 | 1 | 2 | 3
  return 'outro'
}

/** The scroll position (as progress) where the tour holds on core i */
export const stopFor = (i: number) => P_TOUR0 + SEG * (i + 0.55)
export const OVERVIEW_P = (P_DECAP1 + P_TOUR0) / 2
