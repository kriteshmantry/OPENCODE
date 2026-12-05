import { useEffect, useRef, useState } from 'react'
import { motion, useInView, useReducedMotion } from 'framer-motion'

/**
 * HackNITR 7.0's poster was a desk calendar reading "1 day to go". Here the
 * calendar counts down from a week out to the days themselves, one page at a
 * time, while Xori, the HackNITR robot, watches from the side.
 */

const RED = '#d9443a'
const BLUE = '#2f5fd0'
const DAYS = [7, 6, 5, 4, 3, 2, 1]
const FLIP_MS = 290

export default function FlipCalendar({ replayLabel = 'Count down again' }: { replayLabel?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { once: true, amount: 0.55 })
  const reduced = useReducedMotion()
  const [flipped, setFlipped] = useState(0)
  const [run, setRun] = useState(0)

  useEffect(() => {
    if (!inView) return
    if (reduced) {
      setFlipped(DAYS.length)
      return
    }
    setFlipped(0)
    let n = 0
    let tick = 0
    // Let a replay's pages settle back before the countdown starts again
    const wait = window.setTimeout(
      () => {
        tick = window.setInterval(() => {
          n += 1
          setFlipped(n)
          if (n >= DAYS.length) window.clearInterval(tick)
        }, FLIP_MS)
      },
      run === 0 ? 350 : 650,
    )
    return () => {
      window.clearTimeout(wait)
      window.clearInterval(tick)
    }
  }, [inView, reduced, run])

  const done = flipped >= DAYS.length

  return (
    <div>
      <div
        ref={ref}
        className="relative aspect-square border border-borderc overflow-hidden flex items-center justify-center"
        style={{ background: 'var(--epoxy)' }}
        role="img"
        aria-label="A desk calendar counting down the days to HackNITR 7.0, on 3 and 4 January 2026"
      >
        <div className="relative w-[70%]" style={{ perspective: 900 }}>
          {/* Paper underneath, so the stack has some thickness */}
          <div className="absolute left-[3%] right-[3%] -bottom-[7px] h-3 bg-[#d8d1c4]" />
          <div className="absolute left-[1.5%] right-[1.5%] -bottom-[3.5px] h-3 bg-[#e6dfd2]" />

          <div className="relative aspect-[5/4]">
            {/* The days themselves, always at the back */}
            <Page z={0}>
              <div className="flex items-baseline gap-3">
                <span className="wide font-black leading-none text-[clamp(2.6rem,7vw,4.2rem)]" style={{ color: RED }}>
                  3–4
                </span>
                <span className="wide font-bold leading-tight text-[clamp(1rem,2.4vw,1.4rem)]" style={{ color: BLUE }}>
                  Jan
                  <br />
                  2026
                </span>
              </div>
              <p className="mt-3 text-[13px] font-semibold text-[#2b2830]">May the hack be with you</p>
            </Page>
            {DAYS.map((d, i) => (
              <motion.div
                key={d}
                className="absolute inset-0"
                style={{ zIndex: DAYS.length - i, transformOrigin: 'top center', backfaceVisibility: 'hidden' }}
                initial={false}
                animate={{ rotateX: i < flipped ? 180 : 0 }}
                transition={{ duration: run > 0 && flipped === 0 ? 0.4 : 0.5, ease: [0.45, 0, 0.25, 1] }}
              >
                <Page z={0}>
                  <div className="flex items-center gap-4">
                    <span className="wide font-black leading-none text-[clamp(3.4rem,9vw,5.4rem)]" style={{ color: RED }}>
                      {d}
                    </span>
                    <span className="wide font-bold leading-tight text-[clamp(1rem,2.4vw,1.45rem)]" style={{ color: BLUE }}>
                      {d === 1 ? 'Day' : 'Days'}
                      <br />
                      to go
                    </span>
                  </div>
                  <p className="mt-3 text-[12px] text-[#6b6672]">HackNITR 7.0</p>
                </Page>
              </motion.div>
            ))}
          </div>

          {/* Spiral binding across the top edge */}
          <div className="absolute -top-2.5 left-[6%] right-[6%] flex justify-between pointer-events-none" style={{ zIndex: 20 }}>
            {Array.from({ length: 11 }, (_, i) => (
              <span key={i} className="block w-[5px] h-5 rounded-[2px] bg-[#3a3742] border border-[#6f6a78]" />
            ))}
          </div>

          <Xori />
        </div>
      </div>
      <div className="flex items-center justify-between gap-4 mt-3 text-[13px] text-muted-fg">
        <span>{done ? 'Xori kept count.' : 'Counting down…'}</span>
        <button
          type="button"
          onClick={() => setRun(r => r + 1)}
          disabled={!done || !!reduced}
          className="underline underline-offset-4 decoration-borderc hover:text-fg hover:decoration-fg disabled:opacity-40 disabled:no-underline cursor-pointer disabled:cursor-default"
        >
          {replayLabel}
        </button>
      </div>
    </div>
  )
}

function Page({ children, z }: { children: React.ReactNode; z: number }) {
  return (
    <div
      className="absolute inset-0 flex flex-col items-center justify-center bg-[#f4efe4] border border-black/10"
      style={{
        zIndex: z,
        backgroundImage: 'radial-gradient(rgba(43,40,48,0.13) 1px, transparent 1.2px)',
        backgroundSize: '14px 14px',
      }}
    >
      {children}
    </div>
  )
}

/** Xori peeks round the right-hand edge of the calendar, blinking */
function Xori() {
  return (
    <svg
      viewBox="0 0 64 96"
      className="absolute -right-[19%] bottom-[-6%] w-[24%] pointer-events-none"
      style={{ zIndex: 30 }}
      aria-hidden="true"
    >
      {/* Antenna with its LED */}
      <line x1="30" y1="4" x2="30" y2="16" stroke="#9b97a3" strokeWidth="2" />
      <circle cx="30" cy="5" r="3.2" fill="#e9bc52" className="xori-led" />
      {/* Head */}
      <rect x="10" y="16" width="40" height="32" rx="5" fill="#c9c6cf" stroke="#6f6a78" strokeWidth="1.5" />
      <rect x="15" y="23" width="30" height="16" rx="3" fill="#1d1b22" />
      <g className="xori-eyes">
        <rect x="20" y="28" width="6" height="6" rx="1" fill="#6fdcf2" />
        <rect x="34" y="28" width="6" height="6" rx="1" fill="#6fdcf2" />
      </g>
      <rect x="6" y="27" width="4" height="10" rx="1" fill="#8d8899" />
      <rect x="50" y="27" width="4" height="10" rx="1" fill="#8d8899" />
      {/* Body, with an arm resting on the calendar */}
      <rect x="16" y="52" width="28" height="30" rx="4" fill="#b8b4bf" stroke="#6f6a78" strokeWidth="1.5" />
      <rect x="25" y="59" width="10" height="6" rx="1" fill="#e9bc52" opacity="0.85" />
      <path d="M16 60 L4 54 L2 60 L14 66 Z" fill="#a9a5b1" stroke="#6f6a78" strokeWidth="1.2" />
      <rect x="20" y="82" width="7" height="12" fill="#8d8899" />
      <rect x="33" y="82" width="7" height="12" fill="#8d8899" />
    </svg>
  )
}
