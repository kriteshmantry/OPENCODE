import { useState } from 'react'
import { Link } from 'react-router-dom'
import CountUp from './fx/CountUp'
import { DatasheetBlock, SectionTitle } from './board/Datasheet'

const PRINCIPLES = [
  {
    title: 'Code openly.',
    body: 'Every tool we build is MIT or Apache licensed. Our work is read, forked and patched in the open, because that is how good software gets better.',
  },
  {
    title: 'Build boldly.',
    body: 'Through hackathons, workshops and upstream patches we turn raw talent into impact. Bold ideas only count once they run.',
  },
  {
    title: 'Grow together.',
    body: 'Developers, designers and researchers from every branch. Whether it is your first line of code or your thousandth, you belong here.',
  },
]

// Electrical characteristics: the club's numbers, set as a datasheet table
const CHARACTERISTICS = [
  { parameter: 'Members', symbol: 'N_MEM', value: 200, suffix: '+', unit: 'people' },
  { parameter: 'Open-source tools', symbol: 'N_TOOL', value: 12, suffix: '', unit: 'repositories' },
  { parameter: 'GitHub stars', symbol: 'S_GH', value: 4218, suffix: '', unit: 'stars' },
  { parameter: 'Upstream pull requests', symbol: 'PR_UP', value: 148, suffix: '', unit: 'pull requests' },
  { parameter: 'Founded', symbol: 't₀', value: 2019, suffix: '', unit: 'year', plain: true },
]

const APPLICATIONS = ['NIT Rourkela', 'Kernel hacking', 'Reverse engineering', 'Distributed systems', 'Zero-knowledge proofs', 'FOSS tooling']

type TrackId = 'sec' | 'oss'
const TRACKS: Record<TrackId, { name: string; led: string; items: { t: string; d: string }[] }> = {
  sec: {
    name: 'Cybersecurity',
    led: 'bg-accent',
    items: [
      { t: 'Binary pwn and RE', d: 'Heap allocators, ROP chains, ARM and x86 disassembly, and kernel-level vulnerabilities.' },
      { t: 'CTF and wargames', d: 'PicoCTF, CSAW, DefCon Quals and NullCTF, across web, crypto, forensics and OSINT.' },
      { t: 'Applied cryptography', d: 'Elliptic curves, lattice-based post-quantum schemes, SNARKs and multiparty computation.' },
    ],
  },
  oss: {
    name: 'Open source and systems',
    led: 'bg-primary',
    items: [
      { t: 'Systems and kernel', d: 'Device drivers, async runtimes, memory-safe OS modules, and upstream patches to Linux and Rust.' },
      { t: 'Developer tooling', d: 'VulnScan, BruteForge, NullTrace and other frameworks used by security practitioners.' },
      { t: 'Distributed infrastructure', d: 'Resilient microservices, IPFS storage, container orchestration and WebAssembly runtimes.' },
    ],
  },
}

export default function About() {
  return (
    <div id="about" className="max-w-7xl mx-auto px-5 md:px-8 scroll-mt-16">
      <DatasheetBlock name="General description">
        <SectionTitle>A collective of builders, thinkers and relentless tinkerers.</SectionTitle>
        <div className="mt-8 grid md:grid-cols-2 gap-x-10 gap-y-5 text-[17px] leading-[1.7] text-fg/90 max-w-4xl">
          <p>
            We are OpenCode, and we believe great technology starts with open minds. We don't just learn to code, we
            ship real solutions to real problems.
          </p>
          <p>
            Our community brings together developers, designers and innovators from every branch, united by one drive:
            to push boundaries and turn bold ideas into working products. Curiosity is currency, collaboration is
            culture, and every member has a voice.
          </p>
          <p className="md:col-span-2 max-w-2xl">
            Through hackathons, workshops and open-source projects, we turn raw talent into impact. Whether you're
            writing your first line of code or your thousandth, you belong here.
          </p>
        </div>
      </DatasheetBlock>

      <DatasheetBlock name="Features">
        <ul className="grid md:grid-cols-3 gap-px bg-borderc border border-borderc">
          {PRINCIPLES.map(p => (
            <li key={p.title} className="bg-bg p-6 md:p-7">
              <span className="pad" aria-hidden="true" />
              <h3 className="wide font-bold text-2xl mt-5">{p.title}</h3>
              <p className="text-muted-fg mt-3 leading-relaxed">{p.body}</p>
            </li>
          ))}
        </ul>
      </DatasheetBlock>

      <DatasheetBlock name="Electrical characteristics">
        <table className="w-full text-left border-collapse">
          <caption className="sr-only">The club in numbers</caption>
          <thead>
            <tr className="text-sm text-muted-fg border-b border-fg/40">
              <th scope="col" className="font-normal py-3 pr-4">Parameter</th>
              <th scope="col" className="font-normal py-3 pr-4 hidden sm:table-cell">Symbol</th>
              <th scope="col" className="font-normal py-3 pr-4 text-right">Typical</th>
              <th scope="col" className="font-normal py-3 hidden sm:table-cell">Unit</th>
            </tr>
          </thead>
          <tbody>
            {CHARACTERISTICS.map(row => (
              <tr key={row.symbol} className="border-b border-borderc group hover:bg-card transition-colors">
                <th scope="row" className="font-medium py-4 pr-4 text-[17px]">{row.parameter}</th>
                <td className="py-4 pr-4 font-mono text-[12px] text-muted-fg hidden sm:table-cell">{row.symbol}</td>
                <td className="py-4 pr-4 text-right wide font-bold text-2xl md:text-3xl tabular text-fg group-hover:text-primary transition-colors">
                  {row.plain ? row.value : <CountUp value={row.value} suffix={row.suffix} />}
                </td>
                <td className="py-4 text-muted-fg hidden sm:table-cell">{row.unit}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </DatasheetBlock>

      <DatasheetBlock name="Applications">
        <ul className="flex flex-wrap gap-2.5">
          {APPLICATIONS.map(a => (
            <li key={a} className="flex items-center gap-2.5 h-10 pl-3 pr-4 border border-borderc bg-card text-fg/90">
              <span className="w-2.5 h-2.5 bg-primary/90" aria-hidden="true" />
              {a}
            </li>
          ))}
        </ul>
      </DatasheetBlock>

      <DatasheetBlock name="Block diagram" id="domains">
        <SectionTitle>Two tracks. One unified craft.</SectionTitle>
        <p className="text-muted-fg mt-5 max-w-2xl leading-relaxed">
          Every member specialises in offensive and defensive security, or in low-level systems and open-source
          software. Point at a block to see what it covers.
        </p>
        <BlockDiagram />
      </DatasheetBlock>
    </div>
  )
}

/**
 * The two tracks wired to the club core. Pointing at a block selects it: its
 * bus to the core carries a signal and the description below updates.
 */
function BlockDiagram() {
  const [sel, setSel] = useState<{ track: TrackId; i: number }>({ track: 'sec', i: 0 })
  const item = TRACKS[sel.track].items[sel.i]

  const Track = ({ id }: { id: TrackId }) => (
    <div className="border border-fg/30 bg-card p-4">
      <p className="flex items-center gap-2 text-sm font-semibold mb-3">
        <span className={`w-2 h-2 ${TRACKS[id].led}`} aria-hidden="true" />
        {TRACKS[id].name}
      </p>
      <ul className="space-y-2">
        {TRACKS[id].items.map((it, i) => {
          const on = sel.track === id && sel.i === i
          return (
            <li key={it.t}>
              <button
                onMouseEnter={() => setSel({ track: id, i })}
                onFocus={() => setSel({ track: id, i })}
                onClick={() => setSel({ track: id, i })}
                aria-pressed={on}
                className={`w-full text-left px-3 py-2.5 border transition-colors cursor-pointer ${
                  on ? 'border-primary bg-primary/10 text-fg' : 'border-borderc text-fg/85 hover:border-fg/40'
                }`}
              >
                {it.t}
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )

  const Bus = ({ id }: { id: TrackId }) => {
    const live = sel.track === id
    return (
      <div className="hidden md:flex flex-col justify-center gap-1.5 w-14" aria-hidden="true">
        {[0, 1, 2].map(n => (
          <span
            key={n}
            className={`h-[2px] transition-colors ${live ? 'bg-primary bus-live' : 'bg-trace'}`}
            style={live ? { animationDelay: `${n * 0.12}s`, animationDirection: id === 'sec' ? 'reverse' : 'normal' } : undefined}
          />
        ))}
      </div>
    )
  }

  return (
    <div className="mt-10">
      <div className="grid md:grid-cols-[1fr_auto_auto_auto_1fr] items-center gap-3 md:gap-0">
        <Track id="sec" />
        <Bus id="sec" />
        <div className="border-2 border-primary px-5 py-6 text-center bg-bg">
          <span className="block font-mono text-[11px] text-muted-fg">U1</span>
          <span className="block wide font-extrabold text-lg mt-1">OpenCode</span>
          <span className="block text-xs text-muted-fg mt-1">club core</span>
        </div>
        <Bus id="oss" />
        <Track id="oss" />
      </div>

      <div className="mt-6 border-l-2 border-primary pl-5 py-1 min-h-[5.5rem]" aria-live="polite">
        <p className="wide font-bold text-xl">{item.t}</p>
        <p className="text-muted-fg mt-1.5 max-w-2xl leading-relaxed">{item.d}</p>
      </div>
      <Link
        to="/domains"
        className="inline-flex mt-6 text-fg underline decoration-primary decoration-2 underline-offset-[6px] hover:text-primary transition-colors"
      >
        See the 12-week roadmap for each track
      </Link>
    </div>
  )
}
