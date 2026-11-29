import { useEffect, useState } from 'react'
import EventRegisterModal, { type EventItem } from '../components/EventRegisterModal'
import PageHeader from '../components/board/PageHeader'
import SevenSeg from '../components/board/SevenSeg'
import { parseEventWindow } from '../lib/eventTime'

const EVENTS: EventItem[] = [
  {
    id: 'e2',
    type: 'Workshop',
    title: 'Binary Reverse Engineering 101 with Ghidra',
    date: 'Oct 22, 2026',
    time: '5:30 PM – 8:30 PM',
    location: 'CS Department Auditorium, NIT Rourkela',
    desc: 'Hands-on intro to binary disassembly, analyzing crackmes, understanding x86-64 stack frames, and reversing obfuscated ELF binaries.',
    prize: 'Certificate of Mastery + Skill Badges',
    badge: 'Free Entry',
  },
  {
    id: 'e3',
    type: 'Hackathon',
    title: 'OpenHack NITR 2026',
    date: 'Nov 1–3, 2026',
    time: '72 hours',
    location: 'TIIR Building Innovation Hub, NIT Rourkela',
    desc: 'Build open-source developer tooling, decentralized systems over IPFS, or security analyzers. Judged by industry open-source maintainers.',
    prize: '₹2,50,000 in Grants + Cloud Credits',
    badge: 'Applications Open',
  },
  {
    id: 'e4',
    type: 'Talk',
    title: 'Zero-Day Research in 2026: The State of Linux Kernel Security',
    date: 'Nov 10, 2026',
    time: '7:00 PM – 8:30 PM',
    location: 'Online Livestream + Seminar Hall 2',
    desc: 'Guest lecture from an NIT Rourkela alum working at Google Project Zero. Deep dive into automated fuzzing with syzkaller and kernel mitigations.',
    prize: null,
    badge: 'Open to All',
  },
]

// The LED colour of each kind of event
const KIND: Record<string, string> = {
  Workshop: 'var(--primary)',
  Hackathon: 'var(--accent)',
  Talk: 'var(--fg)',
}

const pad2 = (n: number) => String(n).padStart(2, '0')

function status(item: EventItem, now: number) {
  const w = parseEventWindow(item.date, item.time)
  if (!w) return { state: 'unknown' as const, text: '' }
  if (now > w.end.getTime()) return { state: 'past' as const, text: 'Concluded' }
  if (now >= w.start.getTime()) return { state: 'live' as const, text: 'Live now' }
  const mins = Math.floor((w.start.getTime() - now) / 60000)
  const d = Math.floor(mins / 1440)
  const h = Math.floor((mins % 1440) / 60)
  const m = mins % 60
  return { state: 'soon' as const, text: d > 0 ? `Starts in ${d} d ${pad2(h)} h` : `Starts in ${h} h ${pad2(m)} min` }
}

export default function EventsPage() {
  const [selected, setSelected] = useState<EventItem | null>(null)
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30_000)
    return () => clearInterval(id)
  }, [])

  const rows = EVENTS.map(e => ({ e, s: status(e, now), w: parseEventWindow(e.date, e.time) }))
  const upcoming = rows.filter(r => r.s.state === 'soon' || r.s.state === 'live').length

  return (
    <div className="max-w-7xl mx-auto px-5 md:px-8 pb-28">
      <PageHeader
        title="Upcoming operations."
        intro="Hackathons, kernel workshops and tech talks organised by the OpenCode collective at NIT Rourkela."
        aside={
          <p className="text-muted-fg text-sm max-w-xs">
            {upcoming > 0
              ? `${upcoming} ${upcoming === 1 ? 'event is' : 'events are'} open for registration.`
              : 'No events are open right now. Join the club to hear about the next one first.'}
          </p>
        }
      />

      <ol className="mt-4">
        {rows.map(({ e, s, w }) => {
          const open = s.state === 'soon' || s.state === 'live'
          const dateText = w ? `${pad2(w.start.getDate())}.${pad2(w.start.getMonth() + 1)}` : '--.--'
          return (
            <li key={e.id} className="group grid lg:grid-cols-[17rem_1fr_auto] gap-6 lg:gap-10 py-10 border-b border-borderc">
              {/* Date on a seven-segment display */}
              <div>
                <div className="border border-borderc p-4 text-fg" style={{ background: 'var(--epoxy)' }}>
                  <SevenSeg
                    text={dateText}
                    color={open ? KIND[e.type] ?? 'var(--primary)' : 'var(--muted-fg)'}
                    className="w-full h-auto max-w-[15rem]"
                    label={`Date: ${e.date}`}
                  />
                </div>
                <p className="flex items-center gap-2 mt-3 text-sm">
                  <span
                    className={`w-2 h-2 ${s.state === 'live' ? 'cursor-blink' : ''}`}
                    style={{ background: open ? 'var(--primary)' : 'var(--muted-fg)' }}
                    aria-hidden="true"
                  />
                  <span className={open ? 'text-fg' : 'text-muted-fg'}>{s.text}</span>
                </p>
              </div>

              <div className="max-w-2xl">
                <p className="flex items-center gap-2 text-sm text-muted-fg">
                  <span className="w-2 h-2" style={{ background: KIND[e.type] ?? 'var(--fg)' }} aria-hidden="true" />
                  {e.type}
                  {open && e.badge && <span className="text-fg/80">, {e.badge.toLowerCase()}</span>}
                </p>
                <h2 className="wide font-bold text-2xl md:text-3xl leading-tight mt-2">{e.title}</h2>
                <p className="text-fg/85 mt-3 leading-relaxed">{e.desc}</p>
                <dl className="mt-5 grid sm:grid-cols-[6rem_1fr] gap-x-4 gap-y-1.5 text-sm">
                  <dt className="text-muted-fg">When</dt>
                  <dd>
                    {e.date}, {e.time}
                  </dd>
                  <dt className="text-muted-fg">Where</dt>
                  <dd>{e.location}</dd>
                  {e.prize && (
                    <>
                      <dt className="text-muted-fg">Prizes</dt>
                      <dd>{e.prize}</dd>
                    </>
                  )}
                </dl>
              </div>

              <div className="lg:pt-8">
                {open ? (
                  <button
                    onClick={() => setSelected(e)}
                    className="h-12 px-6 bg-primary text-bg font-semibold hover:brightness-110 transition-[filter] cursor-pointer"
                  >
                    Register
                  </button>
                ) : (
                  <span className="inline-flex h-12 px-6 items-center border border-borderc text-muted-fg">Registration closed</span>
                )}
              </div>
            </li>
          )
        })}
      </ol>

      <EventRegisterModal isOpen={selected !== null} event={selected} onClose={() => setSelected(null)} />
    </div>
  )
}
