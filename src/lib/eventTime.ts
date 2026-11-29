const MONTHS: Record<string, number> = {
  Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5, Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11,
}

const clock = (s: string | undefined) => {
  const t = s?.match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i)
  if (!t) return null
  return { h: (Number(t[1]) % 12) + (t[3].toUpperCase() === 'PM' ? 12 : 0), m: Number(t[2]) }
}

/**
 * Start and end of an event from display strings such as
 * ("Oct 22, 2026", "5:30 PM – 8:30 PM") or ("Nov 1–3, 2026", "72 hours").
 * Events without a clock time run for the whole of their last day.
 */
export function parseEventWindow(date: string, time: string): { start: Date; end: Date } | null {
  const d = date.match(/([A-Z][a-z]{2})\s+(\d{1,2})(?:\s*[–-]\s*(\d{1,2}))?,\s*(\d{4})/)
  if (!d || MONTHS[d[1]] === undefined) return null
  const month = MONTHS[d[1]]
  const year = Number(d[4])
  const firstDay = Number(d[2])
  const lastDay = d[3] ? Number(d[3]) : firstDay

  const [from, to] = time.split(/[–-]/)
  const startClock = clock(from)
  const endClock = clock(to)

  const start = new Date(year, month, firstDay, startClock?.h ?? 0, startClock?.m ?? 0)
  const end = endClock
    ? new Date(year, month, lastDay, endClock.h, endClock.m)
    : new Date(year, month, lastDay, 23, 59)
  return { start, end }
}
