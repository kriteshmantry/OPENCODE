/**
 * Events OpenCode has run, newest first. Facts come from each event's poster.
 * Times are India Standard Time.
 */

export type EventId = 'hackinnovision-2026' | 'hacknitr-7' | 'openchase-2024'

export interface ClubEvent {
  id: EventId
  title: string
  kind: 'Hackathon' | 'Treasure hunt'
  /** The fest or series it was part of */
  partOf?: string
  start: string
  end: string
  /** As people would say it */
  when: string
  where?: string
  format: string
  prizes?: string
  /** Who ran it with us */
  with: string[]
  tagline?: string
  summary: string
  /** Taken from the poster */
  color: string
  /** Registration link, while it is open */
  register?: string
}

export const EVENTS: ClubEvent[] = [
  {
    id: 'hackinnovision-2026',
    title: 'HackInnovision',
    kind: 'Hackathon',
    partOf: 'Innovision 2026',
    start: '2026-11-14T00:00:00+05:30',
    end: '2026-11-14T12:00:00+05:30',
    when: '14 Nov 2026, midnight to noon',
    format: '12-hour hackathon, overnight',
    with: ['the Technical Society of the Student Activity Centre', 'Google Developer Groups on Campus NIT Rourkela'],
    summary:
      'A 12-hour hackathon at Innovision 2026, the techno-management fest of NIT Rourkela. Teams built through the night, from midnight to noon. Registration closed on 7 November.',
    color: '#c3a6ee',
  },
  {
    id: 'hacknitr-7',
    title: 'HackNITR 7.0',
    kind: 'Hackathon',
    start: '2026-01-03T00:00:00+05:30',
    end: '2026-01-04T23:59:00+05:30',
    when: '3–4 Jan 2026',
    where: 'NIT Rourkela',
    format: 'Student-run hackathon, over two days',
    with: ['Google Developer Groups on Campus NIT Rourkela', 'the Student Activity Centre'],
    tagline: 'May the hack be with you',
    summary:
      'The seventh edition of HackNITR, the student-run hackathon at NIT Rourkela. Xori, the HackNITR robot, counted the days down with everyone.',
    color: '#f0604f',
  },
  {
    id: 'openchase-2024',
    title: 'OpenChase',
    kind: 'Treasure hunt',
    partOf: 'Innovision 2K24',
    start: '2024-11-10T09:00:00+05:30',
    end: '2024-11-10T23:59:00+05:30',
    when: 'Sunday 10 Nov 2024, from 9 AM',
    where: 'LA 104',
    format: 'Hybrid treasure hunt',
    prizes: 'Worth up to ₹3,000',
    with: ['Google Developer Groups on Campus NIT Rourkela'],
    summary: 'A hybrid treasure hunt at Innovision 2K24, run by OpenCode with Google Developer Groups on Campus NIT Rourkela.',
    color: '#6b97ff',
  },
]

export type EventState = 'upcoming' | 'live' | 'past'
export function stateOf(e: ClubEvent, now = Date.now()): EventState {
  if (now > Date.parse(e.end)) return 'past'
  if (now >= Date.parse(e.start)) return 'live'
  return 'upcoming'
}
