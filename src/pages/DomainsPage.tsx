import { Suspense, lazy, useCallback, useRef, useState } from 'react'
import { AnimatePresence, motion, useInView, useReducedMotion } from 'framer-motion'
import { useSearchParams } from 'react-router-dom'
import PageHeader from '../components/board/PageHeader'
import { DOMAINS, domainById, type Domain, type DomainId, type Phase } from '../data/domains'
import { hasWebGL } from '../components/three/palette'

const DomainViewer = lazy(() => import('../components/three/DomainViewer'))

interface DomainsPageProps {
  onJoinClick?: () => void
}

export default function DomainsPage({ onJoinClick }: DomainsPageProps) {
  const [params, setParams] = useSearchParams()
  const d = domainById(params.get('d')) ?? DOMAINS[0]
  const select = (id: DomainId) => setParams({ d: id }, { replace: true, preventScrollReset: true })

  return (
    <div className="max-w-7xl mx-auto px-5 md:px-8 pb-28">
      <PageHeader
        title="Four domains. One board."
        intro="Every member works in at least one of the club's four domains. Each one starts newcomers on a 12-week roadmap, then moves on to real projects, competitions and upstream work."
      />

      <DomainPicker current={d.id} onChange={select} />

      <section className="grid lg:grid-cols-12 gap-8 lg:gap-12 pt-10 md:pt-12 pb-14 md:pb-16 items-center">
        <div className="lg:col-span-7 min-w-0">
          <Viewer domain={d} />
        </div>
        <div className="lg:col-span-5 min-w-0">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={d.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8, transition: { duration: 0.15 } }}
              transition={{ duration: 0.3 }}
            >
              <p className="flex items-center gap-2.5 text-sm text-muted-fg">
                <span className="w-2.5 h-2.5" style={{ background: d.color }} aria-hidden="true" />
                {d.core}
              </p>
              <h2 className="wide font-black text-[clamp(2.1rem,4vw,3.4rem)] leading-[0.98] tracking-tight mt-3">{d.title}</h2>
              <p className="mt-4 text-xl md:text-2xl font-semibold leading-snug">{d.line}</p>
              <p className="mt-3 text-muted-fg leading-relaxed">{d.summary}</p>
              <h3 className="mt-8 text-sm text-muted-fg">Tools you will use</h3>
              <ul className="mt-3 flex flex-wrap gap-2">
                {d.stack.map(s => (
                  <li key={s} className="h-9 px-3 inline-flex items-center border border-borderc bg-card text-[14px] text-fg/90">
                    {s}
                  </li>
                ))}
              </ul>
            </motion.div>
          </AnimatePresence>
        </div>
      </section>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={d.id}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6, transition: { duration: 0.15 } }}
          transition={{ duration: 0.3 }}
        >
          <section className="py-14 md:py-16 border-t border-borderc">
            <h2 className="wide font-extrabold text-3xl md:text-4xl tracking-tight">What you will work on</h2>
            <ul className="mt-8 grid md:grid-cols-3 gap-px bg-borderc border border-borderc">
              {d.modules.map(m => (
                <li key={m.area} className="bg-bg p-6 md:p-7 flex flex-col">
                  <p className="flex items-center gap-2 text-sm text-muted-fg">
                    <span className="w-1.5 h-1.5" style={{ background: d.color }} aria-hidden="true" />
                    {m.area}
                  </p>
                  <h3 className="wide font-bold text-2xl mt-2 leading-tight">{m.t}</h3>
                  <p className="text-fg/85 mt-3 leading-relaxed flex-1">{m.d}</p>
                  <dl className="mt-6 pt-4 border-t border-borderc space-y-2 text-sm">
                    {m.meta.map(([k, v]) => (
                      <div key={k} className="grid grid-cols-[6rem_1fr] gap-3">
                        <dt className="text-muted-fg">{k}</dt>
                        <dd className="text-fg/90">{v}</dd>
                      </div>
                    ))}
                  </dl>
                </li>
              ))}
            </ul>
          </section>

          <section className="py-14 md:py-16 border-t border-borderc">
            <h2 className="wide font-extrabold text-3xl md:text-4xl tracking-tight">The 12-week roadmap</h2>
            <p className="text-muted-fg mt-3 max-w-2xl leading-relaxed">
              Drawn as a timing diagram: each phase goes high for the weeks it runs.
            </p>
            <TimingDiagram phases={d.roadmap} color={d.color} />
          </section>
        </motion.div>
      </AnimatePresence>

      <section className="mt-6 border border-fg/30 p-8 md:p-10 grid md:grid-cols-[1fr_auto] gap-6 items-center copper-pour">
        <div>
          <h2 className="wide font-extrabold text-2xl md:text-3xl">Ready to pick a domain?</h2>
          <p className="text-muted-fg mt-2">Apply once. You can sit in on all four in your first weeks before you choose.</p>
        </div>
        <button
          data-magnetic
          onClick={onJoinClick}
          className="h-12 px-6 bg-primary text-bg font-semibold hover:brightness-110 transition-[filter] cursor-pointer justify-self-start"
        >
          Join OpenCode
        </button>
      </section>
    </div>
  )
}

/** Four positions, one per core; the lit bar slides to the selected domain */
function DomainPicker({ current, onChange }: { current: DomainId; onChange: (id: DomainId) => void }) {
  return (
    <div role="radiogroup" aria-label="Domain" className="mt-10 grid grid-cols-2 lg:grid-cols-4 gap-px bg-borderc border border-borderc">
      {DOMAINS.map(d => {
        const on = d.id === current
        return (
          <button
            key={d.id}
            role="radio"
            aria-checked={on}
            onClick={() => onChange(d.id)}
            className={`relative text-left p-4 md:p-5 cursor-pointer transition-colors ${on ? 'bg-card' : 'bg-bg hover:bg-card/60'}`}
          >
            {on && (
              <motion.span
                layoutId="domain-bar"
                className="absolute left-0 right-0 top-0 h-[3px]"
                style={{ background: d.color }}
                transition={{ type: 'spring', stiffness: 420, damping: 36 }}
              />
            )}
            <span className="flex items-center gap-2.5">
              <span className="w-2.5 h-2.5 shrink-0" style={{ background: d.color }} aria-hidden="true" />
              <span className={`font-semibold text-[16px] md:text-[17px] ${on ? 'text-fg' : 'text-fg/80'}`}>{d.name}</span>
            </span>
            <span className="block text-sm text-muted-fg mt-1 pl-5">{d.core}</span>
          </button>
        )
      })}
    </div>
  )
}

/** The selected core in 3D; drag or use the arrow keys to turn it */
function Viewer({ domain }: { domain: Domain }) {
  const reduced = !!useReducedMotion()
  const [webgl] = useState(hasWebGL)
  const [ready, setReady] = useState(false)
  const onReady = useCallback(() => setReady(true), [])
  const turn = useRef(0)
  const drag = useRef<{ x: number; t: number } | null>(null)

  return (
    <div
      role="img"
      aria-label={`A 3D model of the ${domain.core.toLowerCase()}, the ${domain.title} core. Drag or use the arrow keys to turn it.`}
      tabIndex={0}
      onKeyDown={e => {
        if (e.key === 'ArrowLeft') turn.current -= 0.35
        if (e.key === 'ArrowRight') turn.current += 0.35
      }}
      onPointerDown={e => {
        drag.current = { x: e.clientX, t: turn.current }
        e.currentTarget.setPointerCapture(e.pointerId)
      }}
      onPointerMove={e => {
        if (drag.current) turn.current = drag.current.t + (e.clientX - drag.current.x) * 0.012
      }}
      onPointerUp={() => (drag.current = null)}
      onPointerCancel={() => (drag.current = null)}
      className="relative aspect-square sm:aspect-[4/3] border border-borderc bg-card via-field overflow-hidden touch-pan-y cursor-grab active:cursor-grabbing select-none"
    >
      <div
        className="absolute inset-0 pointer-events-none"
        style={{ background: `radial-gradient(60% 55% at 50% 55%, color-mix(in srgb, ${domain.color} 16%, transparent), transparent 70%)` }}
        aria-hidden="true"
      />
      {!ready && (
        <div className="absolute inset-0 flex items-center justify-center" aria-hidden="true">
          <span className="w-24 h-24 border-2" style={{ borderColor: domain.color }} />
        </div>
      )}
      {webgl && (
        <Suspense fallback={null}>
          <div className={`absolute inset-0 transition-opacity duration-700 ${ready ? 'opacity-100' : 'opacity-0'}`}>
            <DomainViewer id={domain.id} reduced={reduced} turn={turn} onReady={onReady} />
          </div>
        </Suspense>
      )}
      <p className="absolute left-4 bottom-3 text-[13px] text-muted-fg pointer-events-none">Drag to turn it</p>
    </div>
  )
}

const WEEKS = 12

/** Square-wave path in a 0..WEEKS × 0..10 box: high (y=1) from the start of `from` to the end of `to` */
function wave(from: number, to: number) {
  return `M0 9 H${from - 1} V1 H${to} V9 H${WEEKS}`
}
const CLOCK = Array.from({ length: WEEKS }, (_, w) => `H${w + 0.5} V1 H${w + 1} V9`).join(' ')

function TimingDiagram({ phases, color }: { phases: Phase[]; color: string }) {
  const reduced = useReducedMotion()
  const ref = useRef<HTMLDivElement>(null)
  const seen = useInView(ref, { once: true, amount: 0.25 })
  // Each waveform is uncovered left to right, like a trace on a logic analyser
  const draw = (i: number) =>
    reduced
      ? {}
      : {
          initial: { clipPath: 'inset(0 100% 0 0)' },
          animate: { clipPath: seen ? 'inset(0 0% 0 0)' : 'inset(0 100% 0 0)' },
          transition: { duration: 1.1, delay: 0.15 + i * 0.18, ease: 'linear' as const },
        }

  return (
    <div ref={ref} className="mt-10">
      {/* Wide screens: the diagram */}
      <div className="hidden md:block">
        <div className="grid grid-cols-[17rem_1fr] gap-6 items-end text-xs text-muted-fg pb-2 border-b border-borderc">
          <span>Phase</span>
          <div className="grid grid-cols-12">
            {Array.from({ length: WEEKS }, (_, w) => (
              <span key={w} className="font-mono text-[11px] text-center">
                W{w + 1}
              </span>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-[17rem_1fr] gap-6 items-center py-3 border-b border-borderc">
          <span className="font-mono text-[12px] text-muted-fg">CLK</span>
          <motion.svg viewBox={`0 0 ${WEEKS} 10`} preserveAspectRatio="none" className="w-full h-7 overflow-visible" aria-hidden="true" {...draw(0)}>
            <path d={`M0 9 ${CLOCK}`} fill="none" stroke="var(--muted-fg)" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
          </motion.svg>
        </div>

        {phases.map((p, i) => (
          <div key={p.t} className="group grid grid-cols-[17rem_1fr] gap-6 items-center py-4 border-b border-borderc hover:bg-card transition-colors">
            <div>
              <p className="text-xs text-muted-fg">
                Weeks {p.from}–{p.to}
              </p>
              <p className="font-semibold mt-0.5">{p.t}</p>
              <p className="text-sm text-muted-fg mt-1 leading-snug">{p.d}</p>
            </div>
            <div className="relative h-14">
              <div
                className="absolute inset-y-0 border-x opacity-0 group-hover:opacity-100 transition-opacity"
                style={{
                  left: `${((p.from - 1) / WEEKS) * 100}%`,
                  width: `${((p.to - p.from + 1) / WEEKS) * 100}%`,
                  background: `color-mix(in srgb, ${color} 12%, transparent)`,
                  borderColor: `color-mix(in srgb, ${color} 40%, transparent)`,
                }}
                aria-hidden="true"
              />
              <motion.svg viewBox={`0 0 ${WEEKS} 10`} preserveAspectRatio="none" className="absolute inset-0 w-full h-full overflow-visible" aria-hidden="true" {...draw(i + 1)}>
                <path d={wave(p.from, p.to)} fill="none" stroke={color} strokeWidth={2.5} vectorEffect="non-scaling-stroke" />
              </motion.svg>
            </div>
          </div>
        ))}
      </div>

      {/* Narrow screens: the same phases as a list */}
      <ol className="md:hidden border-t border-borderc">
        {phases.map(p => (
          <li key={p.t} className="py-5 border-b border-borderc">
            <p className="text-xs text-muted-fg">
              Weeks {p.from}–{p.to}
            </p>
            <div className="h-2 mt-2 bg-trace relative" aria-hidden="true">
              <span
                className="absolute inset-y-0"
                style={{ left: `${((p.from - 1) / WEEKS) * 100}%`, width: `${((p.to - p.from + 1) / WEEKS) * 100}%`, background: color }}
              />
            </div>
            <p className="font-semibold mt-3">{p.t}</p>
            <p className="text-sm text-muted-fg mt-1">{p.d}</p>
          </li>
        ))}
      </ol>
    </div>
  )
}
