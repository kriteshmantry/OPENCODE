/* A seven-segment LED display, as on bench equipment.
   Segments: a top, b upper right, c lower right, d bottom, e lower left, f upper left, g middle. */
const GLYPHS: Record<string, string> = {
  '0': 'abcdef', '1': 'bc', '2': 'abged', '3': 'abgcd', '4': 'fgbc', '5': 'afgcd', '6': 'afgedc', '7': 'abc', '8': 'abcdefg', '9': 'abcdfg',
  '-': 'g', ' ': '', A: 'abcefg', E: 'adefg', L: 'def', P: 'abefg', U: 'bcdef', d: 'bcdeg', o: 'cdeg', n: 'ceg', r: 'eg', h: 'cefg', t: 'defg',
}

const W = 30
const H = 52
const T = 5 // segment thickness

// Hexagonal segment outlines in a W×H cell
const SEGMENTS: Record<string, string> = {
  a: `${T},${T / 2} ${T * 1.5},0 ${W - T * 1.5},0 ${W - T},${T / 2} ${W - T * 1.5},${T} ${T * 1.5},${T}`,
  g: `${T},${H / 2} ${T * 1.5},${H / 2 - T / 2} ${W - T * 1.5},${H / 2 - T / 2} ${W - T},${H / 2} ${W - T * 1.5},${H / 2 + T / 2} ${T * 1.5},${H / 2 + T / 2}`,
  d: `${T},${H - T / 2} ${T * 1.5},${H - T} ${W - T * 1.5},${H - T} ${W - T},${H - T / 2} ${W - T * 1.5},${H} ${T * 1.5},${H}`,
  f: `${T / 2},${T} ${T},${T * 1.5} ${T},${H / 2 - T} ${T / 2},${H / 2 - T / 2} 0,${H / 2 - T} 0,${T * 1.5}`,
  b: `${W - T / 2},${T} ${W},${T * 1.5} ${W},${H / 2 - T} ${W - T / 2},${H / 2 - T / 2} ${W - T},${H / 2 - T} ${W - T},${T * 1.5}`,
  e: `${T / 2},${H / 2 + T / 2} ${T},${H / 2 + T} ${T},${H - T * 1.5} ${T / 2},${H - T} 0,${H - T * 1.5} 0,${H / 2 + T}`,
  c: `${W - T / 2},${H / 2 + T / 2} ${W},${H / 2 + T} ${W},${H - T * 1.5} ${W - T / 2},${H - T} ${W - T},${H - T * 1.5} ${W - T},${H / 2 + T}`,
}

interface Props {
  /** Characters to show; a '.' lights the decimal point of the previous digit */
  text: string
  /** Colour of lit segments */
  color?: string
  className?: string
  label: string
}

export default function SevenSeg({ text, color = 'var(--primary)', className = '', label }: Props) {
  const cells: { ch: string; dp: boolean }[] = []
  for (const ch of text) {
    if (ch === '.' && cells.length) cells[cells.length - 1].dp = true
    else cells.push({ ch, dp: false })
  }
  const gap = 10
  const width = cells.length * (W + gap)

  return (
    <svg viewBox={`-4 -2 ${width + 4} ${H + 4}`} className={className} role="img" aria-label={label}>
      <g transform="skewX(-7)">
        {cells.map((cell, i) => {
          const lit = GLYPHS[cell.ch] ?? ''
          return (
            <g key={i} transform={`translate(${i * (W + gap) + 6} 0)`}>
              {Object.entries(SEGMENTS).map(([s, pts]) => (
                <polygon
                  key={s}
                  points={pts}
                  fill={lit.includes(s) ? color : 'currentColor'}
                  opacity={lit.includes(s) ? 1 : 0.09}
                  style={lit.includes(s) ? { filter: `drop-shadow(0 0 3px ${color})` } : undefined}
                />
              ))}
              <rect x={W + 2} y={H - T} width={T} height={T} fill={cell.dp ? color : 'currentColor'} opacity={cell.dp ? 1 : 0.09} />
            </g>
          )
        })}
      </g>
    </svg>
  )
}
