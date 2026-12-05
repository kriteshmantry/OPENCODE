import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import {
  motion,
  useAnimationFrame,
  useInView,
  useMotionTemplate,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'framer-motion'

/**
 * OpenChase was a treasure hunt, and its poster a magnifying glass over a
 * screen of code. Move the glass over the code: eight letters hidden in it
 * light up only under the lens. Find all eight to spell the answer.
 */

// § marks the next character as a hidden letter
const CODE = [
  '// openchase, innovision 2k24, hybrid hunt',
  "import { clues, teams } from './trail'",
  "const start = new Date('2024-11-10T09:00')",
  "const room = 'LA 104'",
  '',
  'export async function hunt(team) {',
  '  f§or (const clue of clues.trail) {',
  '    const hint = decode(clue.ci§pher, team.key)',
  '    if (!hint.solved) return team.r§etry()',
  '    team.score += clue.poi§nts',
  '    team.next = hint.lo§cation',
  '  }',
  "  return team.f§ound ? 'treasure' : hunt(team)",
  '}',
  '',
  'function §decode(text, key) {',
  '  return [...text].map((c, i) =>',
  "    shift(c, key[i % key.l§ength])).join('')",
  '}',
  '',
  '// the next clue is closer than it looks',
  'export const prize = 3000',
  "export const host = 'opencode x gdg'",
]
const ANSWER = 'OPENCODE'

type Seg = { text: string; hidden?: number }
function parse(lines: string[]) {
  let k = 0
  return lines.map(line => {
    const segs: Seg[] = []
    let buf = ''
    for (let i = 0; i < line.length; i++) {
      if (line[i] === '§' && i + 1 < line.length) {
        if (buf) segs.push({ text: buf })
        buf = ''
        segs.push({ text: line[i + 1], hidden: k++ })
        i++
      } else buf += line[i]
    }
    if (buf || !segs.length) segs.push({ text: buf })
    return segs
  })
}

const R = 62 // lens radius on screen, px
const ZOOM = 1.75

export default function ClueLens({ color }: { color: string }) {
  const lines = useMemo(() => parse(CODE), [])
  const box = useRef<HTMLDivElement>(null)
  const marks = useRef<(HTMLSpanElement | null)[]>([])
  const centres = useRef<{ x: number; y: number }[]>([])
  const reduced = useReducedMotion()
  const inView = useInView(box, { amount: 0.3 })
  const [found, setFound] = useState<boolean[]>(() => Array(ANSWER.length).fill(false))
  const user = useRef(false)
  const idle = useRef(0)

  const x = useMotionValue(150)
  const y = useMotionValue(170)
  const sx = useSpring(x, { stiffness: 380, damping: 34, mass: 0.5 })
  const sy = useSpring(y, { stiffness: 380, damping: 34, mass: 0.5 })
  const clip = useMotionTemplate`circle(${R / ZOOM}px at ${sx}px ${sy}px)`
  const origin = useMotionTemplate`${sx}px ${sy}px`
  const rimX = useTransform(sx, v => v - R)
  const rimY = useTransform(sy, v => v - R)

  // Where each hidden letter sits, for telling when the lens is over it
  useLayoutEffect(() => {
    const measure = () => {
      const b = box.current?.getBoundingClientRect()
      if (!b) return
      centres.current = marks.current.map(m => {
        const r = m?.getBoundingClientRect()
        return r ? { x: r.left - b.left + r.width / 2, y: r.top - b.top + r.height / 2 } : { x: -999, y: -999 }
      })
    }
    measure()
    const ro = new ResizeObserver(measure)
    if (box.current) ro.observe(box.current)
    document.fonts?.ready.then(measure)
    return () => ro.disconnect()
  }, [])

  const check = useCallback(() => {
    if (!user.current) return
    const cx = sx.get()
    const cy = sy.get()
    centres.current.forEach((c, i) => {
      if (Math.hypot(c.x - cx, c.y - cy) < R * 0.6) setFound(f => (f[i] ? f : f.map((v, j) => v || j === i)))
    })
  }, [sx, sy])
  useMotionValueEvent(sx, 'change', check)
  useMotionValueEvent(sy, 'change', check)

  // Until someone takes the glass, it drifts over the code on its own
  useAnimationFrame(t => {
    if (reduced || !inView || user.current) return
    const b = box.current
    if (!b) return
    const w = b.clientWidth
    const h = b.clientHeight
    x.set(w * (0.5 + 0.3 * Math.sin(t / 2300)))
    y.set(h * (0.48 + 0.3 * Math.sin(t / 1700 + 1.2)))
  })

  const take = (cx: number, cy: number) => {
    const b = box.current?.getBoundingClientRect()
    if (!b) return
    user.current = true
    window.clearTimeout(idle.current)
    x.set(Math.min(b.width, Math.max(0, cx - b.left)))
    y.set(Math.min(b.height, Math.max(0, cy - b.top)))
  }
  const release = () => {
    window.clearTimeout(idle.current)
    idle.current = window.setTimeout(() => (user.current = false), 2500)
  }
  useEffect(() => () => window.clearTimeout(idle.current), [])

  const onKey = (e: React.KeyboardEvent) => {
    const step = e.shiftKey ? 40 : 16
    const d: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }
    const v = d[e.key]
    if (!v || !box.current) return
    e.preventDefault()
    user.current = true
    window.clearTimeout(idle.current)
    x.set(Math.min(box.current.clientWidth, Math.max(0, x.get() + v[0])))
    y.set(Math.min(box.current.clientHeight, Math.max(0, y.get() + v[1])))
  }

  const count = found.filter(Boolean).length
  const solved = count === ANSWER.length

  const codeBlock = (lens: boolean) => (
    <pre
      className="absolute inset-0 m-0 px-5 py-4 text-[10.5px] sm:text-[11.5px] leading-[1.75] whitespace-pre overflow-hidden"
      style={{ fontFamily: 'var(--font-mono)' }}
      aria-hidden="true"
    >
      {lines.map((segs, li) => (
        <div key={li}>
          {segs.map((s, si) =>
            s.hidden === undefined ? (
              <span key={si} style={{ color: lens ? 'rgba(244,239,228,0.78)' : 'rgba(244,239,228,0.2)' }}>
                {s.text || ' '}
              </span>
            ) : (
              <span
                key={si}
                ref={lens ? undefined : el => void (marks.current[s.hidden!] = el)}
                style={
                  lens
                    ? { color: '#e9bc52', fontWeight: 800, textShadow: '0 0 8px rgba(233,188,82,0.8)' }
                    : { color: found[s.hidden] ? 'rgba(233,188,82,0.75)' : 'rgba(244,239,228,0.2)' }
                }
              >
                {lens ? s.text.toUpperCase() : s.text}
              </span>
            ),
          )}
        </div>
      ))}
    </pre>
  )

  return (
    <div>
      <div
        ref={box}
        tabIndex={0}
        onPointerMove={e => e.pointerType === 'mouse' && take(e.clientX, e.clientY)}
        onPointerDown={e => take(e.clientX, e.clientY)}
        onPointerLeave={release}
        onPointerUp={e => e.pointerType !== 'mouse' && release()}
        onKeyDown={onKey}
        onBlur={release}
        className="relative aspect-square border border-borderc overflow-hidden cursor-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        style={{ background: `radial-gradient(120% 90% at 50% 0%, ${color}22, transparent 60%), var(--epoxy)` }}
        aria-label="Treasure hunt: move the magnifying glass over the code with the pointer or the arrow keys to find the hidden letters"
      >
        {codeBlock(false)}

        {/* The same code, magnified, seen only through the lens */}
        <motion.div
          className="absolute inset-0 pointer-events-none"
          style={{ clipPath: clip, WebkitClipPath: clip, scale: ZOOM, transformOrigin: origin, background: '#0c0f1a' }}
        >
          {codeBlock(true)}
        </motion.div>

        {/* Rim and handle */}
        <motion.div className="absolute left-0 top-0 pointer-events-none" style={{ x: rimX, y: rimY, width: R * 2, height: R * 2 }}>
          <div
            className="absolute inset-0 rounded-full"
            style={{
              border: '5px solid #d9d4ca',
              boxShadow: '0 0 0 1px rgba(0,0,0,0.6), inset 0 0 0 1px rgba(0,0,0,0.5), 0 10px 30px rgba(0,0,0,0.55)',
              background: 'radial-gradient(circle at 32% 28%, rgba(255,255,255,0.16), transparent 42%)',
            }}
          />
          <div
            className="absolute left-1/2 top-1/2 w-3 h-16 bg-[#2b2830] border border-[#6f6a78]"
            style={{ transformOrigin: 'top center', transform: `translateX(-50%) rotate(-45deg) translateY(${R + 1}px)` }}
          />
        </motion.div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 mt-3 text-[13px] text-muted-fg">
        <span aria-live="polite">{solved ? 'Solved. The treasure was the club all along.' : `Letters found: ${count} of ${ANSWER.length}`}</span>
        <span className="flex gap-1" aria-hidden="true">
          {ANSWER.split('').map((ch, i) => (
            <span
              key={i}
              className="w-5 h-6 flex items-center justify-center border text-[12px] font-bold transition-colors"
              style={{
                borderColor: found[i] ? '#e9bc52' : 'var(--border)',
                color: found[i] ? '#e9bc52' : 'transparent',
                background: solved ? 'rgba(233,188,82,0.12)' : 'transparent',
              }}
            >
              {ch}
            </span>
          ))}
        </span>
      </div>
    </div>
  )
}
