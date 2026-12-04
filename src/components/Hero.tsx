import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react'
import {
  AnimatePresence,
  motion,
  useInView,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useTransform,
  type MotionValue,
} from 'framer-motion'
import { Link, useNavigate } from 'react-router-dom'
import Chip from './board/Chip'
import { DOMAINS, inlineName } from '../data/domains'
import { OVERVIEW_P, P_TOUR0, SEG, stageAt, stopFor, type Stage } from './three/geometry'
import { hasWebGL, useBoardPalette } from './three/palette'
import { scrollToY } from '../lib/scroll'

// three.js loads after the page does; the flat chip stands in until it is ready
const HeroScene = lazy(() => import('./three/HeroScene'))

interface HeroProps {
  onJoinClick?: () => void
  /** False while the power-on screen still covers the page; the intro waits for it */
  ready?: boolean
}

function useMedia(query: string) {
  const [match, setMatch] = useState(() => typeof window !== 'undefined' && window.matchMedia(query).matches)
  useEffect(() => {
    const mq = window.matchMedia(query)
    const on = () => setMatch(mq.matches)
    on()
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [query])
  return match
}

/**
 * The hero is pinned while you scroll through it. The chip sits on the board;
 * scrolling lifts its lid, the four cores grow out of the die, and the camera
 * visits each one in turn before pulling back.
 */
export default function Hero({ onJoinClick, ready = true }: HeroProps) {
  const reduced = !!useReducedMotion()
  const navigate = useNavigate()
  const sectionRef = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ['start start', 'end end'] })
  const [stage, setStage] = useState<Stage>('intro')
  useMotionValueEvent(scrollYProgress, 'change', v => {
    if (reduced) return
    const s = stageAt(v)
    setStage(prev => (prev === s ? prev : s))
  })

  const inView = useInView(sectionRef)
  const wide = useMedia('(min-width: 1024px)')
  const palette = useBoardPalette()
  const [webgl] = useState(hasWebGL)
  const [sceneReady, setSceneReady] = useState(false)
  const labels = useRef<(HTMLElement | null)[]>([])
  const onSceneReady = useCallback(() => setSceneReady(true), [])

  const jump = useCallback((p: number) => {
    const el = sectionRef.current
    if (!el) return
    const top = el.getBoundingClientRect().top + window.scrollY
    scrollToY(top + p * (el.offsetHeight - window.innerHeight))
  }, [])

  const pick = useCallback(
    (i: number) => {
      if (reduced) {
        if (i >= 0) navigate(`/domains?d=${DOMAINS[i].id}`)
        return
      }
      jump(i < 0 ? OVERVIEW_P : stopFor(i))
    },
    [reduced, navigate, jump],
  )

  const show = ready || reduced
  // The headline's width animation plays once, on the first arrival
  const played = useRef(false)
  useEffect(() => {
    if (show) {
      const id = setTimeout(() => (played.current = true), 1800)
      return () => clearTimeout(id)
    }
  }, [show])

  return (
    <section
      ref={sectionRef}
      className={reduced ? 'relative' : 'relative h-[480svh]'}
      aria-label="OpenCode and its four domains"
    >
      <div className={`${reduced ? 'relative' : 'sticky top-0'} h-[100svh] min-h-[600px] overflow-hidden`}>
        {/* The board, in 3D once it has loaded */}
        <div className="absolute inset-0" aria-hidden="true">
          <div
            className={`absolute inset-0 flex items-start lg:items-center justify-center lg:justify-end pt-24 lg:pt-0 lg:pr-[9%] transition-opacity duration-700 ${
              sceneReady ? 'opacity-0' : 'opacity-100'
            }`}
          >
            <Chip open={false} powered={false} className="w-[min(64vw,300px)] lg:w-[min(32vw,420px)] h-auto" />
          </div>
          {webgl && (
            <Suspense fallback={null}>
              <div className={`absolute inset-0 transition-opacity duration-1000 ${sceneReady ? 'opacity-100' : 'opacity-0'}`}>
                <HeroScene
                  progress={scrollYProgress}
                  reduced={reduced}
                  active={inView}
                  ready={show}
                  wide={wide}
                  palette={palette}
                  onPick={pick}
                  onReady={onSceneReady}
                  labels={labels}
                />
              </div>
            </Suspense>
          )}
          {/* Core labels, moved over their cores by the scene */}
          {DOMAINS.map((d, i) => (
            <span
              key={d.id}
              ref={el => void (labels.current[i] = el)}
              className="absolute left-0 top-0 flex items-center gap-2 whitespace-nowrap px-2.5 py-1 bg-bg/90 border border-borderc text-[13px] text-fg pointer-events-none transition-opacity duration-300"
              style={{ opacity: 0 }}
            >
              <span className="w-2 h-2" style={{ background: d.color }} />
              {d.name}
            </span>
          ))}
        </div>

        {/* Keep the copy legible over the board */}
        <div className="absolute inset-y-0 left-0 w-[60%] bg-gradient-to-r from-bg via-bg/85 to-transparent hidden lg:block pointer-events-none" />
        <div className="absolute inset-x-0 bottom-0 h-[64%] bg-gradient-to-t from-bg via-bg/90 to-transparent lg:hidden pointer-events-none" />

        <div className="relative h-full max-w-7xl mx-auto px-5 md:px-8 pt-20 pb-[5.5rem] lg:pb-16 flex items-end lg:items-center pointer-events-none">
          <div className="w-full lg:w-[min(36rem,47%)] pointer-events-auto">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={String(stage)}
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12, transition: { duration: 0.18 } }}
                transition={{ duration: 0.4, ease: [0.2, 0.8, 0.2, 1] }}
              >
                {stage === 'intro' && (
                  <Intro show={show} animate={!reduced && !played.current} onJoinClick={onJoinClick} onOpen={() => pick(-1)} reduced={reduced} />
                )}
                {stage === 'overview' && (
                  <>
                    <h2 className="wide font-extrabold text-[clamp(2.2rem,4.4vw,3.8rem)] leading-[0.98] tracking-tight">
                      Four cores.
                      <br />
                      One die.
                    </h2>
                    <p className="mt-5 text-lg text-muted-fg leading-relaxed max-w-lg">
                      With the lid off, every domain sits on the same piece of silicon, wired to the same bus. Keep
                      scrolling to visit each core, or pick one below.
                    </p>
                  </>
                )}
                {typeof stage === 'number' && <DomainCopy i={stage} />}
                {stage === 'outro' && (
                  <>
                    <h2 className="wide font-extrabold text-[clamp(2.2rem,4.4vw,3.8rem)] leading-[0.98] tracking-tight">
                      Pick your core.
                    </h2>
                    <p className="mt-5 text-lg text-muted-fg leading-relaxed max-w-lg">
                      Apply once. In your first weeks you can sit in on all four domains before you choose one.
                    </p>
                    <div className="mt-8 flex flex-wrap items-center gap-3">
                      <button
                        data-magnetic
                        onClick={onJoinClick}
                        className="h-12 px-6 bg-primary text-bg font-semibold hover:brightness-110 transition-[filter] cursor-pointer"
                      >
                        Join OpenCode
                      </button>
                      <Link
                        to="/domains"
                        className="h-12 px-6 inline-flex items-center border border-fg/30 text-fg hover:border-fg transition-colors"
                      >
                        Compare the domains
                      </Link>
                    </div>
                  </>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        <CoreRail stage={stage} progress={scrollYProgress} onPick={pick} reduced={reduced} />
      </div>

      {/* The tour, as a plain list for screen readers */}
      <ul className="sr-only">
        {DOMAINS.map(d => (
          <li key={d.id}>
            <Link to={`/domains?d=${d.id}`}>
              {d.title}: {d.line} {d.summary}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

function Intro({
  show,
  animate,
  reduced,
  onJoinClick,
  onOpen,
}: {
  show: boolean
  animate: boolean
  reduced: boolean
  onJoinClick?: () => void
  onOpen: () => void
}) {
  return (
    <>
      <h1 className="font-black leading-[0.92] tracking-[-0.025em] text-[clamp(2.7rem,5.6vw,5rem)]">
        {['Demystify', 'the machine.'].map((line, i) => (
          <motion.span
            key={line}
            className="block"
            style={{ fontVariationSettings: "'wdth' 125" }}
            initial={animate ? { fontVariationSettings: "'wdth' 62", opacity: 0 } : false}
            animate={show ? { fontVariationSettings: "'wdth' 125", opacity: 1 } : {}}
            transition={{ duration: 1.1, delay: 0.5 + i * 0.12, ease: [0.2, 0.8, 0.2, 1] }}
          >
            {line}
          </motion.span>
        ))}
      </h1>
      <motion.div
        initial={animate ? { opacity: 0, y: 12 } : false}
        animate={show ? { opacity: 1, y: 0 } : {}}
        transition={{ duration: 0.6, delay: animate ? 1.1 : 0 }}
      >
        <p className="mt-6 text-lg md:text-xl text-muted-fg leading-relaxed max-w-[31rem]">
          OpenCode is the open-source tech club of NIT Rourkela. Four domains share one board: AI/ML, cybersecurity,
          web development and open source.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <button
            data-magnetic
            onClick={onJoinClick}
            className="h-12 px-6 bg-primary text-bg font-semibold hover:brightness-110 transition-[filter] cursor-pointer"
          >
            Join OpenCode
          </button>
          {reduced ? (
            <Link to="/domains" className="h-12 px-6 inline-flex items-center border border-fg/30 text-fg hover:border-fg transition-colors">
              Explore the domains
            </Link>
          ) : (
            <button
              onClick={onOpen}
              className="h-12 px-6 border border-fg/30 text-fg hover:border-fg transition-colors cursor-pointer"
            >
              Open the chip
            </button>
          )}
        </div>
        {!reduced && (
          <p className="hidden lg:flex mt-12 items-center gap-3 text-sm text-muted-fg">
            <span className="scroll-cue" aria-hidden="true" />
            Scroll to lift the lid
          </p>
        )}
      </motion.div>
    </>
  )
}

function DomainCopy({ i }: { i: number }) {
  const d = DOMAINS[i]
  return (
    <>
      <p className="flex items-center gap-2.5 text-sm text-muted-fg">
        <span className="w-2.5 h-2.5" style={{ background: d.color }} aria-hidden="true" />
        {d.core}, core {i + 1} of 4
      </p>
      <h2 className="wide font-black text-[clamp(2.1rem,4.2vw,3.6rem)] leading-[0.98] tracking-tight mt-3">{d.name}</h2>
      <p className="mt-4 text-xl md:text-2xl font-semibold text-fg leading-snug">{d.line}</p>
      <p className="mt-3 text-muted-fg leading-relaxed max-w-lg">{d.summary}</p>
      <ul className="mt-5 space-y-1.5 hidden sm:block">
        {d.focus.map(f => (
          <li key={f} className="flex items-center gap-3 text-fg/90">
            <span className="w-1.5 h-1.5 shrink-0" style={{ background: d.color }} aria-hidden="true" />
            {f}
          </li>
        ))}
      </ul>
      <Link
        to={`/domains?d=${d.id}`}
        className="inline-flex mt-6 text-fg underline decoration-2 underline-offset-[6px] hover:opacity-80 transition-opacity"
        style={{ textDecorationColor: d.color }}
      >
        See the {inlineName(d)} roadmap
      </Link>
    </>
  )
}

/** One button per core along the foot of the hero; the bar above each fills as the tour passes through it */
function CoreRail({
  stage,
  progress,
  onPick,
  reduced,
}: {
  stage: Stage
  progress: MotionValue<number>
  onPick: (i: number) => void
  reduced: boolean
}) {
  return (
    <nav aria-label="The four domains" className="absolute inset-x-0 bottom-0 border-t border-borderc bg-bg/85 backdrop-blur-sm">
      <div className="max-w-7xl mx-auto px-1 md:px-8 grid grid-cols-[1fr_1.15fr_0.85fr_1.3fr] md:grid-cols-4">
        {DOMAINS.map((d, i) => {
          const on = stage === i
          return (
            <button
              key={d.id}
              onClick={() => onPick(i)}
              aria-current={on ? 'step' : undefined}
              className="group relative h-14 md:h-16 px-1.5 md:px-4 flex items-center gap-1.5 md:gap-2.5 border-l border-borderc first:border-l-0 text-left cursor-pointer min-w-0"
            >
              {!reduced && <RailBar progress={progress} i={i} color={d.color} />}
              <span className="w-2.5 h-2.5 shrink-0" style={{ background: d.color }} aria-hidden="true" />
              <span className={`truncate text-[12.5px] md:text-[15px] transition-colors ${on ? 'text-fg font-semibold' : 'text-muted-fg group-hover:text-fg'}`}>
                <span className="md:hidden">{d.tag}</span>
                <span className="hidden md:inline">{d.name}</span>
              </span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}

function RailBar({ progress, i, color }: { progress: MotionValue<number>; i: number; color: string }) {
  const scaleX = useTransform(progress, [P_TOUR0 + SEG * i, P_TOUR0 + SEG * (i + 1)], [0, 1], { clamp: true })
  return <motion.span aria-hidden="true" className="absolute left-0 right-0 -top-px h-[2px] origin-left" style={{ scaleX, background: color }} />
}
