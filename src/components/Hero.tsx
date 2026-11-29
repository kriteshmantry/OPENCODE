import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { motion, useMotionValue, useReducedMotion, useSpring } from 'framer-motion'
import { Link } from 'react-router-dom'
import Chip, { PIN_OUT, PINS_PER_SIDE, VB, pinAt } from './board/Chip'

interface HeroProps {
  onJoinClick?: () => void
  /** False while the power-on screen still covers the page; the intro waits for it */
  ready?: boolean
}

type Box = { w: number; h: number; x: number; y: number; size: number; wide: boolean }
type Trace = { d: string; via?: [number, number]; order: number }

/**
 * Route a trace from every pin out to the edge of the hero. Each trace leaves
 * its pin straight, bends 45° to fan away from its neighbours, then runs
 * straight to the edge, so the traces never cross. Pins on the side facing
 * the text only drop to a nearby via.
 */
function routeTraces(b: Box): Trace[] {
  const k = b.size / VB
  const X = (v: number) => b.x + v * k
  const Y = (v: number) => b.y + v * k
  const fan = 20 * k
  const out: Trace[] = []
  const long = b.wide ? ['top', 'right', 'bottom'] : ['left', 'right', 'bottom']
  const vias = b.wide ? ['left'] : ['top']

  for (let i = 0; i < PINS_PER_SIDE; i++) {
    const p = pinAt(i)
    const off = (i - (PINS_PER_SIDE - 1) / 2) * fan
    const a = Math.abs(off)
    const lead = 14 * k
    const order = Math.abs(i - (PINS_PER_SIDE - 1) / 2)

    for (const side of long) {
      if (side === 'right') {
        const x0 = X(VB - PIN_OUT), y0 = Y(p)
        out.push({ d: `M${x0} ${y0}H${x0 + lead}L${x0 + lead + a} ${y0 + off}H${b.w + 4}`, order })
      } else if (side === 'left') {
        const x0 = X(PIN_OUT), y0 = Y(p)
        out.push({ d: `M${x0} ${y0}H${x0 - lead}L${x0 - lead - a} ${y0 + off}H-4`, order })
      } else if (side === 'top') {
        const x0 = X(p), y0 = Y(PIN_OUT)
        out.push({ d: `M${x0} ${y0}V${y0 - lead}L${x0 + off} ${y0 - lead - a}V-4`, order })
      } else {
        const x0 = X(p), y0 = Y(VB - PIN_OUT)
        out.push({ d: `M${x0} ${y0}V${y0 + lead}L${x0 + off} ${y0 + lead + a}V${b.h + 4}`, order })
      }
    }
    for (const side of vias) {
      const reach = (12 + (i % 3) * 11) * k
      if (side === 'left') {
        const x0 = X(PIN_OUT), y0 = Y(p)
        out.push({ d: `M${x0} ${y0}H${x0 - reach}`, via: [x0 - reach, y0], order })
      } else {
        const x0 = X(p), y0 = Y(PIN_OUT)
        out.push({ d: `M${x0} ${y0}V${y0 - reach}`, via: [x0, y0 - reach], order })
      }
    }
  }
  return out
}

export default function Hero({ onJoinClick, ready = true }: HeroProps) {
  const reduced = useReducedMotion()
  const sectionRef = useRef<HTMLElement>(null)
  // The untransformed wrapper: the chip inside scales and tilts, the wrapper does not
  const chipRef = useRef<HTMLDivElement>(null)
  const [box, setBox] = useState<Box | null>(null)
  const [open, setOpen] = useState(false)
  const [hover, setHover] = useState(false)
  const powered = hover || open

  // Measure where the chip sits so the traces start exactly on its pins
  useLayoutEffect(() => {
    const section = sectionRef.current
    const chip = chipRef.current
    if (!section || !chip) return
    const measure = () => {
      const s = section.getBoundingClientRect()
      const c = chip.getBoundingClientRect()
      setBox({ w: s.width, h: s.height, x: c.left - s.left, y: c.top - s.top, size: c.width, wide: window.innerWidth >= 1024 })
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(section)
    ro.observe(chip)
    return () => ro.disconnect()
  }, [])

  const traces = useMemo(() => (box ? routeTraces(box) : []), [box])

  // The chip leans toward the pointer
  const rx = useSpring(useMotionValue(0), { stiffness: 160, damping: 18 })
  const ry = useSpring(useMotionValue(0), { stiffness: 160, damping: 18 })
  const onTilt = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reduced || e.pointerType !== 'mouse') return
    const r = e.currentTarget.getBoundingClientRect()
    ry.set(((e.clientX - r.left) / r.width - 0.5) * 16)
    rx.set(-((e.clientY - r.top) / r.height - 0.5) * 16)
  }

  const show = ready || !!reduced
  const lines = ['Demystify', 'the machine.']

  return (
    <section ref={sectionRef} className="relative min-h-[100svh] pt-16 overflow-hidden flex flex-col">
      {/* Copper traces from the chip to the edge of the board */}
      {box && (
        <svg className="absolute inset-0 pointer-events-none" width={box.w} height={box.h} aria-hidden="true">
          {traces.map((t, n) => (
            <motion.path
              key={n}
              d={t.d}
              fill="none"
              stroke="var(--trace)"
              strokeWidth={2}
              strokeLinejoin="round"
              initial={reduced ? false : { pathLength: 0 }}
              animate={show ? { pathLength: 1 } : { pathLength: 0 }}
              transition={{ duration: 0.9, delay: 0.25 + t.order * 0.05, ease: [0.4, 0, 0.2, 1] }}
            />
          ))}
          {traces.map(
            (t, n) =>
              t.via && (
                <motion.circle
                  key={`v${n}`}
                  cx={t.via[0]}
                  cy={t.via[1]}
                  r={3.5}
                  fill="var(--bg)"
                  stroke="var(--primary)"
                  strokeWidth={1.6}
                  initial={reduced ? false : { opacity: 0 }}
                  animate={{ opacity: show ? 0.8 : 0 }}
                  transition={{ delay: 1 }}
                />
              ),
          )}
          {powered &&
            !reduced &&
            traces
              .filter(t => !t.via)
              .map((t, n) => (
                <path
                  key={`s${n}`}
                  d={t.d}
                  fill="none"
                  stroke="var(--primary)"
                  strokeWidth={2.4}
                  strokeLinecap="round"
                  className="signal"
                  style={{ animationDelay: `${(n % 12) * -0.13}s` }}
                />
              ))}
        </svg>
      )}

      <div className="relative flex-1 max-w-7xl mx-auto w-full px-5 md:px-8 grid lg:grid-cols-12 items-center gap-12 lg:gap-8 py-12 lg:py-16">
        <div className="lg:col-span-7 relative z-10">
          <h1 className="font-black leading-[0.92] tracking-[-0.025em] text-[clamp(2.7rem,5.4vw,4.9rem)]">
            {lines.map((line, i) => (
              <motion.span
                key={line}
                className="block"
                initial={reduced ? false : { fontVariationSettings: "'wdth' 62", opacity: 0 }}
                animate={show ? { fontVariationSettings: "'wdth' 125", opacity: 1 } : {}}
                transition={{ duration: 1.1, delay: 0.5 + i * 0.12, ease: [0.2, 0.8, 0.2, 1] }}
              >
                {line}
              </motion.span>
            ))}
          </h1>

          <motion.div
            initial={reduced ? false : { opacity: 0, y: 12 }}
            animate={show ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6, delay: 1.1 }}
          >
            <p className="mt-7 text-lg md:text-xl text-muted-fg leading-relaxed max-w-xl">
              OpenCode is the open source and cybersecurity club of NIT Rourkela. We read the source, we write the
              patch, and we break it before anyone else does.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-3">
              <button
                data-magnetic
                onClick={onJoinClick}
                className="h-12 px-6 bg-primary text-bg font-semibold hover:brightness-110 transition-[filter] cursor-pointer"
              >
                Join OpenCode
              </button>
              <button
                onClick={() => setOpen(o => !o)}
                aria-pressed={open}
                className="h-12 px-6 border border-fg/30 text-fg hover:border-fg transition-colors cursor-pointer"
              >
                {open ? 'Close the chip' : 'Open the chip'}
              </button>
              <Link
                to="/domains"
                className="h-12 px-2 inline-flex items-center text-fg underline decoration-primary decoration-2 underline-offset-[6px] hover:text-primary transition-colors"
              >
                Explore the tracks
              </Link>
            </div>
          </motion.div>
        </div>

        <div className="lg:col-span-5 flex flex-col items-center">
          <div
            ref={chipRef}
            className="w-[min(86vw,360px)] lg:w-[min(100%,440px)] [perspective:1100px]"
            onPointerEnter={() => setHover(true)}
            onPointerLeave={() => {
              setHover(false)
              rx.set(0)
              ry.set(0)
            }}
            onPointerMove={onTilt}
            onClick={() => setOpen(o => !o)}
          >
            <motion.div
              style={{ rotateX: rx, rotateY: ry }}
              initial={reduced ? false : { opacity: 0, scale: 0.94 }}
              animate={show ? { opacity: 1, scale: 1 } : {}}
              transition={{ duration: 0.6, ease: [0.2, 0.8, 0.2, 1] }}
              className="cursor-pointer drop-shadow-[0_30px_40px_rgba(0,0,0,0.45)]"
            >
              <Chip open={open} powered={powered} className="block w-full h-auto" />
            </motion.div>
          </div>
          <p className="relative mt-4 px-3 py-1.5 bg-bg text-sm text-muted-fg text-center max-w-xs" aria-live="polite">
            {open
              ? 'The die, its bond wires and the lead frame. Nothing here is a black box.'
              : 'Hover to power the pins. Open the chip to see inside.'}
          </p>
        </div>
      </div>

      <div className="relative border-t border-borderc bg-bg/80 backdrop-blur-[2px]">
        <div className="max-w-7xl mx-auto px-5 md:px-8 h-12 flex items-center justify-between gap-4 text-[13px] text-muted-fg">
          <span>
            <span className="font-mono text-[11px] text-fg mr-2">U1</span>
            OpenCode main board, revision 2026–27
          </span>
          <span className="hidden sm:inline">Open source and cybersecurity, NIT Rourkela, Odisha</span>
        </div>
      </div>
    </section>
  )
}
