import type { SVGProps } from 'react'
import { LOGO_ACCENT, LogoBrace, LogoCodeLines, LogoWordmark } from './logo/LogoPieces'

interface OpenCodeLogoProps extends SVGProps<SVGSVGElement> {
  className?: string
  accentColor?: string
  showText?: boolean
}

/**
 * The OpenCode NIT Rourkela logo, assembled from its parts in ./logo.
 * Inline SVG, so it never depends on the network.
 */
export default function OpenCodeLogo({ className = 'w-full h-full', accentColor, showText = true, ...props }: OpenCodeLogoProps) {
  const accent = accentColor || LOGO_ACCENT

  // The brace and code lines on their own, for small sizes
  if (!showText) {
    return (
      <svg viewBox="340 260 540 450" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} {...props}>
        <LogoBrace />
        <LogoCodeLines accent={accent} />
      </svg>
    )
  }

  return (
    <svg viewBox="0 0 1254 1254" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} {...props}>
      <rect width="1254" height="1254" rx="120" fill="#06090e" />
      <LogoBrace />
      <LogoCodeLines accent={accent} />
      <LogoWordmark accent={accent} />
    </svg>
  )
}
