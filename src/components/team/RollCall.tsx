import { useMemo, useRef } from 'react'
import {
  motion,
  motionValue,
  useAnimationFrame,
  useInView,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
  type MotionValue,
} from 'framer-motion'
import { TEAM, TERM } from '../../data/team'
import { INK, UV } from './look'

/**
 * The club announced its core team with posters: each person in front of
 * their role, set huge in outlined type. The page opens on those roles,
 * running as rows that speed up, reverse and lean with the scroll. The
 * pointer is a spotlight that fills the letters it passes over.
 */

const ROLES = TEAM.map(p => p.role.toUpperCase())
const wrap = (min: number, max: number, v: number) => {
  const r = max - min
  return ((((v - min) % r) + r) % r) + min
}

export default function RollCall() {
  const reduced = useReducedMotion()
  const box = useRef<HTMLElement>(null)
  const inView = useInView(box)
  const xs = useMemo(() => ROLES.map((_, i) => motionValue(-((i * 13) % 50))), [])

  // Scroll speed drives the rows: faster, reversed when scrolling up, leaning into the motion
  const { scrollY } = useScroll()
  const vel = useSpring(useVelocity(scrollY), { damping: 50, stiffness: 400 })
  const boost = useTransform(vel, [-1500, 0, 1500], [-5, 0, 5], { clamp: false })
  const skew = useTransform(vel, [-2500, 0, 2500], [9, 0, -9])

  const px = useMotionValue(-999)
  const py = useMotionValue(-999)
  const sx = useSpring(px, { stiffness: 220, damping: 26 })
  const sy = useSpring(py, { stiffness: 220, damping: 26 })
  const clip = useMotionTemplate`circle(clamp(110px, 16vw, 190px) at ${sx}px ${sy}px)`
  const user = useRef(false)

  useAnimationFrame((t, delta) => {
    if (reduced || !inView) return
    const b = boost.get()
    const back = b < -0.05 ? -1 : 1
    xs.forEach((mv, i) => {
      const dir = i % 2 ? 1 : -1
      const base = 1.5 + i * 0.22 // share of a row per second, in %
      mv.set(wrap(-50, 0, mv.get() + dir * back * base * (1 + Math.abs(b)) * (delta / 1000)))
    })
    // With no pointer on it, the spotlight wanders by itself
    const el = box.current
    if (!user.current && el) {
      px.set(el.clientWidth * (0.5 + 0.34 * Math.sin(t / 2700)))
      py.set(el.clientHeight * (0.52 + 0.28 * Math.sin(t / 1900 + 0.8)))
    }
  })

  return (
    <section
      ref={box}
      className="relative h-[100svh] min-h-[560px] overflow-hidden"
      onPointerMove={e => {
        if (e.pointerType !== 'mouse') return
        user.current = true
        const r = e.currentTarget.getBoundingClientRect()
        px.set(e.clientX - r.left)
        py.set(e.clientY - r.top)
      }}
      onPointerLeave={() => (user.current = false)}
    >
      <Layer xs={xs} skew={skew} reduced={!!reduced} variant="outline" />
      {!reduced && (
        <motion.div className="absolute inset-0" style={{ clipPath: clip, WebkitClipPath: clip }} aria-hidden="true">
          <Layer xs={xs} skew={skew} reduced={false} variant="fill" />
        </motion.div>
      )}

      {/* Keep the title readable over the rows */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{ background: 'radial-gradient(ellipse 46% 34% at 50% 52%, rgba(22,21,61,0.92), rgba(22,21,61,0.5) 55%, transparent 80%)' }}
      />

      <div className="relative z-10 h-full flex flex-col items-center justify-center text-center px-5 pt-16 pointer-events-none">
        <motion.h1
          className="wide font-black leading-[0.86] tracking-[-0.035em] text-[clamp(3.2rem,11.5vw,10.5rem)]"
          style={{ color: INK }}
          initial={reduced ? false : { opacity: 0, scale: 1.12, filter: 'blur(12px)' }}
          animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
          transition={{ duration: 0.9, delay: 0.25, ease: [0.2, 0.8, 0.2, 1] }}
        >
          The core
          <br />
          team
        </motion.h1>
        <motion.p
          className="mt-6 text-lg md:text-xl text-fg/80 max-w-md"
          initial={reduced ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.75 }}
        >
          Five people running OpenCode in <span className="whitespace-nowrap">{TERM}</span>. Scroll to meet them.
        </motion.p>
        <span className="mt-10 scroll-cue" aria-hidden="true" />
      </div>
    </section>
  )
}

function Layer({ xs, skew, reduced, variant }: { xs: MotionValue<number>[]; skew: MotionValue<number>; reduced: boolean; variant: 'outline' | 'fill' }) {
  return (
    <motion.div
      className="absolute inset-0 flex flex-col justify-center gap-[1.2vh] pt-14"
      style={{ skewX: reduced ? 0 : skew }}
      aria-hidden="true"
    >
      {ROLES.map((role, i) => (
        <motion.div
          key={role}
          initial={reduced ? false : { x: `${i % 2 ? -40 : 40}vw`, opacity: 0 }}
          animate={{ x: '0vw', opacity: 1 }}
          transition={{ duration: 1.1, delay: 0.05 + i * 0.08, ease: [0.16, 1, 0.3, 1] }}
        >
          <Row text={role} x={xs[i]} variant={variant} />
        </motion.div>
      ))}
    </motion.div>
  )
}

function Row({ text, x, variant }: { text: string; x: MotionValue<number>; variant: 'outline' | 'fill' }) {
  const tx = useTransform(x, v => `${v}%`)
  const look =
    variant === 'outline'
      ? { color: 'transparent', WebkitTextStroke: '1.5px rgba(244,239,228,0.3)' }
      : { color: UV, textShadow: `0 0 18px ${UV}55` }
  return (
    <div className="whitespace-nowrap leading-[0.82]">
      {/* Two identical halves, so sliding by half its width loops without a seam */}
      <motion.div className="inline-flex" style={{ x: tx }}>
        {[0, 1].map(k => (
          <span key={k} className="wide font-black text-[clamp(2.6rem,15vh,12rem)] tracking-[-0.01em]" style={look}>
            {`${text} `.repeat(3)}
          </span>
        ))}
      </motion.div>
    </div>
  )
}
