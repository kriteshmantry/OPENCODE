import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import OpenCodeLogo from './OpenCodeLogo'

interface Props {
  onComplete: () => void
}

// Supply rails come up one after another, as on a real board
const RAILS = [
  { name: '3V3', volts: 3.3 },
  { name: '5V0', volts: 5.0 },
  { name: 'VCORE', volts: 1.1 },
]
const RAIL_MS = 380

export default function LoadingScreen({ onComplete }: Props) {
  const [t, setT] = useState(0)
  const done = useRef(false)

  const finish = () => {
    if (done.current) return
    done.current = true
    onComplete()
  }

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const total = RAILS.length * RAIL_MS
    if (reduced) {
      setT(total)
      const id = setTimeout(finish, 250)
      return () => clearTimeout(id)
    }
    const start = performance.now()
    let raf = 0
    const tick = (now: number) => {
      const elapsed = now - start
      setT(Math.min(elapsed, total))
      if (elapsed < total + 420) raf = requestAnimationFrame(tick)
      else finish()
    }
    raf = requestAnimationFrame(tick)

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === 'Escape' || e.key === ' ') finish()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('keydown', onKey)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const ready = t >= RAILS.length * RAIL_MS

  return (
    <motion.div
      className="fixed inset-0 z-[100] bg-bg via-field flex items-center justify-center px-6 cursor-pointer"
      exit={{ opacity: 0, transition: { duration: 0.45 } }}
      onClick={finish}
      role="status"
      aria-label="Loading OpenCode"
    >
      <div className="w-full max-w-sm">
        <div className="flex items-center gap-3 mb-10">
          <span className="w-10 h-10 border border-primary/60 p-1.5">
            <OpenCodeLogo showText={false} className="w-full h-full" />
          </span>
          <span className="wide font-bold text-2xl tracking-tight">OpenCode</span>
        </div>

        <ul className="space-y-4">
          {RAILS.map((rail, i) => {
            const p = Math.max(0, Math.min(1, (t - i * RAIL_MS) / RAIL_MS))
            return (
              <li key={rail.name} className="grid grid-cols-[4.5rem_1fr_4rem] items-center gap-3">
                <span className="font-mono text-[11px] text-muted-fg">{rail.name}</span>
                <span className="h-[3px] bg-trace">
                  <span className="block h-full bg-primary origin-left" style={{ transform: `scaleX(${p})` }} />
                </span>
                <span className={`text-right tabular text-sm ${p === 1 ? 'text-fg' : 'text-muted-fg'}`}>
                  {(rail.volts * p).toFixed(2)} V
                </span>
              </li>
            )
          })}
        </ul>

        <p className="mt-8 text-sm text-muted-fg flex items-center gap-2" aria-live="polite">
          <span className={`w-2 h-2 ${ready ? 'bg-primary' : 'bg-accent cursor-blink'}`} />
          {ready ? 'Board ready' : 'Powering up the board'}
        </p>
      </div>
    </motion.div>
  )
}
