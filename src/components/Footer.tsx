import { Link } from 'react-router-dom'
import UartConsole, { ORG_URL } from './UartConsole'

interface Props {
  onOpenSecurityModal: () => void
  onOpenTerminal: () => void
  onOpenSearch: () => void
  onJoinClick: () => void
}

type FooterLink = { label: string } & ({ to: string } | { href: string } | { action: keyof Props })

const COLUMNS: { title: string; links: FooterLink[] }[] = [
  {
    title: 'Pages',
    links: [
      { label: 'About the club', to: '/#about' },
      { label: 'Domains', to: '/domains' },
      { label: 'Events', to: '/events' },
      { label: 'Core team', to: '/team' },
      { label: 'GitHub showcase', to: '/github' },
    ],
  },
  {
    title: 'Elsewhere',
    links: [
      { label: 'OpencodeNIT-R on GitHub', href: ORG_URL },
      { label: 'CTFtime', href: 'https://ctftime.org' },
      { label: 'NIT Rourkela', href: 'https://nitrkl.ac.in' },
    ],
  },
  {
    title: 'Club tools',
    links: [
      { label: 'Apply to join', action: 'onJoinClick' },
      { label: 'Search the site', action: 'onOpenSearch' },
      { label: 'Security policy', action: 'onOpenSecurityModal' },
      { label: 'Full terminal', action: 'onOpenTerminal' },
    ],
  },
]

export default function Footer(props: Props) {
  const year = new Date().getFullYear()

  return (
    <footer className="relative border-t border-borderc overflow-hidden">
      <div className="max-w-7xl mx-auto px-5 md:px-8 pt-20 md:pt-28">
        {/* Call to join + the serial console */}
        <div className="grid lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          <div className="lg:col-span-5">
            <h2 className="wide font-extrabold text-4xl md:text-5xl leading-[1.02] tracking-tight">
              Your first commit starts here.
            </h2>
            <p className="text-muted-fg mt-6 max-w-md leading-relaxed">
              OpenCode is the official open source and cybersecurity club of the National Institute of Technology,
              Rourkela. We build high-impact systems software and train CTF competitors.
            </p>
            <div className="flex flex-wrap gap-3 mt-8">
              <button
                data-magnetic
                onClick={props.onJoinClick}
                className="h-12 px-6 bg-primary text-bg font-semibold hover:brightness-110 transition-[filter] cursor-pointer"
              >
                Join OpenCode
              </button>
              <a
                href={ORG_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="h-12 px-6 inline-flex items-center border border-fg/30 text-fg hover:border-fg transition-colors"
              >
                See our code on GitHub
              </a>
            </div>
          </div>

          <div className="lg:col-span-7">
            <UartConsole {...props} />
            <p className="text-sm text-muted-fg mt-3">
              The console works. Try <code className="font-mono text-[12px] text-fg">help</code>,{' '}
              <code className="font-mono text-[12px] text-fg">cd events</code> or{' '}
              <code className="font-mono text-[12px] text-fg">sudo</code>.
            </p>
          </div>
        </div>

        {/* Links */}
        <nav className="grid sm:grid-cols-3 gap-10 mt-24 pt-10 border-t border-borderc" aria-label="Footer">
          {COLUMNS.map(col => (
            <div key={col.title}>
              <h3 className="text-sm text-muted-fg mb-4">{col.title}</h3>
              <ul className="space-y-2.5">
                {col.links.map(link => (
                  <li key={link.label}>
                    <FooterAnchor link={link} props={props} />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>

      {/* Silkscreen wordmark along the board edge */}
      <div className="relative mt-20 px-3 md:px-6 select-none" aria-hidden="true">
        <Wordmark />
        <span className="absolute left-4 md:left-8 -top-6 w-4 h-4 rounded-full border-[3px] border-primary/70" />
        <span className="absolute right-4 md:right-8 -top-6 w-4 h-4 rounded-full border-[3px] border-primary/70" />
      </div>

      <div className="border-t border-borderc">
        <div className="max-w-7xl mx-auto px-5 md:px-8 py-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-sm text-muted-fg">
          <span>
            © {year} OpenCode, National Institute of Technology, Rourkela. Released under the MIT licence.
          </span>
          <a href="#root" className="text-fg hover:text-primary transition-colors">
            Back to top
          </a>
        </div>
      </div>
    </footer>
  )
}

function FooterAnchor({ link, props }: { link: FooterLink; props: Props }) {
  const cls = 'group inline-flex items-center gap-2.5 text-fg/90 hover:text-fg transition-colors cursor-pointer'
  const marker = <span className="w-1.5 h-1.5 border border-muted-fg/70 group-hover:bg-primary group-hover:border-primary transition-colors" />
  if ('to' in link)
    return (
      <Link to={link.to} className={cls}>
        {marker}
        {link.label}
      </Link>
    )
  if ('href' in link)
    return (
      <a href={link.href} target="_blank" rel="noopener noreferrer" className={cls}>
        {marker}
        {link.label}
      </a>
    )
  return (
    <button onClick={() => props[link.action]()} className={cls}>
      {marker}
      {link.label}
    </button>
  )
}

/** Outlined silkscreen letters that fill with gold and lift under the cursor */
function Wordmark() {
  return (
    <div className="wide font-black leading-[0.86] tracking-[-0.02em] text-center whitespace-nowrap text-[16vw] pb-[1.2vw]">
      {'OPENCODE'.split('').map((ch, i) => (
        <span
          key={i}
          className="inline-block text-transparent transition-[color,transform,-webkit-text-stroke-color] duration-300 ease-out hover:text-primary hover:-translate-y-[6%]"
          style={{ WebkitTextStroke: '1.5px var(--fg)' }}
          onMouseEnter={e => (e.currentTarget.style.webkitTextStroke = '1.5px var(--primary)')}
          onMouseLeave={e => (e.currentTarget.style.webkitTextStroke = '1.5px var(--fg)')}
        >
          {ch}
        </span>
      ))}
    </div>
  )
}
