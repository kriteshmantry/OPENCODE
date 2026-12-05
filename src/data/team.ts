/** The 2026–27 executive body, in order of seniority, from the club's announcement */

export const TERM = '2026–27'

export interface Member {
  name: string
  /** How the name breaks across lines on the poster */
  lines: string[]
  role: string
  photo: string
}

const photo = (file: string) => `${import.meta.env.BASE_URL}team/${file}`

export const TEAM: Member[] = [
  { name: 'Abhijeet Biswal', lines: ['Abhijeet', 'Biswal'], role: 'President', photo: photo('abhijeet-biswal.avif') },
  { name: 'Manikanta', lines: ['Manikanta'], role: 'Vice President', photo: photo('manikanta.avif') },
  { name: 'Krish Agarwal', lines: ['Krish', 'Agarwal'], role: 'Tech Lead', photo: photo('krish-agarwal.avif') },
  { name: 'Aishwary Jhunjhunwala', lines: ['Aishwary', 'Jhunjhunwala'], role: 'Secretary', photo: photo('aishwary-jhunjhunwala.avif') },
  { name: 'Vani Mittal', lines: ['Vani', 'Mittal'], role: 'Design Lead', photo: photo('vani-mittal.avif') },
]
