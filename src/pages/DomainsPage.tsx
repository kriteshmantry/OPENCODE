import { useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import PageHeader from '../components/board/PageHeader'

interface DomainsPageProps {
  onJoinClick?: () => void
}

type TrackId = 'sec' | 'oss'

type Phase = { from: number; to: number; t: string; d: string }

const TRACKS: Record<
  TrackId,
  {
    label: string
    led: string
    modules: { area: string; t: string; d: string; meta: [string, string][] }[]
    roadmap: Phase[]
  }
> = {
  sec: {
    label: 'Cybersecurity',
    led: 'bg-accent',
    modules: [
      {
        area: 'Binary pwn and RE',
        t: 'Low-level exploitation',
        d: 'Deep analysis of memory management, heap allocators, ROP chains, ARM and x86 disassembly, and kernel-level vulnerabilities.',
        meta: [['Tooling', 'Ghidra, IDA Pro, GDB with pwndbg, ROPgadget'], ['Targets', 'Linux ELF, glibc heap, Windows PE']],
      },
      {
        area: 'CTF and wargames',
        t: 'Competitive hacking',
        d: 'Competing in top-tier CTFs (PicoCTF, CSAW, DefCon Quals, NullCTF) across web, crypto, forensics and OSINT.',
        meta: [['Practice', 'HackTheBox, Root-Me, OverTheWire, CTFtime'], ['Formats', 'Jeopardy, attack-defence, king of the hill']],
      },
      {
        area: 'Applied cryptography',
        t: 'Privacy and zero-knowledge',
        d: 'Researching elliptic curves, lattice-based post-quantum algorithms, SNARKs and secure multiparty computation.',
        meta: [['Tooling', 'SageMath, Circom, Rust Crypto, Arkworks'], ['Focus', 'ZK rollups, lattice attacks, side-channel analysis']],
      },
    ],
    roadmap: [
      { from: 1, to: 3, t: 'Linux and web defence', d: 'Shell navigation, HTTP internals, SQLi, XSS, SSRF, Burp Suite.' },
      { from: 4, to: 6, t: 'Crypto and forensics', d: 'Classic and RSA attacks, Wireshark packet dumps, Volatility memory analysis.' },
      { from: 7, to: 9, t: 'Assembly and reversing', d: 'x86-64 calling conventions, Ghidra decompilation, cracking binaries.' },
      { from: 10, to: 12, t: 'Binary exploitation', d: 'Stack buffer overflows, shellcoding, ret2libc, DEP and ASLR bypass.' },
    ],
  },
  oss: {
    label: 'Systems and FOSS',
    led: 'bg-primary',
    modules: [
      {
        area: 'Systems and kernel',
        t: 'Rust and Linux subsystems',
        d: 'Building device drivers, async network runtimes and memory-safe OS modules, and shipping upstream patches to Linux and Rust.',
        meta: [['Languages', 'Rust, C, modern C++20, eBPF'], ['Targets', 'Linux kernel, Tokio async, WebAssembly']],
      },
      {
        area: 'Developer tooling',
        t: 'CLIs and security scanners',
        d: 'Creating open-source frameworks (VulnScan, BruteForge, NullTrace) used by security practitioners worldwide.',
        meta: [['Ecosystem', 'Go, Python, Clap, Rayon'], ['Licence', 'Free and open source, MIT or Apache-2.0']],
      },
      {
        area: 'Distributed infrastructure',
        t: 'P2P and cloud native',
        d: 'Architecting resilient microservices, decentralised storage over IPFS, container orchestration and WebAssembly runtimes.',
        meta: [['Stack', 'Docker, Kubernetes, libp2p, gRPC'], ['Focus', 'Fault tolerance, consensus, distributed caching']],
      },
    ],
    roadmap: [
      { from: 1, to: 3, t: 'Git and C fundamentals', d: 'Git workflows, rebasing, pointers, memory models, POSIX APIs.' },
      { from: 4, to: 6, t: 'Modern Rust', d: 'The borrow checker, ownership, lifetimes, cargo, safe concurrency.' },
      { from: 7, to: 9, t: 'Networking and async', d: 'The Tokio runtime, TCP and UDP sockets, writing high-throughput servers.' },
      { from: 10, to: 12, t: 'Upstream contributions', d: 'Contributing to large repos, writing RFCs, review etiquette, kernel patches.' },
    ],
  },
}

export default function DomainsPage({ onJoinClick }: DomainsPageProps) {
  const [track, setTrack] = useState<TrackId>('sec')
  const t = TRACKS[track]

  return (
    <div className="max-w-7xl mx-auto px-5 md:px-8 pb-28">
      <PageHeader
        title="Two tracks. One unified craft."
        intro="At OpenCode NIT Rourkela, members specialise in offensive and defensive security engineering, or in low-level systems and open-source software development."
        aside={<TrackSwitch track={track} onChange={setTrack} />}
      />

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={track}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6, transition: { duration: 0.15 } }}
          transition={{ duration: 0.3 }}
        >
          <section className="py-14 md:py-16">
            <h2 className="flex items-center gap-2.5 text-sm text-muted-fg mb-6">
              <span className={`w-2 h-2 ${t.led}`} aria-hidden="true" />
              {t.label}: what you will work on
            </h2>
            <ul className="grid md:grid-cols-3 gap-px bg-borderc border border-borderc">
              {t.modules.map(m => (
                <li key={m.area} className="bg-bg p-6 md:p-7 flex flex-col">
                  <p className="text-sm text-muted-fg">{m.area}</p>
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
            <h2 className="wide font-extrabold text-3xl md:text-4xl tracking-tight">The 12-week cadet roadmap</h2>
            <p className="text-muted-fg mt-3 max-w-2xl leading-relaxed">
              Drawn as a timing diagram: each phase goes high for the weeks it runs.
            </p>
            <TimingDiagram phases={t.roadmap} />
          </section>
        </motion.div>
      </AnimatePresence>

      <section className="mt-6 border border-fg/30 p-8 md:p-10 grid md:grid-cols-[1fr_auto] gap-6 items-center copper-pour">
        <div>
          <h2 className="wide font-extrabold text-2xl md:text-3xl">Ready to pick a track?</h2>
          <p className="text-muted-fg mt-2">Apply once. You can try both tracks in your first weeks.</p>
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

/** A two-position slide switch; the gold knob sits on the selected track */
function TrackSwitch({ track, onChange }: { track: TrackId; onChange: (t: TrackId) => void }) {
  return (
    <div role="radiogroup" aria-label="Track" className="inline-flex border border-fg/30 p-1 bg-card">
      {(['sec', 'oss'] as const).map(id => {
        const on = track === id
        return (
          <button
            key={id}
            role="radio"
            aria-checked={on}
            onClick={() => onChange(id)}
            className={`relative h-11 px-5 text-[15px] cursor-pointer transition-colors ${on ? 'text-bg font-semibold' : 'text-muted-fg hover:text-fg'}`}
          >
            {on && (
              <motion.span
                layoutId="track-knob"
                className="absolute inset-0 bg-primary"
                transition={{ type: 'spring', stiffness: 420, damping: 34 }}
              />
            )}
            <span className="relative">{TRACKS[id].label}</span>
          </button>
        )
      })}
    </div>
  )
}

const WEEKS = 12

/** Square-wave path in a 0..WEEKS × 0..10 box: high (y=1) from the start of `from` to the end of `to` */
function wave(from: number, to: number) {
  return `M0 9 H${from - 1} V1 H${to} V9 H${WEEKS}`
}
const CLOCK = Array.from({ length: WEEKS }, (_, w) => `H${w + 0.5} V1 H${w + 1} V9`).join(' ')

function TimingDiagram({ phases }: { phases: Phase[] }) {
  const reduced = useReducedMotion()
  // Each waveform is uncovered left to right, like a trace on a logic analyser
  const draw = (i: number) =>
    reduced
      ? {}
      : {
          initial: { clipPath: 'inset(0 100% 0 0)' },
          whileInView: { clipPath: 'inset(0 0% 0 0)' },
          viewport: { once: true, amount: 0.6 },
          transition: { duration: 1.1, delay: 0.15 + i * 0.18, ease: 'linear' as const },
        }

  return (
    <div className="mt-10">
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
                className="absolute inset-y-0 bg-primary/10 border-x border-primary/30 opacity-0 group-hover:opacity-100 transition-opacity"
                style={{ left: `${((p.from - 1) / WEEKS) * 100}%`, width: `${((p.to - p.from + 1) / WEEKS) * 100}%` }}
                aria-hidden="true"
              />
              <motion.svg viewBox={`0 0 ${WEEKS} 10`} preserveAspectRatio="none" className="absolute inset-0 w-full h-full overflow-visible" aria-hidden="true" {...draw(i + 1)}>
                <path d={wave(p.from, p.to)} fill="none" stroke="var(--primary)" strokeWidth={2.5} vectorEffect="non-scaling-stroke" />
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
                className="absolute inset-y-0 bg-primary"
                style={{ left: `${((p.from - 1) / WEEKS) * 100}%`, width: `${((p.to - p.from + 1) / WEEKS) * 100}%` }}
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
