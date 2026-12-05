import type { SVGProps } from 'react'
import { BRACE, CODE_LINES, GLYPHS, type LogoPart } from './parts'

/**
 * The logo's parts as flat SVG. Each piece renders paths only, so it can sit
 * in any <svg> that uses the logo's 1254-unit coordinate space.
 */

export const LOGO_WHITE = '#ffffff'
export const LOGO_ACCENT = 'var(--primary, #e9bc52)'

type PieceProps = Omit<SVGProps<SVGPathElement>, 'd' | 'part'> & { accent?: string; white?: string }

export const partFill = (p: LogoPart, accent = LOGO_ACCENT, white = LOGO_WHITE) => (p.accent ? accent : white)

/** One part of the logo */
export function LogoPartPath({ part, accent, white, ...rest }: PieceProps & { part: LogoPart }) {
  return <path d={part.d} fillRule="evenodd" fill={partFill(part, accent, white)} {...rest} />
}

/** The curly brace */
export function LogoBrace(props: PieceProps) {
  return <LogoPartPath part={BRACE} {...props} />
}

/** The nine code lines, three of them in the accent colour */
export function LogoCodeLines(props: PieceProps) {
  return (
    <g>
      {CODE_LINES.map(p => (
        <LogoPartPath key={p.id} part={p} {...props} />
      ))}
    </g>
  )
}

/** OPENCODE, with the second O as the accent ring */
export function LogoWordmark(props: PieceProps) {
  return (
    <g>
      {GLYPHS.map(p => (
        <LogoPartPath key={p.id} part={p} {...props} />
      ))}
    </g>
  )
}
