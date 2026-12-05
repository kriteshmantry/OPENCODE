import { useRef } from 'react'
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from 'framer-motion'

/**
 * HackInnovision ran from midnight to noon. Scrolling past the clock runs
 * those twelve hours: the hands sweep, the arc fills, and the moon riding the
 * dial turns into the sun as the stars go out.
 */

const C = 200
const R = 150
const STARS: [number, number, number][] = [
  [42, 48, 1.6], [96, 30, 1.1], [330, 44, 1.4], [366, 104, 1], [24, 140, 1.1], [376, 214, 1.5],
  [30, 300, 1.2], [70, 368, 1.6], [352, 340, 1.1], [300, 380, 1], [140, 18, 1], [250, 22, 1.3],
]

const pad = (n: number) => String(n).padStart(2, '0')

export default function MidnightClock({ color }: { color: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.95', 'end 0.35'] })
  const eased = useSpring(scrollYProgress, { stiffness: 140, damping: 28, mass: 0.4 })
  const p = useTransform(eased, v => (reduced ? 1 : Math.min(1, Math.max(0, v))))

  const hour = useTransform(p, v => v * 360)
  const minute = useTransform(p, v => v * 360 * 12)
  const night = useTransform(p, [0, 0.75], [1, 0])
  const body = useTransform(p, [0, 0.55, 1], [color, '#f3d38a', '#e9bc52'])
  const glow = useTransform(p, [0, 1], ['#2a2350', '#5a4318'])
  const shade = useTransform(p, [0, 0.7], [1, 0])
  const time = useTransform(p, v => {
    const mins = Math.round(v * 720)
    return `${pad(Math.floor(mins / 60))}:${pad(mins % 60)}`
  })
  const left = useTransform(p, v => {
    const h = Math.round((1 - v) * 12)
    return v >= 0.999 ? 'Noon. Hands off keyboards' : `${h} ${h === 1 ? 'hour' : 'hours'} to go`
  })

  return (
    <div
      ref={ref}
      className="relative aspect-square border border-borderc overflow-hidden"
      style={{ background: 'var(--epoxy)' }}
      role="img"
      aria-label="A clock running from midnight to noon, the twelve hours of HackInnovision"
    >
      <svg viewBox="0 0 400 400" className="absolute inset-0 w-full h-full" aria-hidden="true">
        <defs>
          <radialGradient id="hi-sky" cx="50%" cy="50%" r="55%">
            <motion.stop offset="0%" stopColor={glow} stopOpacity={0.9} />
            <stop offset="100%" stopColor="#000" stopOpacity={0} />
          </radialGradient>
        </defs>
        <rect width="400" height="400" fill="url(#hi-sky)" />
        <motion.g style={{ opacity: night }}>
          {STARS.map(([x, y, r], i) => (
            <circle key={i} cx={x} cy={y} r={r} fill="#f4efe4" opacity={0.35 + (i % 3) * 0.2} />
          ))}
        </motion.g>

        {/* Dial */}
        <circle cx={C} cy={C} r={R} fill="none" stroke="rgba(244,239,228,0.16)" strokeWidth={1.5} />
        {Array.from({ length: 60 }, (_, i) => {
          const major = i % 5 === 0
          const a = (i / 60) * Math.PI * 2
          const r0 = R - (major ? 14 : 6)
          return (
            <line
              key={i}
              x1={C + Math.sin(a) * r0}
              y1={C - Math.cos(a) * r0}
              x2={C + Math.sin(a) * R}
              y2={C - Math.cos(a) * R}
              stroke={major ? 'rgba(244,239,228,0.7)' : 'rgba(244,239,228,0.22)'}
              strokeWidth={major ? 3 : 1.2}
            />
          )
        })}
        {[
          ['12', 0],
          ['3', 3],
          ['6', 6],
          ['9', 9],
        ].map(([t, h]) => {
          const a = (Number(h) / 12) * Math.PI * 2
          return (
            <text
              key={t}
              x={C + Math.sin(a) * (R - 32)}
              y={C - Math.cos(a) * (R - 32) + 5}
              textAnchor="middle"
              fontSize="15"
              fill="rgba(244,239,228,0.55)"
              style={{ fontFamily: 'var(--font-sans)' }}
            >
              {t}
            </text>
          )
        })}

        {/* The hours that have run */}
        <motion.circle
          cx={C}
          cy={C}
          r={R - 22}
          fill="none"
          stroke={color}
          strokeWidth={5}
          transform={`rotate(-90 ${C} ${C})`}
          style={{ pathLength: p }}
        />

        {/* Minute hand spins twelve times, hour hand once; each group is centred on the pivot */}
        <motion.g style={{ rotate: minute }}>
          <circle cx={C} cy={C} r={118} fill="none" />
          <line x1={C} y1={C + 14} x2={C} y2={C - 118} stroke={color} strokeWidth={2.5} />
        </motion.g>
        <motion.g style={{ rotate: hour }}>
          <circle cx={C} cy={C} r={R} fill="none" />
          <line x1={C} y1={C + 10} x2={C} y2={C - 84} stroke="#f4efe4" strokeWidth={6} />
          {/* The moon rides the rim and becomes the sun by noon */}
          <motion.circle cx={C} cy={C - R} r={13} style={{ fill: body }} />
          <motion.circle cx={C + 6} cy={C - R - 4} r={11} style={{ fill: 'var(--epoxy)', opacity: shade }} />
        </motion.g>
        <circle cx={C} cy={C} r={7} fill="#f4efe4" />
        <circle cx={C} cy={C} r={3} fill={color} />
      </svg>

      <div className="absolute left-4 top-3.5 pointer-events-none">
        <motion.p className="wide font-bold text-2xl tabular text-fg leading-none">{time}</motion.p>
        <motion.p className="text-[12px] text-muted-fg mt-1.5">{left}</motion.p>
      </div>
    </div>
  )
}
