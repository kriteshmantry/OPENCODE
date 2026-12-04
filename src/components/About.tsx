import { useState } from 'react'
import { Link } from 'react-router-dom'
import CountUp from './fx/CountUp'
import { DatasheetBlock, SectionTitle } from './board/Datasheet'
import { DOMAINS, domainById, inlineName, type DomainId } from '../data/domains'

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
  { parameter: 'Domains', symbol: 'N_CORE', value: 4, suffix: '', unit: 'cores', plain: true },
  { parameter: 'Open-source tools', symbol: 'N_TOOL', value: 12, suffix: '', unit: 'repositories' },
  { parameter: 'GitHub stars', symbol: 'S_GH', value: 4218, suffix: '', unit: 'stars' },
  { parameter: 'Upstream pull requests', symbol: 'PR_UP', value: 148, suffix: '', unit: 'pull requests' },
  { parameter: 'Founded', symbol: 't₀', value: 2019, suffix: '', unit: 'year', plain: true },
]

// What the club's work is used for, each lit in the colour of the domain it comes from
const APPLICATIONS: [string, string][] = [
  ['NIT Rourkela', 'var(--primary)'],
  ['Machine learning', domainById('aiml')!.color],
  ['Capture the flag', domainById('cyber')!.color],
  ['Reverse engineering', domainById('cyber')!.color],
  ['Web apps', domainById('web')!.color],
  ['Kernel hacking', domainById('oss')!.color],
  ['FOSS tooling', domainById('oss')!.color],
]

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
          {APPLICATIONS.map(([a, color]) => (
            <li key={a} className="flex items-center gap-2.5 h-10 pl-3 pr-4 border border-borderc bg-card text-fg/90">
              <span className="w-2.5 h-2.5" style={{ background: color }} aria-hidden="true" />
              {a}
            </li>
          ))}
        </ul>
      </DatasheetBlock>

      <DatasheetBlock name="Block diagram" id="domains">
        <SectionTitle>Four domains, wired to one core.</SectionTitle>
        <p className="text-muted-fg mt-5 max-w-2xl leading-relaxed">
          Every member works in AI/ML, cybersecurity, web development or open source, and most end up crossing over.
          Point at a block to see what it covers.
        </p>
        <BlockDiagram />
      </DatasheetBlock>
    </div>
  )
}

/**
 * The four domains wired to the club core, laid out clockwise as on the chip:
 * AI/ML and cybersecurity above, open source and web development below.
 * Pointing at a block selects it: its bus to the core carries a signal and the
 * description below updates.
 */
function BlockDiagram() {
  const [sel, setSel] = useState<{ id: DomainId; i: number }>({ id: 'aiml', i: 0 })
  const domain = domainById(sel.id)!
  const item = domain.modules[sel.i]
  // Grid placement on wide screens: two blocks either side of the core
  const PLACE: Record<DomainId, { block: string; bus: string; dir: 'normal' | 'reverse' }> = {
    aiml: { block: 'md:col-start-1 md:row-start-1', bus: 'md:col-start-2 md:row-start-1', dir: 'normal' },
    oss: { block: 'md:col-start-1 md:row-start-2', bus: 'md:col-start-2 md:row-start-2', dir: 'normal' },
    cyber: { block: 'md:col-start-5 md:row-start-1', bus: 'md:col-start-4 md:row-start-1', dir: 'reverse' },
    web: { block: 'md:col-start-5 md:row-start-2', bus: 'md:col-start-4 md:row-start-2', dir: 'reverse' },
  }

  return (
    <div className="mt-10">
      <div className="grid gap-3 md:gap-y-4 md:gap-x-0 md:grid-cols-[1fr_3.5rem_auto_3.5rem_1fr] md:grid-rows-2 items-center">
        <div className="border-2 border-primary px-5 py-6 text-center bg-bg md:col-start-3 md:row-start-1 md:row-span-2 md:self-center">
          <span className="block font-mono text-[11px] text-muted-fg">U1</span>
          <span className="block wide font-extrabold text-lg mt-1">OpenCode</span>
          <span className="block text-xs text-muted-fg mt-1">club core</span>
        </div>
        {DOMAINS.map(d => {
          const live = sel.id === d.id
          return [
            <div key={d.id} className={`border border-fg/30 bg-card p-4 ${PLACE[d.id].block}`}>
              <p className="flex items-center gap-2 text-sm font-semibold mb-3">
                <span className="w-2 h-2" style={{ background: d.color }} aria-hidden="true" />
                {d.name}
                <span className="font-normal text-muted-fg">{d.core}</span>
              </p>
              <ul className="space-y-2">
                {d.modules.map((m, i) => {
                  const on = live && sel.i === i
                  return (
                    <li key={m.area}>
                      <button
                        onMouseEnter={() => setSel({ id: d.id, i })}
                        onFocus={() => setSel({ id: d.id, i })}
                        onClick={() => setSel({ id: d.id, i })}
                        aria-pressed={on}
                        className={`w-full text-left px-3 py-2.5 border transition-colors cursor-pointer ${
                          on ? 'text-fg' : 'border-borderc text-fg/85 hover:border-fg/40'
                        }`}
                        style={on ? { borderColor: d.color, background: `color-mix(in srgb, ${d.color} 12%, transparent)` } : undefined}
                      >
                        {m.area}
                      </button>
                      {/* Narrow screens: the description opens under the item instead of below the diagram */}
                      {on && (
                        <div className="md:hidden px-3 pt-3 pb-1">
                          <p className="font-semibold">{m.t}</p>
                          <p className="text-sm text-muted-fg mt-1 leading-relaxed">{m.d}</p>
                        </div>
                      )}
                    </li>
                  )
                })}
              </ul>
            </div>,
            <div key={d.id + '-bus'} className={`hidden md:flex flex-col justify-center gap-1.5 ${PLACE[d.id].bus}`} aria-hidden="true">
              {[0, 1, 2].map(n => (
                <span
                  key={n}
                  className={`h-[2px] transition-colors ${live ? 'bus-live' : 'bg-trace'}`}
                  style={live ? { backgroundColor: d.color, animationDelay: `${n * 0.12}s`, animationDirection: PLACE[d.id].dir } : undefined}
                />
              ))}
            </div>,
          ]
        })}
      </div>

      <div className="hidden md:block mt-6 border-l-2 pl-5 py-1 min-h-[5.5rem]" style={{ borderColor: domain.color }} aria-live="polite">
        <p className="text-sm text-muted-fg">{domain.name}</p>
        <p className="wide font-bold text-xl mt-0.5">{item.t}</p>
        <p className="text-muted-fg mt-1.5 max-w-2xl leading-relaxed">{item.d}</p>
      </div>
      <Link
        to={`/domains?d=${domain.id}`}
        className="inline-flex mt-6 text-fg underline decoration-primary decoration-2 underline-offset-[6px] hover:text-primary transition-colors"
      >
        See the 12-week {inlineName(domain)} roadmap
      </Link>
    </div>
  )
}
