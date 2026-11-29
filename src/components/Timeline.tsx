import { motion, useReducedMotion } from 'framer-motion'
import { DatasheetBlock, SectionTitle } from './board/Datasheet'

const REVISIONS = [
  { year: '2019', title: 'Club founded', body: 'Seven students, one whiteboard, and too much caffeine. NullSec started as a CTF study group meeting in a server closet.' },
  { year: '2020', title: 'First CTF victory', body: 'Placed first in PicoCTF 2020 out of 6,000+ teams. Our first flag: understanding what we were really capable of.' },
  { year: '2021', title: '50 members, first workshop series', body: 'Launched the 12-week "Intro to Offensive Security" curriculum, now used by five other university clubs.' },
  { year: '2022', title: 'Industry partnerships', body: 'Signed research agreements with CrowdStrike and a regional CERT. Members gained access to real incident data for research.' },
  { year: '2023', title: 'National CTF champions', body: 'Won CSAW CTF 2023, ahead of 1,200 teams. Three members submitted CVEs before turning 21.' },
  { year: '2024', title: '12 open-source tools', body: 'Released VulnScan, BruteForge and ten more tools with 4k+ combined GitHub stars. All MIT licensed.' },
  { year: '2025', title: '200+ members worldwide', body: 'Chapters launched in Berlin, Singapore and São Paulo. The remote mentorship programme graduates 40 members per cohort.' },
  { year: '2026', title: 'BreakIn conference', body: 'Our first annual security conference: 800 attendees, 24 talks, 6 workshops, and one very competitive CTF.' },
]

export default function Timeline() {
  const reduced = useReducedMotion()

  return (
    <div id="timeline" className="max-w-7xl mx-auto px-5 md:px-8">
      <DatasheetBlock name="Revision history">
        <SectionTitle>Seven years of breaking things.</SectionTitle>
        <p className="text-muted-fg mt-5 max-w-2xl leading-relaxed">
          Every board has a revision history. Ours started in a server closet.
        </p>

        <motion.ol
          className="mt-10 border-t border-fg/40"
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.15 }}
          variants={{ hidden: {}, show: { transition: { staggerChildren: reduced ? 0 : 0.07 } } }}
        >
          <li className="hidden md:grid grid-cols-[5rem_7rem_1fr] gap-6 py-3 text-sm text-muted-fg border-b border-borderc" aria-hidden="true">
            <span>Revision</span>
            <span>Year</span>
            <span>Change</span>
          </li>
          {REVISIONS.map((r, i) => (
            <motion.li
              key={r.year}
              variants={
                reduced
                  ? undefined
                  : { hidden: { opacity: 0, x: -16 }, show: { opacity: 1, x: 0, transition: { duration: 0.45, ease: [0.2, 0.8, 0.2, 1] } } }
              }
              className="group relative grid grid-cols-[3.5rem_1fr] md:grid-cols-[5rem_7rem_1fr] gap-x-6 gap-y-1 py-6 border-b border-borderc hover:bg-card transition-colors"
            >
              <span className="absolute left-0 top-0 bottom-0 w-[3px] bg-primary origin-top scale-y-0 group-hover:scale-y-100 transition-transform duration-300" aria-hidden="true" />
              <span className="pl-4 font-mono text-[13px] text-muted-fg pt-2">
                <span className="sr-only">Revision </span>
                {String.fromCharCode(65 + i)}
              </span>
              <span className="wide font-bold text-2xl md:text-3xl tabular text-fg group-hover:text-primary transition-colors">
                {r.year}
              </span>
              <div className="col-start-2 md:col-start-auto max-w-2xl">
                <h3 className="font-semibold text-lg">{r.title}</h3>
                <p className="text-muted-fg mt-1 leading-relaxed">{r.body}</p>
              </div>
            </motion.li>
          ))}
        </motion.ol>
      </DatasheetBlock>
    </div>
  )
}
