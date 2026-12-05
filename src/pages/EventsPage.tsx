import { useEffect, useRef, useState, type ReactNode } from 'react'
import { motion, useMotionValueEvent, useReducedMotion, useScroll, useSpring, useTransform } from 'framer-motion'
import PageHeader from '../components/board/PageHeader'
import SevenSeg from '../components/board/SevenSeg'
import MidnightClock from '../components/events/MidnightClock'
import FlipCalendar from '../components/events/FlipCalendar'
import ClueLens from '../components/events/ClueLens'
import { EVENTS, stateOf, type ClubEvent, type EventId } from '../data/events'

interface EventsPageProps {
  onJoinClick?: () => void
}

/** Each event's poster, redrawn as something to play with */
const ART: Record<EventId, (e: ClubEvent) => ReactNode> = {
  'hackinnovision-2026': e => (
    <>
      <MidnightClock color={e.color} />
      <p className="mt-3 text-[13px] text-muted-fg">Scroll to run the twelve hours.</p>
    </>
  ),
  'hacknitr-7': () => <FlipCalendar />,
  'openchase-2024': e => <ClueLens color={e.color} />,
}

/** "A", "A and B", "A, B and C", starting with a capital */
const listOf = (xs: string[]) => {
  const s = xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`
  return s.charAt(0).toUpperCase() + s.slice(1)
}
const IST = 'Asia/Kolkata'
const dayMonth = (iso: string) => {
  const d = new Date(iso)
  const get = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-GB', { timeZone: IST, ...o }).format(d)
  return { dm: `${get({ day: '2-digit' })}.${get({ month: '2-digit' })}`, year: get({ year: 'numeric' }) }
}

function countdown(iso: string, now: number) {
  const mins = Math.max(0, Math.floor((Date.parse(iso) - now) / 60000))
  const d = Math.floor(mins / 1440)
  const h = Math.floor((mins % 1440) / 60)
  return d > 0 ? `Starts in ${d} ${d === 1 ? 'day' : 'days'}` : `Starts in ${h} h ${String(mins % 60).padStart(2, '0')} min`
}

export default function EventsPage({ onJoinClick }: EventsPageProps) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 60_000)
    return () => window.clearInterval(id)
  }, [])

  const reduced = useReducedMotion()
  const list = useRef<HTMLDivElement>(null)
  // The trace fills down the page; its tip sits on the same line where each event lights up
  const { scrollYProgress } = useScroll({ target: list, offset: ['start 0.72', 'end 0.72'] })
  const fill = useSpring(scrollYProgress, { stiffness: 160, damping: 30, mass: 0.4 })
  const tip = useTransform(fill, v => `${v * 100}%`)

  const states = EVENTS.map(e => stateOf(e, now))
  const anyOpen = states.some(s => s !== 'past')
  const hackathons = EVENTS.filter(e => e.kind === 'Hackathon').length

  return (
    <div className="max-w-7xl mx-auto px-5 md:px-8 pb-28">
      <PageHeader
        title="Hackathons, hunts and all-nighters."
        intro="OpenCode runs events at NIT Rourkela with Google Developer Groups on Campus and the Student Activity Centre. These are the ones we have run, newest first."
        aside={
          <p className="text-muted-fg text-sm max-w-xs">
            {EVENTS.length} events since 2024: {hackathons} hackathons and a treasure hunt.
          </p>
        }
      />

      <div ref={list} className="relative">
        {/* The trace every event hangs off, and the signal running down it */}
        <div className="absolute left-[5px] top-0 bottom-0 w-px bg-borderc" aria-hidden="true" />
        <motion.div
          className="absolute left-[4px] top-0 bottom-0 w-[3px] origin-top bg-primary"
          style={{ scaleY: reduced ? 1 : fill }}
          aria-hidden="true"
        />
        {!reduced && (
          <motion.div
            className="absolute left-[-3px] w-[17px] h-[17px] -translate-y-1/2 pointer-events-none"
            style={{ top: tip, background: 'radial-gradient(circle, rgba(233,188,82,0.95) 0 22%, rgba(233,188,82,0.25) 45%, transparent 70%)' }}
            aria-hidden="true"
          />
        )}

        <ol>
          {!anyOpen && <NextEvent onJoinClick={onJoinClick} />}
          {EVENTS.map((e, i) => (
            <EventRow key={e.id} e={e} state={states[i]} now={now} reduced={!!reduced}>
              {ART[e.id](e)}
            </EventRow>
          ))}
        </ol>
      </div>
    </div>
  )
}

/** The top of the trace: where the next event will go */
function NextEvent({ onJoinClick }: { onJoinClick?: () => void }) {
  return (
    <li className="relative pl-10 lg:pl-12 py-12 border-b border-borderc grid lg:grid-cols-[13rem_minmax(0,1fr)] gap-6 lg:gap-12 items-center">
      <span className="absolute left-0 top-[3.6rem] w-[11px] h-[11px] border border-dashed border-muted-fg bg-bg" aria-hidden="true" />
      <div className="border border-dashed border-borderc p-4">
        <SevenSeg text="--.--" color="var(--muted-fg)" className="w-full h-auto max-w-[12rem] opacity-70" label="Date to be announced" />
      </div>
      <div className="flex flex-col sm:flex-row sm:items-center gap-5 sm:gap-10">
        <div className="max-w-xl">
          <h2 className="wide font-bold text-2xl leading-tight">The next event goes here.</h2>
          <p className="text-muted-fg mt-2">Nothing is open for registration right now. Members hear about the next one first.</p>
        </div>
        <button
          type="button"
          onClick={onJoinClick}
          className="shrink-0 h-11 px-5 bg-primary text-bg font-semibold hover:brightness-110 transition-[filter] cursor-pointer self-start sm:self-auto"
        >
          Join OpenCode
        </button>
      </div>
    </li>
  )
}

function EventRow({ e, state, now, reduced, children }: { e: ClubEvent; state: ReturnType<typeof stateOf>; now: number; reduced: boolean; children: ReactNode }) {
  const node = useRef<HTMLSpanElement>(null)
  // Lit once the signal running down the trace has reached this event
  const { scrollYProgress } = useScroll({ target: node, offset: ['start 0.73', 'start 0.71'] })
  const [lit, setLit] = useState(reduced)
  useMotionValueEvent(scrollYProgress, 'change', v => setLit(reduced || v > 0.5))
  useEffect(() => {
    if (reduced || scrollYProgress.get() > 0.5) setLit(true)
  }, [reduced, scrollYProgress])

  const { dm, year } = dayMonth(e.start)
  const status = state === 'past' ? 'Concluded' : state === 'live' ? 'On now' : countdown(e.start, now)

  return (
    <li className="relative pl-10 lg:pl-12 py-14 md:py-16 border-b border-borderc grid md:grid-cols-[11rem_minmax(0,1fr)] lg:grid-cols-[13rem_minmax(0,1fr)_minmax(0,25rem)] gap-x-8 lg:gap-x-12 gap-y-8">
      {/* Pad on the trace */}
      <span
        ref={node}
        className="absolute left-0 top-[4.3rem] md:top-[4.8rem] w-[11px] h-[11px] border transition-[background-color,box-shadow,border-color] duration-500"
        style={{
          borderColor: lit ? e.color : 'var(--muted-fg)',
          background: lit ? e.color : 'var(--bg)',
          boxShadow: lit ? `0 0 0 4px ${e.color}26, 0 0 16px ${e.color}` : 'none',
        }}
        aria-hidden="true"
      />

      <div>
        <div className="border border-borderc p-4 transition-colors duration-500" style={{ background: 'var(--epoxy)' }}>
          <SevenSeg
            text={dm}
            color={lit ? e.color : 'var(--trace)'}
            className="w-full h-auto max-w-[12rem] [&_polygon]:transition-[fill] [&_polygon]:duration-500"
            label={e.when}
          />
        </div>
        <p className="flex items-center justify-between mt-3 text-sm">
          <span className="tabular text-fg">{year}</span>
          <span className="flex items-center gap-2 text-muted-fg">
            <span
              className={`w-2 h-2 ${state === 'live' ? 'cursor-blink' : ''}`}
              style={{ background: state === 'past' ? 'var(--muted-fg)' : 'var(--primary)' }}
              aria-hidden="true"
            />
            {status}
          </span>
        </p>
      </div>

      <div className="max-w-2xl">
        <p className="flex items-center gap-2 text-sm text-muted-fg">
          <span className="w-2 h-2 shrink-0" style={{ background: e.color }} aria-hidden="true" />
          <span>{e.partOf ? `${e.kind}, ${e.partOf}` : e.kind}</span>
        </p>
        <h2 className="wide font-black text-[clamp(2rem,4.2vw,3.1rem)] leading-[0.98] tracking-[-0.02em] mt-3">{e.title}</h2>
        {e.tagline && (
          <p className="mt-3 text-lg" style={{ color: e.color }}>
            {e.tagline}
          </p>
        )}
        <p className="text-fg/85 mt-4 leading-relaxed max-w-xl">{e.summary}</p>
        <dl className="mt-6 grid grid-cols-[5.5rem_1fr] gap-x-4 gap-y-2 text-sm">
          <dt className="text-muted-fg">When</dt>
          <dd>{e.when}</dd>
          {e.where && (
            <>
              <dt className="text-muted-fg">Where</dt>
              <dd>{e.where}</dd>
            </>
          )}
          <dt className="text-muted-fg">Format</dt>
          <dd>{e.format}</dd>
          {e.prizes && (
            <>
              <dt className="text-muted-fg">Prizes</dt>
              <dd>{e.prizes}</dd>
            </>
          )}
          <dt className="text-muted-fg">With</dt>
          <dd>{listOf(e.with)}</dd>
        </dl>
        {state !== 'past' && e.register && (
          <a
            href={e.register}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center h-11 px-5 mt-7 bg-primary text-bg font-semibold hover:brightness-110 transition-[filter]"
          >
            Register for {e.title}
          </a>
        )}
      </div>

      <div className="md:col-span-2 lg:col-span-1 w-full max-w-[25rem]">{children}</div>
    </li>
  )
}
