import { Component, useCallback, useEffect, useMemo, useRef, useState, type ComponentType, type ReactNode } from 'react'
import { motion } from 'framer-motion'
import { LogoPartPath } from './logo/LogoPieces'
import { hasWebGL } from './three/palette'
import type { LoaderSceneProps } from './loader/LoaderScene'
import { FOOTPRINT_MS, INK_PX, PAD, PART_COUNT, PLACEMENTS, SILK, fitStage, footprintOutline, padsOf, phaseAt, viewBoxOf, type Fit, type Phase } from './loader/stage'

interface Props {
  /** The page is starting to show through */
  onReveal: () => void
  /** The loader has gone */
  onComplete: () => void
}

/**
 * The OpenCode logo, broken into its eighteen parts and assembled on a board.
 *
 * The silkscreen footprints are drawn flat straight away, while three.js
 * downloads. Then the 3D board takes over at exactly the same scale: the
 * parts are placed, reflowed and powered, and the camera dives through the
 * gold O, which opens onto the page. Without WebGL the parts are placed flat;
 * with reduced motion the logo is simply shown.
 */

type Mode = 'boot' | '3d' | 'flat' | 'still'
type Label = Phase | 'loading' | 'ready'

const LABEL: Record<Label, string> = {
  footprints: 'Printing the footprints',
  loading: 'Loading the board',
  placing: 'Placing parts',
  reflow: 'Reflowing the solder',
  power: 'Power good',
  ready: 'Board ready',
}

const viewport = () => fitStage(document.documentElement.clientWidth || window.innerWidth, document.documentElement.clientHeight || window.innerHeight)

export default function LoadingScreen({ onReveal, onComplete }: Props) {
  const root = useRef<HTMLDivElement>(null)
  const [fit, setFit] = useState<Fit>(viewport)
  const [mode, setMode] = useState<Mode>(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return 'still'
    return hasWebGL() ? 'boot' : 'flat'
  })
  const [Scene, setScene] = useState<ComponentType<LoaderSceneProps> | null>(null)
  const [drawn, setDrawn] = useState(false)
  const [sceneReady, setSceneReady] = useState(false)
  const [status, setStatus] = useState<{ label: Label; placed: number }>(() => ({ label: mode === 'still' ? 'ready' : 'footprints', placed: 0 }))
  const bg = useMemo(() => getComputedStyle(document.documentElement).getPropertyValue('--bg').trim() || '#141316', [])

  // App passes fresh callbacks on every render; keep the latest without restarting anything
  const props = useRef({ onReveal, onComplete })
  props.current = { onReveal, onComplete }
  const ended = useRef({ revealed: false, done: false })
  const reveal = useCallback(() => {
    if (ended.current.revealed) return
    ended.current.revealed = true
    props.current.onReveal()
  }, [])
  const finish = useCallback(() => {
    if (ended.current.done) return
    reveal()
    ended.current.done = true
    props.current.onComplete()
  }, [reveal])

  useEffect(() => {
    const on = () => setFit(viewport())
    window.addEventListener('resize', on)
    return () => window.removeEventListener('resize', on)
  }, [])

  // Fetch the 3D scene at once; the footprints cover the download
  useEffect(() => {
    if (mode !== 'boot') return
    let alive = true
    import('./loader/LoaderScene').then(
      m => alive && setScene(() => m.default),
      () => alive && setMode('flat'),
    )
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (mode === 'still') return
    const id = window.setTimeout(() => setDrawn(true), FOOTPRINT_MS)
    return () => window.clearTimeout(id)
  }, [mode])

  // Hand over to 3D once both are ready; fall back to the flat assembly if the board is slow to arrive
  useEffect(() => {
    if (mode !== 'boot' || !drawn) return
    if (sceneReady) {
      setMode('3d')
      return
    }
    setStatus({ label: 'loading', placed: 0 })
    const id = window.setTimeout(() => setMode('flat'), 4500)
    return () => window.clearTimeout(id)
  }, [mode, drawn, sceneReady])

  useEffect(() => {
    if (mode === 'still') {
      const id = window.setTimeout(finish, 700)
      return () => window.clearTimeout(id)
    }
    if (mode !== 'flat' || !drawn) return
    setStatus({ label: 'placing', placed: 0 })
    const a = window.setTimeout(() => setStatus({ label: 'ready', placed: PART_COUNT }), 1250)
    const b = window.setTimeout(finish, 1800)
    return () => {
      window.clearTimeout(a)
      window.clearTimeout(b)
    }
  }, [mode, drawn, finish])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') finish()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [finish])

  // The sequence runs in about 3.4 s; if the board stops drawing (a lost GPU context), let the page through anyway
  useEffect(() => {
    if (mode !== '3d') return
    const guard = window.setTimeout(finish, 12000)
    return () => window.clearTimeout(guard)
  }, [mode, finish])

  const last = useRef('')
  const onTime = useCallback((t: number) => {
    const { phase, placed } = phaseAt(t)
    const key = `${phase}:${placed}`
    if (t < 0 || key === last.current) return
    last.current = key
    setStatus({ label: phase, placed })
  }, [])

  // The gold O opens onto the page: cut a hole in the loader the size of the ring
  const onIris = useCallback((x: number, y: number, r: number) => {
    const el = root.current
    if (!el) return
    const m = `radial-gradient(circle at ${x.toFixed(1)}px ${y.toFixed(1)}px, transparent ${r.toFixed(1)}px, #000 ${(r + 1).toFixed(1)}px)`
    el.style.setProperty('mask-image', m)
    el.style.setProperty('-webkit-mask-image', m)
  }, [])

  const onSceneReady = useCallback(() => setSceneReady(true), [])
  const onSceneError = useCallback(() => setMode(m => (m === 'boot' || m === '3d' ? 'flat' : m)), [])

  const live = status.label === 'power' || status.label === 'ready'
  const showScene = Scene && (mode === 'boot' || mode === '3d')

  return (
    <motion.div
      ref={root}
      className="fixed inset-0 z-[100] overflow-hidden select-none cursor-pointer"
      style={{ background: 'var(--bg)' }}
      exit={{ opacity: 0, transition: { duration: 0.35 } }}
      onClick={finish}
      role="status"
      aria-label="Loading OpenCode"
      aria-busy="true"
    >
      {showScene && (
        <div className="absolute inset-0 transition-opacity duration-300" style={{ opacity: mode === '3d' ? 1 : 0 }} aria-hidden="true">
          <SceneBoundary onError={onSceneError}>
            <Scene
              fit={fit}
              start={mode === '3d'}
              bg={bg}
              onReady={onSceneReady}
              onTime={onTime}
              onIris={onIris}
              onReveal={reveal}
              onDone={finish}
            />
          </SceneBoundary>
        </div>
      )}

      <svg
        viewBox={viewBoxOf(fit)}
        className="absolute inset-0 w-full h-full transition-opacity duration-300"
        style={{ opacity: mode === '3d' ? 0 : 1 }}
        aria-hidden="true"
      >
        <Footprints fit={fit} animate={mode !== 'still'} />
        {(mode === 'still' || (mode === 'flat' && drawn)) && <FlatParts animate={mode === 'flat'} />}
      </svg>

      <div
        className="absolute inset-0 pointer-events-none"
        style={{ background: 'radial-gradient(ellipse 78% 72% at 50% 50%, transparent 52%, var(--bg) 100%)' }}
      />

      <div className="absolute inset-x-0 bottom-0 px-5 md:px-8 pb-5 md:pb-7 flex items-end justify-between gap-4">
        <p className="flex items-center gap-2.5 text-[13px] text-muted-fg min-h-5">
          <span className={`w-2 h-2 shrink-0 ${live ? 'bg-primary' : 'bg-accent cursor-blink'}`} />
          <span aria-live="polite">{LABEL[status.label]}</span>
          {status.label === 'placing' && mode === '3d' && (
            <span className="tabular text-fg" aria-hidden="true">
              {status.placed}/{PART_COUNT}
            </span>
          )}
        </p>
        <button
          type="button"
          onClick={e => {
            e.stopPropagation()
            finish()
          }}
          className="flex items-center gap-2 h-9 px-3 border border-borderc text-[13px] text-muted-fg hover:text-fg hover:border-fg/40 transition-colors cursor-pointer"
        >
          Skip intro
          <kbd className="font-mono text-[10px] px-1.5 py-0.5 bg-muted text-muted-fg">Esc</kbd>
        </button>
      </div>
    </motion.div>
  )
}

/** Silkscreen outlines where each part will sit, and gold pads under the code lines */
function Footprints({ fit, animate }: { fit: Fit; animate: boolean }) {
  const ink = INK_PX / fit.pxPerUnit
  return (
    <g>
      {PLACEMENTS.map((pl, i) => (
        <g key={pl.part.id}>
          {padsOf(pl.part).map((p, j) => (
            <motion.rect
              key={j}
              x={p.x}
              y={p.y}
              width={p.w}
              height={p.h}
              fill={PAD}
              initial={animate ? { opacity: 0 } : false}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.2, delay: 0.28 + i * 0.014 }}
            />
          ))}
          <motion.path
            d={footprintOutline(pl.part)}
            fill="none"
            stroke={SILK}
            strokeWidth={ink}
            strokeLinejoin="round"
            initial={animate ? { pathLength: 0 } : false}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.36, delay: i * 0.014, ease: [0.4, 0, 0.2, 1] }}
          />
        </g>
      ))}
    </g>
  )
}

/** The flat version: each part drops onto its footprint in the same order as in 3D */
function FlatParts({ animate }: { animate: boolean }) {
  return (
    <g>
      {PLACEMENTS.map(pl => (
        <motion.g
          key={pl.part.id}
          initial={animate ? { opacity: 0, y: -40 } : false}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: pl.at * 0.62, ease: [0.3, 0, 0.2, 1] }}
        >
          <LogoPartPath part={pl.part} />
        </motion.g>
      ))}
    </g>
  )
}

/** A failed WebGL context drops back to the flat assembly instead of taking the page down */
class SceneBoundary extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch() {
    this.props.onError()
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}
