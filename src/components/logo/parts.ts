/**
 * The OpenCode logo, broken into the eighteen parts it is drawn from: the
 * brace, nine code lines and the eight letters of the wordmark.
 *
 * Every part is a filled outline in the logo's own 1254 × 1254 space, so the
 * flat logo, the loader's silkscreen footprints and its 3D models are all cut
 * from the same shapes and always line up.
 */

export const LOGO_SIZE = 1254

export type LogoPartKind = 'brace' | 'line' | 'glyph'

export interface Box {
  x: number
  y: number
  w: number
  h: number
}

export interface LogoPart {
  id: string
  kind: LogoPartKind
  /** Filled outline; holes use the even-odd rule */
  d: string
  /** Printed in the accent colour instead of white */
  accent: boolean
  box: Box
  /** Code lines: the row of code, top to bottom */
  row?: number
  /** Glyphs: the letter */
  char?: string
}

const r1 = (v: number) => Math.round(v * 10) / 10

/** A rectangle with lightly rounded corners, as one path */
export function roundedRect({ x, y, w, h }: Box, r = 6) {
  return (
    `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h - r}` +
    `A${r} ${r} 0 0 1 ${x + w - r} ${y + h}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + h - r}V${y + r}` +
    `A${r} ${r} 0 0 1 ${x + r} ${y}Z`
  )
}

/** An elliptical ring: the outer edge and the hole, drawn in opposite directions */
function ring(cx: number, cy: number, rx: number, ry: number, ix: number, iy: number) {
  return (
    `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0Z` +
    `M${cx - ix} ${cy}a${ix} ${iy} 0 1 1 ${2 * ix} 0a${ix} ${iy} 0 1 1 ${-2 * ix} 0Z`
  )
}

/* ── The brace ─────────────────────────────────────────────────────── */

export const BRACE: LogoPart = {
  id: 'brace',
  kind: 'brace',
  accent: false,
  box: { x: 360, y: 275, w: 150, h: 418 },
  d:
    'M510 275H475C430 275 400 305 400 350V412C400 440 385 455 360 466V512C385 520 400 535 400 562V625' +
    'C400 668 430 693 475 693H510V640H485C468 640 460 630 460 615V548C460 520 445 500 425 487' +
    'C445 475 460 455 460 425V355C460 340 468 330 485 330H510Z',
}

/* ── The code lines ────────────────────────────────────────────────── */

const LINES: [row: number, x: number, y: number, w: number, h: number, accent: boolean][] = [
  [0, 530, 298, 162, 54, true],
  [0, 711, 298, 139, 54, false],
  [1, 530, 377, 241, 55, false],
  [1, 790, 377, 60, 55, false],
  [2, 530, 457, 57, 54, true],
  [2, 606, 457, 244, 54, false],
  [3, 530, 536, 320, 55, true],
  [4, 530, 615, 241, 55, false],
  [4, 790, 615, 60, 55, false],
]

export const CODE_LINES: LogoPart[] = LINES.map(([row, x, y, w, h, accent], i) => {
  const box = { x, y, w, h }
  return { id: `line-${i}`, kind: 'line', row, accent, box, d: roundedRect(box) }
})

/* ── The wordmark ──────────────────────────────────────────────────────
   The original letters are drawn with 32-unit strokes; these are the same
   letters as filled outlines. */

// C: a 51-unit arc opening to the right, centred at (664.5, 854), with square ends
const C_OUT = { x: r1(664.5 + (40.5 * 67) / 51), y: r1((31 * 67) / 51) }
const C_IN = { x: r1(664.5 + (40.5 * 35) / 51), y: r1((31 * 35) / 51) }

export const GLYPHS: LogoPart[] = [
  { char: 'O', box: { x: 105, y: 788, w: 134, h: 132 }, d: ring(172, 854, 67, 66, 35, 34) },
  {
    char: 'P',
    box: { x: 258, y: 788, w: 100, h: 132 },
    d: 'M258 788H310A48 48 0 0 1 310 884H290V920H258Z M290 820V852H310A16 16 0 0 0 310 820Z',
  },
  { char: 'E', box: { x: 374, y: 788, w: 94, h: 132 }, d: 'M374 788H468V808H404V838H468V858H404V900H468V920H374Z' },
  { char: 'N', box: { x: 485, y: 788, w: 112, h: 132 }, d: 'M485 788H515L567 871.7V788H597V920H567L515 836.3V920H485Z' },
  {
    char: 'C',
    box: { x: 597, y: 787, w: 121, h: 134 },
    d:
      `M${C_OUT.x} ${854 - C_OUT.y}A67 67 0 1 0 ${C_OUT.x} ${854 + C_OUT.y}` +
      `L${C_IN.x} ${854 + C_IN.y}A35 35 0 1 1 ${C_IN.x} ${854 - C_IN.y}Z`,
  },
  { char: 'O', accent: true, box: { x: 716, y: 748, w: 180, h: 180 }, d: ring(806, 838, 90, 90, 45, 45) },
  {
    char: 'D',
    box: { x: 912, y: 788, w: 115, h: 132 },
    d:
      'M912 788H940C995 788 1027 815 1027 854C1027 893 995 920 940 920H912Z' +
      ' M944 820V888C977 888 995 872 995 854C995 836 977 820 944 820Z',
  },
  { char: 'E', box: { x: 1041, y: 788, w: 105, h: 132 }, d: 'M1041 788H1146V808H1071V838H1146V858H1071V900H1146V920H1041Z' },
].map((g, i) => ({ id: `glyph-${i}`, kind: 'glyph' as const, accent: false, ...g }))

/** The accent O: the ring in "CODE" */
export const ACCENT_O = GLYPHS[5]
export const RING = { cx: 806, cy: 838, outer: 90, inner: 45 }

export const LOGO_PARTS: LogoPart[] = [BRACE, ...CODE_LINES, ...GLYPHS]

/** Everything drawn: the mark above, the wordmark below */
export const CONTENT: Box = { x: 105, y: 275, w: 1041, h: 653 }
/** The brace and code lines on their own */
export const MARK: Box = { x: 360, y: 275, w: 490, h: 418 }

export const partCentre = (p: LogoPart) => ({ x: p.box.x + p.box.w / 2, y: p.box.y + p.box.h / 2 })
