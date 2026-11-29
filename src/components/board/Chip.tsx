import { forwardRef, useId } from 'react'
import { motion, useReducedMotion } from 'framer-motion'

/* Geometry of the package in its 400×400 viewBox.
   A 48-pin quad flat package: 12 pins per side at a 20-unit pitch. */
export const VB = 400
export const BODY0 = 70
export const BODY1 = 330
export const PIN_OUT = 36 // how far the pins reach out from the body edge, as a coordinate
export const PINS_PER_SIDE = 12
const PITCH = (BODY1 - BODY0) / (PINS_PER_SIDE + 1)
export const pinAt = (i: number) => BODY0 + PITCH * (i + 1)

const DIE0 = 152
const DIE1 = 248
const DIE_PITCH = (DIE1 - DIE0) / (PINS_PER_SIDE + 1)
const dieAt = (i: number) => DIE0 + DIE_PITCH * (i + 1)
const TIP = 116 // where lead-frame fingers stop, measured from the outside
const converge = (p: number) => 200 + (p - 200) * 0.6

type Side = 'top' | 'right' | 'bottom' | 'left'
const SIDES: Side[] = ['top', 'right', 'bottom', 'left']

/** Pin rectangle, lead-frame finger and bond wire for one pin */
function pinGeometry(side: Side, i: number) {
  const p = pinAt(i)
  const c = converge(p)
  const d = dieAt(i)
  switch (side) {
    case 'left':
      return { pin: { x: PIN_OUT, y: p - 4.5, w: BODY0 - PIN_OUT, h: 9 }, finger: [BODY0, p, TIP, c], wire: [TIP, c, DIE0 + 4, d] }
    case 'right':
      return { pin: { x: BODY1, y: p - 4.5, w: BODY0 - PIN_OUT, h: 9 }, finger: [BODY1, p, VB - TIP, c], wire: [VB - TIP, c, DIE1 - 4, d] }
    case 'top':
      return { pin: { x: p - 4.5, y: PIN_OUT, w: 9, h: BODY0 - PIN_OUT }, finger: [p, BODY0, c, TIP], wire: [c, TIP, d, DIE0 + 4] }
    case 'bottom':
      return { pin: { x: p - 4.5, y: BODY1, w: 9, h: BODY0 - PIN_OUT }, finger: [p, BODY1, c, VB - TIP], wire: [c, VB - TIP, d, DIE1 - 4] }
  }
}

interface ChipProps {
  /** Lid removed, die visible */
  open: boolean
  /** Pins lit, as if the board were powered and probed */
  powered: boolean
  className?: string
}

/**
 * U1: the club as a chip. Closed, it is an epoxy package etched OPENCODE;
 * opened, the lid lifts to show the lead frame, the bond wires and the die.
 */
const Chip = forwardRef<SVGSVGElement, ChipProps>(function Chip({ open, powered, className = '' }, ref) {
  const reduced = useReducedMotion()
  const uid = useId().replace(/:/g, '')
  const all = SIDES.flatMap(side => Array.from({ length: PINS_PER_SIDE }, (_, i) => ({ side, i, g: pinGeometry(side, i) })))

  return (
    <svg ref={ref} viewBox={`0 0 ${VB} ${VB}`} className={className} role="img" aria-label={open ? 'The OpenCode chip with its lid removed, showing the die and bond wires' : 'The OpenCode chip, a 48-pin package etched OPENCODE'}>
      <defs>
        <linearGradient id={`gold-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f7dc8f" />
          <stop offset="0.5" stopColor="#e2b24a" />
          <stop offset="1" stopColor="#b98a2c" />
        </linearGradient>
        <linearGradient id={`epoxy-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#24212b" />
          <stop offset="1" stopColor="var(--epoxy)" />
        </linearGradient>
        <linearGradient id={`die-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8a78b8" />
          <stop offset="0.45" stopColor="#4f3f86" />
          <stop offset="0.7" stopColor="#2f6f86" />
          <stop offset="1" stopColor="#7e6aa8" />
        </linearGradient>
        <pattern id={`grid-${uid}`} width="3" height="3" patternUnits="userSpaceOnUse">
          <path d="M3 0H0V3" fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth="0.4" />
        </pattern>
        <filter id={`glow-${uid}`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="2.2" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Pins */}
      <g filter={powered ? `url(#glow-${uid})` : undefined}>
        {all.map(({ side, i, g }) => (
          <rect
            key={`${side}${i}`}
            x={g.pin.x}
            y={g.pin.y}
            width={g.pin.w}
            height={g.pin.h}
            fill={`url(#gold-${uid})`}
            opacity={powered ? 1 : 0.88}
          />
        ))}
      </g>

      {/* Cavity under the lid: lead frame, die and wires */}
      <rect x={BODY0} y={BODY0} width={BODY1 - BODY0} height={BODY1 - BODY0} fill="#0c0a10" />
      <g opacity={open ? 1 : 0} style={{ transition: 'opacity 0.3s' }}>
        {all.map(({ side, i, g }) => (
          <line key={`f${side}${i}`} x1={g.finger[0]} y1={g.finger[1]} x2={g.finger[2]} y2={g.finger[3]} stroke="#c99b3a" strokeWidth="4.5" strokeLinecap="square" opacity="0.85" />
        ))}
        <rect x={DIE0 - 6} y={DIE0 - 6} width={DIE1 - DIE0 + 12} height={DIE1 - DIE0 + 12} fill="#9a7a34" opacity="0.5" />
        <rect x={DIE0} y={DIE0} width={DIE1 - DIE0} height={DIE1 - DIE0} fill={`url(#die-${uid})`} />
        <rect x={DIE0} y={DIE0} width={DIE1 - DIE0} height={DIE1 - DIE0} fill={`url(#grid-${uid})`} />
        {/* Functional blocks on the die */}
        <rect x={DIE0 + 12} y={DIE0 + 12} width="34" height="30" fill="rgba(255,255,255,0.10)" stroke="rgba(255,255,255,0.35)" strokeWidth="0.6" />
        <rect x={DIE0 + 52} y={DIE0 + 12} width="32" height="30" fill="rgba(46,190,200,0.16)" stroke="rgba(255,255,255,0.3)" strokeWidth="0.6" />
        <rect x={DIE0 + 12} y={DIE0 + 48} width="72" height="14" fill="rgba(233,188,82,0.18)" stroke="rgba(255,255,255,0.3)" strokeWidth="0.6" />
        <text x="200" y={DIE0 + 77} textAnchor="middle" fill="rgba(255,255,255,0.9)" style={{ fontFamily: 'Saira Variable', fontStretch: '125%', fontWeight: 800, fontSize: 9.5, letterSpacing: 0.5 }}>
          OPENCODE
        </text>
        <text x="200" y={DIE0 + 86} textAnchor="middle" fill="rgba(255,255,255,0.65)" style={{ fontFamily: 'Martian Mono Variable', fontSize: 4.2 }}>
          DEMYSTIFY THE MACHINE
        </text>
        {/* Bond pads on the die edge */}
        {all.map(({ side, i, g }) => (
          <rect key={`p${side}${i}`} x={g.wire[2] - 2} y={g.wire[3] - 2} width="4" height="4" fill="#d9d2e6" />
        ))}
        {/* Bond wires */}
        {all.map(({ side, i, g }, k) => {
          const [x1, y1, x2, y2] = g.wire
          const mx = (x1 + x2) / 2 + (side === 'top' || side === 'bottom' ? 0 : (y2 - y1) * 0.08)
          const my = (y1 + y2) / 2 + (side === 'left' || side === 'right' ? 0 : (x2 - x1) * 0.08)
          return (
            <motion.path
              key={`w${side}${i}`}
              d={`M${x1} ${y1} Q${mx} ${my} ${x2} ${y2}`}
              fill="none"
              stroke="#f3d27a"
              strokeWidth="0.9"
              initial={false}
              animate={{ pathLength: open ? 1 : 0 }}
              transition={reduced ? { duration: 0 } : { duration: 0.35, delay: open ? 0.35 + (k % PINS_PER_SIDE) * 0.025 : 0 }}
            />
          )
        })}
      </g>

      {/* The epoxy lid */}
      <motion.g
        initial={false}
        animate={open ? { opacity: 0, y: -26 } : { opacity: 1, y: 0 }}
        transition={reduced ? { duration: 0 } : { duration: 0.55, ease: [0.7, 0, 0.2, 1] }}
        style={{ pointerEvents: open ? 'none' : 'auto' }}
      >
        <rect x={BODY0} y={BODY0} width={BODY1 - BODY0} height={BODY1 - BODY0} fill={`url(#epoxy-${uid})`} />
        <rect x={BODY0 + 6} y={BODY0 + 6} width={BODY1 - BODY0 - 12} height={BODY1 - BODY0 - 12} fill="none" stroke="rgba(255,255,255,0.06)" />
        <circle cx={BODY0 + 22} cy={BODY0 + 22} r="7" fill="#0b0a0e" stroke="rgba(255,255,255,0.08)" />
        <text x="200" y="196" textAnchor="middle" fill="var(--etch)" style={{ fontFamily: 'Saira Variable', fontStretch: '125%', fontWeight: 800, fontSize: 36, letterSpacing: -0.5 }}>
          OPENCODE
        </text>
        <text x="200" y="222" textAnchor="middle" fill="var(--etch)" opacity="0.8" style={{ fontFamily: 'Martian Mono Variable', fontSize: 11 }}>
          OSS/SEC-2627
        </text>
        <text x="200" y="240" textAnchor="middle" fill="var(--etch)" opacity="0.65" style={{ fontFamily: 'Martian Mono Variable', fontSize: 9 }}>
          NIT ROURKELA IN
        </text>
      </motion.g>
    </svg>
  )
})

export default Chip
