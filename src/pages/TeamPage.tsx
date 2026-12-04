import { motion, useMotionTemplate, useMotionValue, useReducedMotion, useSpring, useTransform } from 'framer-motion'
import PageHeader from '../components/board/PageHeader'

interface TeamPageProps {
  onJoinClick?: () => void
}

type Tier = 'Executive' | 'Lead'

interface Person {
  name: string
  role: string
  tier: Tier
  photo: string
}

const TERM = '2026–27'
const photo = (file: string) => `${import.meta.env.BASE_URL}team/${file}`

// Executive body for 2026–27, in order of seniority, from the club's announcement
const PEOPLE: Person[] = [
  { name: 'Abhijeet Biswal', role: 'President', tier: 'Executive', photo: photo('abhijeet-biswal.avif') },
  { name: 'Manikanta', role: 'Vice President', tier: 'Executive', photo: photo('manikanta.avif') },
  { name: 'Krish Agarwal', role: 'Tech Lead', tier: 'Lead', photo: photo('krish-agarwal.avif') },
  { name: 'Aishwary Jhunjhunwala', role: 'Secretary', tier: 'Lead', photo: photo('aishwary-jhunjhunwala.avif') },
  { name: 'Vani Mittal', role: 'Design Lead', tier: 'Lead', photo: photo('vani-mittal.avif') },
]

export default function TeamPage({ onJoinClick }: TeamPageProps) {
  return (
    <div className="max-w-7xl mx-auto px-5 md:px-8 pb-28">
      <PageHeader
        title="Core team."
        intro={`The ${TERM} executive body of OpenCode, NIT Rourkela. Each of them is a part on the board, placed in order of seniority.`}
      />

      {/* Executives across the top at full size; leads below, with the empty footprint as the next part in their row */}
      <ul className="mt-12 grid sm:grid-cols-2 lg:grid-cols-12 gap-6">
        {PEOPLE.map((p, i) => (
          <li key={p.name} className={p.tier === 'Executive' ? 'lg:col-span-6' : 'lg:col-span-3'}>
            <Component person={p} refDes={`U${i + 1}`} large={p.tier === 'Executive'} />
          </li>
        ))}
        <li className="lg:col-span-3">
          <Footprint onJoinClick={onJoinClick} />
        </li>
      </ul>
    </div>
  )
}

/** A member as a part on the board. Leans toward the pointer, with a glare that follows it. */
function Component({ person, refDes, large }: { person: Person; refDes: string; large: boolean }) {
  const reduced = useReducedMotion()
  const px = useMotionValue(0.5)
  const py = useMotionValue(0.5)
  const rx = useSpring(useTransform(py, [0, 1], [7, -7]), { stiffness: 180, damping: 20 })
  const ry = useSpring(useTransform(px, [0, 1], [-9, 9]), { stiffness: 180, damping: 20 })
  const gx = useTransform(px, v => `${v * 100}%`)
  const gy = useTransform(py, v => `${v * 100}%`)
  const glare = useMotionTemplate`radial-gradient(circle at ${gx} ${gy}, rgba(255,255,255,0.16), transparent 50%)`
  const led = person.tier === 'Executive' ? 'var(--primary)' : 'var(--accent)'

  return (
    <div
      className="[perspective:1000px] h-full"
      onPointerMove={e => {
        if (reduced || e.pointerType !== 'mouse') return
        const r = e.currentTarget.getBoundingClientRect()
        px.set((e.clientX - r.left) / r.width)
        py.set((e.clientY - r.top) / r.height)
      }}
      onPointerLeave={() => {
        px.set(0.5)
        py.set(0.5)
      }}
    >
      <motion.article
        style={{ rotateX: rx, rotateY: ry, transformStyle: 'preserve-3d' }}
        className={`group relative h-full border border-fg/25 bg-card hover:border-primary/70 transition-colors ${
          large ? 'flex flex-col md:flex-row' : ''
        }`}
      >
        {/* Photos are small crops, so large cards sit them beside the text instead of stretching them */}
        <div
          className={`relative overflow-hidden aspect-square shrink-0 ${
            large ? 'border-b md:border-b-0 md:border-r border-fg/25 md:w-[56%]' : 'border-b border-fg/25'
          }`}
        >
          <img
            src={person.photo}
            alt={`${person.name}, ${person.role}`}
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
          />
          <span className="absolute top-3 left-3 font-mono text-[11px] px-1.5 py-0.5 bg-bg/85 text-fg">{refDes}</span>
        </div>
        <div className={`p-5 md:p-6 ${large ? 'flex flex-col justify-end' : ''}`}>
          <p className="flex items-center gap-2 text-sm text-muted-fg">
            <span className="w-2 h-2" style={{ background: led }} aria-hidden="true" />
            {person.role}
          </p>
          <h2 className={`wide font-bold leading-tight mt-2 ${large ? 'text-3xl md:text-4xl' : 'text-xl'}`}>{person.name}</h2>
        </div>
        <motion.div className="absolute inset-0 pointer-events-none mix-blend-overlay" style={{ background: glare }} aria-hidden="true" />
      </motion.article>
    </div>
  )
}

/** The unpopulated footprint: the next member's place on the board */
function Footprint({ onJoinClick }: { onJoinClick?: () => void }) {
  return (
    <div className="h-full flex flex-col border border-fg/25">
      <div className="relative aspect-square border-b border-fg/25 m-0 flex items-center justify-center">
        <div className="absolute inset-5 border-2 border-dashed border-fg/30" aria-hidden="true" />
        {['top-[14px] left-[14px]', 'top-[14px] right-[14px]', 'bottom-[14px] left-[14px]', 'bottom-[14px] right-[14px]'].map(pos => (
          <span key={pos} className={`absolute ${pos} w-3 h-3 bg-primary`} aria-hidden="true" />
        ))}
        <span className="absolute top-3 left-3 font-mono text-[11px] px-1.5 py-0.5 bg-bg/85 text-fg">U6</span>
        <p className="relative text-center px-9">
          <span className="block wide font-bold text-2xl">Your footprint</span>
          <span className="block text-sm text-muted-fg mt-1">DNP: do not populate, yet</span>
          <span className="block text-sm text-fg/85 mt-4 leading-relaxed">
            Every lead here started as a member. Apply, pick a domain, and put your name on the board.
          </span>
        </p>
      </div>
      <div className="p-5 md:p-6 flex-1 flex items-end">
        <button
          data-magnetic
          onClick={onJoinClick}
          className="h-11 px-5 bg-primary text-bg font-semibold hover:brightness-110 transition-[filter] cursor-pointer"
        >
          Join OpenCode
        </button>
      </div>
    </div>
  )
}
