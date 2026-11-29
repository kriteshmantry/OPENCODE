import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import ContributionSkyline, { type PaletteInput } from '../components/ui/contribution-skyline'
import CountUp from '../components/fx/CountUp'
import PageHeader from '../components/board/PageHeader'

interface RepoItem {
  name: string
  desc: string
  stars: number
  forks: number
  lang: string
  langColor: string
  tags: string[]
  url: string
}

const ORG_URL = 'https://github.com/OpencodeNIT-R'

const REPOSITORIES: RepoItem[] = [
  {
    name: 'vulnscan',
    desc: 'Automated vulnerability scanner with CVE correlation and OWASP Top-10 severity scoring. Built for rapid security audits.',
    stars: 445,
    forks: 78,
    lang: 'Python',
    langColor: '#3572A5',
    tags: ['Security', 'Scanner', 'CVE', 'OWASP'],
    url: `${ORG_URL}/vulnscan`,
  },
  {
    name: 'bruteforge',
    desc: 'High-performance password audit framework supporting 40+ hash types with GPU acceleration (OpenCL and CUDA).',
    stars: 312,
    forks: 46,
    lang: 'Rust',
    langColor: '#dea584',
    tags: ['Cryptography', 'GPU', 'Audit', 'Rust'],
    url: `${ORG_URL}/bruteforge`,
  },
  {
    name: 'memvault',
    desc: 'Memory forensics toolkit for live incident response. Dump, analyse and correlate volatile memory process artifacts.',
    stars: 234,
    forks: 39,
    lang: 'C++',
    langColor: '#f34b7d',
    tags: ['Forensics', 'Incident response', 'C++'],
    url: `${ORG_URL}/memvault`,
  },
  {
    name: 'nulltrace',
    desc: 'Multi-hop network packet anonymiser. Routes traffic through randomised relay chains with end-to-end encryption.',
    stars: 189,
    forks: 31,
    lang: 'Go',
    langColor: '#00ADD8',
    tags: ['Networking', 'Privacy', 'Go'],
    url: `${ORG_URL}/nulltrace`,
  },
  {
    name: 'hephaestus',
    desc: 'Developer automation toolkit and bot engine powering OpenCode workflows, CI pipelines and member onboarding.',
    stars: 167,
    forks: 29,
    lang: 'TypeScript',
    langColor: '#3178c6',
    tags: ['Automation', 'CLI', 'DevOps'],
    url: `${ORG_URL}/hephaestus`,
  },
  {
    name: 'project-artemis',
    desc: 'Security telemetry pipeline and automated CTF challenge hosting in isolated Docker containers.',
    stars: 156,
    forks: 24,
    lang: 'Rust',
    langColor: '#dea584',
    tags: ['CTF', 'Infrastructure', 'Docker'],
    url: `${ORG_URL}/project-artemis`,
  },
]

const ORG_STATS = [
  { label: 'Total stars', value: 1500, suffix: '+' },
  { label: 'Open-source tools', value: 24, suffix: '+' },
  { label: 'Active contributors', value: 48, suffix: '+' },
  { label: 'Contributions this year', value: 1720, suffix: '+' },
]

// The skyline's colour scales. ENIG gold matches the board; the rest are the originals.
const PALETTES: { id: string; label: string; value: PaletteInput }[] = [
  {
    id: 'enig',
    label: 'ENIG gold',
    value: { light: ['#f3e2b0', '#e2bd5c', '#b8862a', '#6e4c12'], dark: ['#4a3818', '#8a6624', '#d4a03c', '#ffd77a'] },
  },
  { id: 'github', label: 'Classic', value: 'github' },
  { id: 'grape', label: 'Grape', value: 'grape' },
  { id: 'halloween', label: 'Ember', value: 'halloween' },
  { id: 'ocean', label: 'Ocean', value: 'ocean' },
  { id: 'mono', label: 'Mono', value: 'mono' },
]

export default function GithubPage() {
  const [palette, setPalette] = useState(PALETTES[0].id)
  const [copied, setCopied] = useState<string | null>(null)
  const [lang, setLang] = useState('All')

  const copyClone = (repo: string) => {
    navigator.clipboard.writeText(`git clone ${ORG_URL}/${repo}.git`)
    setCopied(repo)
    setTimeout(() => setCopied(c => (c === repo ? null : c)), 2000)
  }

  const langs = ['All', ...Array.from(new Set(REPOSITORIES.map(r => r.lang)))]
  const repos = lang === 'All' ? REPOSITORIES : REPOSITORIES.filter(r => r.lang === lang)

  return (
    <div className="max-w-7xl mx-auto px-5 md:px-8 pb-28">
      <PageHeader
        title="Our code, in the open."
        intro="OpencodeNIT-R is the club's GitHub organisation: high-concurrency systems, low-level tooling and kernel research, all of it public."
        aside={
          <div className="flex flex-wrap gap-3">
            <a
              href={ORG_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="h-12 px-6 inline-flex items-center bg-primary text-bg font-semibold hover:brightness-110 transition-[filter]"
            >
              Open the organisation on GitHub
            </a>
          </div>
        }
      />

      <dl className="grid grid-cols-2 lg:grid-cols-4 border-b border-borderc">
        {ORG_STATS.map((s, i) => (
          <div key={s.label} className={`py-8 ${i % 2 === 1 ? 'pl-6 border-l border-borderc' : ''} ${i === 2 ? 'lg:pl-6 lg:border-l border-borderc' : ''} ${i > 1 ? 'border-t lg:border-t-0 border-borderc' : ''}`}>
            <dt className="text-sm text-muted-fg">{s.label}</dt>
            <dd className="wide font-bold text-3xl md:text-4xl mt-1 tabular">
              <CountUp value={s.value} suffix={s.suffix} />
            </dd>
          </div>
        ))}
      </dl>

      {/* The contribution graph, in 2D or as the 3D skyline */}
      <section className="py-16 md:py-20">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-6">
          <div>
            <h2 className="wide font-extrabold text-3xl md:text-4xl tracking-tight">A year of contributions</h2>
            <p className="text-muted-fg mt-2 max-w-2xl">
              Switch between the 2D heat map and the 3D skyline. Drag to orbit, hover a day for details, or walk it with
              the arrow keys.
            </p>
          </div>
          <div role="radiogroup" aria-label="Colour scale" className="flex flex-wrap border border-borderc p-1 bg-card self-start">
            {PALETTES.map(p => (
              <button
                key={p.id}
                role="radio"
                aria-checked={palette === p.id}
                onClick={() => setPalette(p.id)}
                className={`h-8 px-3 text-[13px] cursor-pointer transition-colors ${
                  palette === p.id ? 'bg-primary text-bg font-semibold' : 'text-muted-fg hover:text-fg'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div
          style={
            {
              '--color-background': 'var(--epoxy)',
              '--color-foreground': 'var(--fg)',
              '--color-border': 'var(--border)',
            } as React.CSSProperties
          }
        >
          <ContributionSkyline
            palette={PALETTES.find(p => p.id === palette)!.value}
            defaultView="3d"
            title={
              <>
                <span className="font-semibold text-primary">OpencodeNIT-R</span>, 1,720 contributions in the last year
              </>
            }
            className="shadow-[0_24px_50px_rgba(0,0,0,0.45)]"
          />
        </div>
      </section>

      {/* Repositories */}
      <section className="py-16 md:py-20 border-t border-borderc">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
          <h2 className="wide font-extrabold text-3xl md:text-4xl tracking-tight">Projects and tooling</h2>
          <div role="radiogroup" aria-label="Language" className="flex flex-wrap gap-2">
            {langs.map(l => (
              <button
                key={l}
                role="radio"
                aria-checked={lang === l}
                onClick={() => setLang(l)}
                className={`h-9 px-3.5 text-[14px] border cursor-pointer transition-colors ${
                  lang === l ? 'border-primary bg-primary/15 text-fg' : 'border-borderc text-muted-fg hover:text-fg'
                }`}
              >
                {l}
              </button>
            ))}
          </div>
        </div>

        <motion.ul layout className="border-t border-fg/40">
          <AnimatePresence initial={false} mode="popLayout">
            {repos.map(r => (
              <motion.li
                key={r.name}
                layout
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, transition: { duration: 0.15 } }}
                className="group grid md:grid-cols-[14rem_1fr_auto] gap-x-8 gap-y-3 py-6 border-b border-borderc hover:bg-card transition-colors"
              >
                <div>
                  <a
                    href={r.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-mono text-[15px] text-fg underline decoration-transparent group-hover:decoration-primary decoration-2 underline-offset-4 transition-colors"
                  >
                    {r.name}
                  </a>
                  <p className="flex items-center gap-2 text-sm text-muted-fg mt-2">
                    <span className="w-2.5 h-2.5" style={{ background: r.langColor }} aria-hidden="true" />
                    {r.lang}
                  </p>
                </div>
                <div className="max-w-2xl">
                  <p className="text-fg/90 leading-relaxed">{r.desc}</p>
                  <p className="text-sm text-muted-fg mt-2">
                    {r.stars} stars, {r.forks} forks. {r.tags.join(', ')}
                  </p>
                </div>
                <div className="md:pt-0.5">
                  <button
                    onClick={() => copyClone(r.name)}
                    className="h-10 px-4 border border-borderc text-sm text-fg hover:border-primary transition-colors cursor-pointer font-mono"
                    title={`Copy: git clone ${ORG_URL}/${r.name}.git`}
                  >
                    {copied === r.name ? 'Copied' : 'git clone'}
                  </button>
                </div>
              </motion.li>
            ))}
          </AnimatePresence>
        </motion.ul>
      </section>

      {/* How to contribute: an actual sequence */}
      <section className="py-16 md:py-20 border-t border-borderc grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-5 min-w-0">
          <h2 className="wide font-extrabold text-3xl md:text-4xl tracking-tight">Send your first patch</h2>
          <p className="text-muted-fg mt-3 leading-relaxed">
            We welcome pull requests, security audits and issue proposals on every club repository. Fork a project,
            send your patch, and earn your place on the leaderboard.
          </p>
        </div>
        <ol className="lg:col-span-7 min-w-0 space-y-3">
          {[
            ['Clone a project', `git clone ${ORG_URL}/vulnscan.git`],
            ['Make a branch for your change', 'cd vulnscan && git checkout -b feat/patch'],
            ['Push it and open a pull request', 'git push origin feat/patch'],
          ].map(([step, cmd], i) => (
            <li key={step} className="grid grid-cols-[2.5rem_1fr] gap-4 items-start">
              <span className="w-10 h-10 bg-primary text-bg font-bold flex items-center justify-center tabular">{i + 1}</span>
              <div className="min-w-0">
                <p className="font-semibold">{step}</p>
                <code className="block mt-1.5 px-4 py-3 font-mono text-[13px] text-fg overflow-x-auto border border-borderc" style={{ background: 'var(--epoxy)' }}>
                  $ {cmd}
                </code>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </div>
  )
}
