import { useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import {
  motion,
  motionValue,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useTransform,
  type MotionValue,
} from 'framer-motion'
import { TEAM, TERM, type Member } from '../../data/team'
import { GRAIN, INK, STAGE, STAGE_GLOW, UV } from './look'

/**
 * One poster per member, in the style of the club's announcement. The page
 * pins and scrolling slides the posters past sideways. As each one arrives,
 * its photo opens like a shutter, the name rises letter by letter, and the
 * role, set huge behind, drifts at its own speed. The last poster is blank,
 * for whoever is reading to put their own name on.
 */

const N = TEAM.length + 1
const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
const easeOut = (t: number) => 1 - Math.pow(1 - clamp01(t), 3)
const pad2 = (n: number) => String(n).padStart(2, '0')
const FEATHER = 'radial-gradient(ellipse 70% 74% at 50% 46%, #000 52%, transparent 98%)'

export default function Stage({ onJoinClick }: { onJoinClick?: () => void }) {
  const reduced = useReducedMotion()
  const ref = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] })
  // Position along the row of posters: 0 for the first, N - 1 for the last
  const pos = useTransform(scrollYProgress, v => v * (N - 1))
  const x = useTransform(pos, v => `${(-v * 100) / N}%`)

  if (reduced) {
    const still = motionValue(0)
    return (
      <section>
        {TEAM.map((m, i) => (
          <div key={m.name} className="min-h-[100svh] relative">
            <Poster member={m} index={i} offset={still} />
          </div>
        ))}
        <div className="min-h-[100svh] relative">
          <YouPoster offset={still} onJoinClick={onJoinClick} />
        </div>
      </section>
    )
  }

  return (
    <section ref={ref} className="relative" style={{ height: `${100 + (N - 1) * 90}svh` }}>
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        <motion.div className="flex h-full" style={{ width: `${N * 100}%`, x }}>
          {TEAM.map((m, i) => (
            <Panel key={m.name} index={i} pos={pos}>
              {offset => <Poster member={m} index={i} offset={offset} />}
            </Panel>
          ))}
          <Panel index={TEAM.length} pos={pos}>
            {offset => <YouPoster offset={offset} onJoinClick={onJoinClick} />}
          </Panel>
        </motion.div>
        <Progress pos={pos} />
      </div>
    </section>
  )
}

function Panel({ index, pos, children }: { index: number; pos: MotionValue<number>; children: (offset: MotionValue<number>) => ReactNode }) {
  // 0 while this poster is centred; negative before it arrives, positive once it has passed
  const offset = useTransform(pos, v => v - index)
  return (
    <div className="relative h-full shrink-0" style={{ width: `${100 / N}%` }}>
      {children(offset)}
    </div>
  )
}

/** Where you are along the row of posters */
function Progress({ pos }: { pos: MotionValue<number> }) {
  const [i, setI] = useState(0)
  useMotionValueEvent(pos, 'change', v => setI(Math.min(N - 1, Math.max(0, Math.round(v)))))
  const thumb = useTransform(pos, v => `${v * 100}%`)
  const label = i < TEAM.length ? TEAM[i].name : 'You'
  return (
    <div className="absolute left-5 right-5 md:left-12 md:right-12 bottom-5 md:bottom-7 flex items-center gap-4 text-[12px] pointer-events-none" aria-hidden="true">
      <span className="tabular" style={{ color: INK, fontFamily: 'var(--font-mono)' }}>
        {pad2(i + 1)} / {pad2(N)}
      </span>
      <span className="relative h-px flex-1 max-w-[16rem] bg-white/15">
        <motion.span className="absolute inset-y-[-1px] left-0 h-[3px]" style={{ width: `${100 / N}%`, x: thumb, background: UV }} />
      </span>
      <span className="text-fg/70 truncate">{label}</span>
    </div>
  )
}

/* ── A poster ──────────────────────────────────────────────────────── */

function Backdrop({ offset, word, glowAt }: { offset: MotionValue<number>; word: string; glowAt: string }) {
  // The role behind drifts faster than the poster, in the opposite direction on each row
  const a = useTransform(offset, v => `${v * -38}%`)
  const b = useTransform(offset, v => `${v * 26}%`)
  const text = `${word} `.repeat(4)
  const outline = { color: 'transparent', WebkitTextStroke: '1.5px rgba(244,239,228,0.16)' } as const
  return (
    <>
      <div className="absolute inset-0" style={{ background: `radial-gradient(ellipse 60% 55% at ${glowAt}, ${STAGE_GLOW}, ${STAGE} 70%)` }} />
      <div className="absolute inset-0 flex flex-col justify-center gap-[2vh] overflow-hidden pointer-events-none" aria-hidden="true">
        {[a, b, a].map((x, k) => (
          <motion.div
            key={k}
            className="wide font-black whitespace-nowrap leading-[0.82] text-[clamp(4rem,22vh,15rem)] tracking-[-0.01em] -ml-[20%]"
            style={{ x, ...outline, opacity: k === 1 ? 1 : 0.7 }}
          >
            {text}
          </motion.div>
        ))}
      </div>
      <div className="absolute inset-0 opacity-[0.13] mix-blend-overlay pointer-events-none" style={{ backgroundImage: GRAIN }} />
    </>
  )
}

function Poster({ member, index, offset }: { member: Member; index: number; offset: MotionValue<number> }) {
  const here = useTransform(offset, v => 1 - Math.min(1, Math.abs(v)))
  const shutter = useTransform(here, e => {
    const k = (1 - easeOut((e - 0.1) / 0.6)) * 50
    return `inset(${k}% 0% ${k}% 0%)`
  })
  const zoom = useTransform(here, [0, 1], [1.3, 1])
  const tilt = useTransform(offset, v => v * -8)

  return (
    <article className="absolute inset-0 overflow-hidden" aria-label={`${member.name}, ${member.role}`}>
      <Backdrop offset={offset} word={member.role.toUpperCase()} glowAt={index % 2 ? '30% 45%' : '70% 45%'} />

      {/* Photos alternate sides, so the row of posters zig-zags as it passes */}
      <div
        className={`absolute inset-0 px-5 md:px-12 pt-20 pb-16 md:pb-20 flex flex-col items-center lg:items-end justify-center lg:justify-between gap-5 lg:gap-10 ${
          index % 2 ? 'lg:flex-row-reverse' : 'lg:flex-row'
        }`}
      >
        <div className="order-2 lg:order-1 w-full lg:w-auto lg:flex-1 min-w-0 self-stretch lg:self-end flex flex-col justify-end">
          <p className="flex items-center gap-3 text-[12px] md:text-[13px] mb-3 md:mb-5" style={{ color: INK, fontFamily: 'var(--font-mono)' }}>
            <span>{pad2(index + 1)}</span>
            <span className="h-px w-10 bg-white/30" />
            <span className="text-fg/60">OpenCode core team, {TERM}</span>
          </p>
          <BigName lines={member.lines} here={here} />
          <Role here={here}>{member.role}</Role>
        </div>

        <motion.div
          className="order-1 lg:order-2 relative shrink-0 w-[min(66vw,38svh)] lg:w-[min(36vw,64svh)] aspect-square lg:mb-4"
          style={{ rotate: tilt }}
        >
          <motion.div className="absolute inset-0 overflow-hidden" style={{ clipPath: shutter, WebkitClipPath: shutter }}>
            {/* The photos come from the same indigo poster; feather them into it */}
            <div className="w-full h-full" style={{ maskImage: FEATHER, WebkitMaskImage: FEATHER }}>
              <motion.img
                src={member.photo}
                alt=""
                loading={index < 2 ? 'eager' : 'lazy'}
                className="w-full h-full object-cover"
                style={{ scale: zoom }}
              />
            </div>
          </motion.div>
          <Brackets here={here} />
        </motion.div>
      </div>
    </article>
  )
}

/** Corner marks that close in on the photo as it arrives */
function Brackets({ here }: { here: MotionValue<number> }) {
  const inset = useTransform(here, e => `${(1 - easeOut(e)) * -14}%`)
  const o = useTransform(here, [0.3, 0.8], [0, 1])
  return (
    <motion.div className="absolute pointer-events-none" style={{ inset, opacity: o }} aria-hidden="true">
      {['left-0 top-0 border-l-2 border-t-2', 'right-0 top-0 border-r-2 border-t-2', 'left-0 bottom-0 border-l-2 border-b-2', 'right-0 bottom-0 border-r-2 border-b-2'].map(c => (
        <span key={c} className={`absolute w-6 h-6 ${c}`} style={{ borderColor: UV }} />
      ))}
    </motion.div>
  )
}

function Role({ here, children }: { here: MotionValue<number>; children: ReactNode }) {
  const o = useTransform(here, [0.45, 0.85], [0, 1])
  const y = useTransform(here, [0.45, 0.85], [16, 0])
  return (
    <motion.p className="wide font-bold text-[clamp(1.25rem,2.6vw,2.2rem)] mt-3 md:mt-4" style={{ color: UV, opacity: o, y }}>
      {children}
    </motion.p>
  )
}

/* ── Names, fitted to the width they have and rising letter by letter ── */

function useFit(box: RefObject<HTMLElement | null>, deps: unknown[], max = 200) {
  useLayoutEffect(() => {
    const el = box.current
    if (!el) return
    const fit = () => {
      const avail = el.clientWidth
      el.style.fontSize = '100px'
      const lines = Array.from(el.querySelectorAll<HTMLElement>('[data-line]'))
      const widest = Math.max(1, ...lines.map(l => l.scrollWidth))
      el.style.fontSize = `${Math.min(max, (98 * avail) / widest, window.innerHeight * 0.17)}px`
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(el)
    // Measure again once the display face is in: the fallback font is much narrower
    let alive = true
    document.fonts?.load("900 100px 'Saira Variable'").then(() => alive && fit(), () => {})
    document.fonts?.addEventListener('loadingdone', fit)
    return () => {
      alive = false
      ro.disconnect()
      document.fonts?.removeEventListener('loadingdone', fit)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
}

function BigName({ lines, here }: { lines: string[]; here: MotionValue<number> }) {
  const box = useRef<HTMLHeadingElement>(null)
  useFit(box, [lines.join(' ')], 190)
  let k = 0
  return (
    <h2 ref={box} className="fit-text wide font-black leading-[0.86] tracking-[-0.035em] w-full" style={{ color: INK }}>
      {lines.map(line => (
        <span key={line} data-line className="block w-max overflow-hidden pb-[0.1em] -mb-[0.1em]">
          {line.split('').map(ch => (
            <Letter key={k} ch={ch} k={k++} here={here} />
          ))}
        </span>
      ))}
    </h2>
  )
}

function Letter({ ch, k, here }: { ch: string; k: number; here: MotionValue<number> }) {
  const y = useTransform(here, e => `${(1 - easeOut((e - 0.2 - k * 0.022) / 0.42)) * 115}%`)
  const r = useTransform(here, e => (1 - easeOut((e - 0.2 - k * 0.022) / 0.42)) * 12)
  return (
    <motion.span className="inline-block origin-bottom-left" style={{ y, rotate: r }}>
      {ch === ' ' ? ' ' : ch}
    </motion.span>
  )
}

/* ── The blank poster ─────────────────────────────────────────────── */

function YouPoster({ offset, onJoinClick }: { offset: MotionValue<number>; onJoinClick?: () => void }) {
  const [name, setName] = useState('')
  const box = useRef<HTMLDivElement>(null)
  const shown = name.trim() || 'Your name'
  useFit(box, [shown], 190)
  const here = useTransform(offset, v => 1 - Math.min(1, Math.abs(v)))
  const frame = useTransform(here, [0, 1], [0.6, 1])

  return (
    <article className="absolute inset-0 overflow-hidden" aria-label="Your place on the team">
      <Backdrop offset={offset} word="MEMBER" glowAt="50% 40%" />

      <div className="absolute inset-0 px-5 md:px-12 pt-20 pb-16 md:pb-20 flex flex-col lg:flex-row items-center lg:items-end justify-center lg:justify-between gap-5 lg:gap-10">
        <div className="order-2 lg:order-1 w-full lg:flex-1 min-w-0 flex flex-col justify-end">
          <p className="flex items-center gap-3 text-[12px] md:text-[13px] mb-3 md:mb-5" style={{ color: INK, fontFamily: 'var(--font-mono)' }}>
            <span>{pad2(N)}</span>
            <span className="h-px w-10 bg-white/30" />
            <span className="text-fg/60">Next on the board</span>
          </p>
          <div ref={box} className="fit-text w-full">
            <span data-line className="block w-max wide font-black leading-[0.9] tracking-[-0.035em] invisible h-0 overflow-hidden" aria-hidden="true">
              {shown}
            </span>
            <label className="sr-only" htmlFor="your-name">
              Your name
            </label>
            <input
              id="your-name"
              value={name}
              onChange={e => setName(e.target.value.slice(0, 22))}
              placeholder="Your name"
              autoComplete="off"
              spellCheck={false}
              className="block w-full bg-transparent wide font-black leading-[0.95] tracking-[-0.035em] outline-none placeholder:text-white/25 border-b-2 border-dashed border-white/25 focus:border-[#a891ff] pb-1"
              style={{ fontSize: 'inherit', color: INK, caretColor: UV }}
            />
          </div>
          <p className="wide font-bold text-[clamp(1.25rem,2.6vw,2.2rem)] mt-3 md:mt-4" style={{ color: UV }}>
            Member
          </p>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3 mt-5">
            <button
              type="button"
              data-magnetic
              onClick={onJoinClick}
              className="h-12 px-6 bg-primary text-bg font-semibold hover:brightness-110 transition-[filter] cursor-pointer"
            >
              {name.trim() ? `Join as ${name.trim().split(' ')[0]}` : 'Join OpenCode'}
            </button>
            <span className="text-fg/70 text-sm max-w-xs">Every lead on this page started as a member. Type your name to try the poster on.</span>
          </div>
        </div>

        <motion.div className="order-1 lg:order-2 relative shrink-0 w-[min(56vw,32svh)] lg:w-[min(30vw,54svh)] aspect-square lg:mb-4" style={{ scale: frame }}>
          <div className="absolute inset-0 border-2 border-dashed border-white/30 overflow-hidden flex items-center justify-center">
            <span className="team-scan absolute inset-x-0 h-1/3" aria-hidden="true" />
            <svg viewBox="0 0 100 100" className="w-1/2 opacity-40" aria-hidden="true">
              <circle cx="50" cy="36" r="17" fill="none" stroke={INK} strokeWidth="2.5" strokeDasharray="5 5" />
              <path d="M18 92 C20 66 34 58 50 58 C66 58 80 66 82 92" fill="none" stroke={INK} strokeWidth="2.5" strokeDasharray="5 5" />
            </svg>
            <span className="absolute bottom-3 left-0 right-0 text-center text-[12px] text-fg/60">Your photo</span>
          </div>
        </motion.div>
      </div>
    </article>
  )
}
