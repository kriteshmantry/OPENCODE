import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useInView } from 'framer-motion'
import { useNavigate } from 'react-router-dom'

export const ORG_URL = 'https://github.com/OpencodeNIT-R'

interface Props {
  onOpenSecurityModal: () => void
  onOpenTerminal: () => void
  onOpenSearch: () => void
  onJoinClick: () => void
}

const ROUTES: Record<string, string> = {
  '~': '/',
  '/': '/',
  home: '/',
  about: '/#about',
  domains: '/domains',
  events: '/events',
  team: '/team',
  github: '/github',
}

const COMMANDS = ['help', 'ls', 'cd', 'join', 'whoami', 'github', 'security', 'palette', 'terminal', 'date', 'echo', 'clear', 'sudo', 'flag', 'exit']

type Line = { kind: 'in' | 'out'; text: ReactNode; tone?: 'ok' | 'err' | 'dim' | 'accent' }

/**
 * The board's serial console: a small working shell. Commands move around
 * the site and open the same dialogs as the rest of the UI; Tab completes,
 * the arrow keys walk history and Ctrl+L clears.
 */
export default function UartConsole({ onOpenSecurityModal, onOpenTerminal, onOpenSearch, onJoinClick }: Props) {
  const navigate = useNavigate()
  const [lines, setLines] = useState<Line[]>([
    { kind: 'out', text: 'OpenCode board console, firmware 2026.27', tone: 'dim' },
    { kind: 'out', text: <>Type <span className="text-primary">help</span> to list commands.</>, tone: 'dim' },
  ])
  const [input, setInput] = useState('')
  const [history, setHistory] = useState<string[]>([])
  const [hIdx, setHIdx] = useState(-1)
  const inputRef = useRef<HTMLInputElement>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const boxRef = useRef<HTMLDivElement>(null)
  const inView = useInView(boxRef, { once: true, amount: 0.6 })
  const demoed = useRef(false)

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight })
  }, [lines])

  // The first time the console is seen it types `whoami` itself, to show it is live
  useEffect(() => {
    if (!inView || demoed.current) return
    demoed.current = true
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const cmd = 'whoami'
    let i = 0
    const id = setInterval(() => {
      i++
      setInput(cmd.slice(0, i))
      if (i === cmd.length) {
        clearInterval(id)
        setTimeout(() => {
          run(cmd)
          setInput('')
        }, 350)
      }
    }, 110)
    return () => clearInterval(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inView])

  const print = (...out: Line[]) => setLines(prev => [...prev, ...out])
  const o = (text: ReactNode, tone?: Line['tone']): Line => ({ kind: 'out', text, tone })

  function run(raw: string) {
    const cmdline = raw.trim()
    const entry: Line = { kind: 'in', text: cmdline }
    if (!cmdline) return print(entry)
    const [cmd, ...args] = cmdline.split(/\s+/)
    const arg = args.join(' ')

    switch (cmd) {
      case 'help':
        return print(
          entry,
          o('Available commands:', 'dim'),
          o('  ls, cd <page>, join, whoami, github, security'),
          o('  palette, terminal, date, echo <text>, clear, sudo'),
        )
      case 'ls':
        return print(entry, o('about/  domains/  events/  team/  github/', 'accent'))
      case 'cd': {
        const key = (arg || '~').replace(/^\.?\/+/, '').replace(/\/$/, '') || '~'
        const to = ROUTES[key]
        if (!to) return print(entry, o(`cd: no such page: ${arg}. Try ls.`, 'err'))
        print(entry, o(`Opening ${to}`, 'ok'))
        return navigate(to)
      }
      case 'join':
        print(entry, o('Opening the application form', 'ok'))
        return onJoinClick()
      case 'whoami':
        return print(entry, o('guest, a future contributor. Run join to change that.', 'accent'))
      case 'github':
        print(entry, o(`Opening ${ORG_URL}`, 'ok'))
        window.open(ORG_URL, '_blank', 'noopener,noreferrer')
        return
      case 'security':
        print(entry, o('Opening security.txt', 'ok'))
        return onOpenSecurityModal()
      case 'palette':
        print(entry, o('Opening search', 'ok'))
        return onOpenSearch()
      case 'terminal':
        print(entry, o('Opening the full terminal', 'ok'))
        return onOpenTerminal()
      case 'date':
        return print(entry, o(new Date().toString()))
      case 'echo':
        return print(entry, o(arg))
      case 'clear':
        return setLines([])
      case 'sudo':
        return print(
          entry,
          o('[sudo] password for guest: ********', 'dim'),
          o('guest is not in the sudoers file. This incident will be reported.', 'err'),
        )
      case 'flag':
        return print(entry, o('Flags are earned, not printed. The browser console might know more.', 'dim'))
      case 'exit':
        return print(entry, o('There is no exit. Only commits.', 'accent'))
      default:
        return print(entry, o(`${cmd}: command not found. Type help for the list.`, 'err'))
    }
  }

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      run(input)
      if (input.trim()) setHistory(h => [input, ...h])
      setHIdx(-1)
      setInput('')
    } else if (e.key === 'Tab') {
      e.preventDefault()
      const [head, ...rest] = input.split(' ')
      if (rest.length === 0) {
        const match = COMMANDS.filter(c => c.startsWith(head))
        if (match.length === 1) setInput(match[0] + ' ')
        else if (match.length > 1) print({ kind: 'in', text: input }, o(match.join('  '), 'dim'))
      } else if (head === 'cd') {
        const match = Object.keys(ROUTES).filter(r => r.startsWith(rest.join(' ')) && /^[a-z]/.test(r))
        if (match.length === 1) setInput(`cd ${match[0]}`)
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      const next = Math.min(hIdx + 1, history.length - 1)
      if (history[next] !== undefined) {
        setHIdx(next)
        setInput(history[next])
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      const next = hIdx - 1
      setHIdx(next)
      setInput(next >= 0 ? history[next] : '')
    } else if (e.key === 'l' && e.ctrlKey) {
      e.preventDefault()
      setLines([])
    }
  }

  const toneCls = (tone?: Line['tone']) =>
    tone === 'ok'
      ? 'text-primary'
      : tone === 'err'
        ? 'text-accent'
        : tone === 'dim'
          ? 'text-muted-fg'
          : tone === 'accent'
            ? 'text-fg'
            : 'text-fg/90'

  return (
    <div ref={boxRef} onClick={() => inputRef.current?.focus()} className="border border-borderc cursor-text">
      <div className="flex items-center justify-between px-4 h-10 border-b border-borderc bg-card text-[12px]">
        <span className="flex items-center gap-2 font-mono text-fg">
          <span className="w-2 h-2 bg-primary" aria-hidden="true" />
          UART0
        </span>
        <span className="text-muted-fg">115200 baud, 8N1</span>
      </div>

      <div
        ref={scrollRef}
        data-lenis-prevent
        className="h-60 overflow-y-auto px-4 py-3 font-mono text-[12.5px] leading-6"
        style={{ background: 'var(--epoxy)' }}
      >
        {lines.map((l, i) =>
          l.kind === 'in' ? (
            <div key={i} className="break-all">
              <span className="text-primary">guest@opencode</span>
              <span className="text-muted-fg">:~$ </span>
              <span className="text-fg">{l.text}</span>
            </div>
          ) : (
            <div key={i} className={`whitespace-pre-wrap break-words ${toneCls(l.tone)}`}>
              {l.text}
            </div>
          ),
        )}

        <label className="flex items-center">
          <span className="text-primary">guest@opencode</span>
          <span className="text-muted-fg">:~$&nbsp;</span>
          <span className="relative flex-1">
            <input
              ref={inputRef}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={onKeyDown}
              spellCheck={false}
              autoComplete="off"
              autoCapitalize="off"
              aria-label="Board console command"
              className="peer w-full bg-transparent outline-none text-fg caret-transparent"
            />
            <span
              className="pointer-events-none absolute left-0 top-0 whitespace-pre text-transparent opacity-40 peer-focus:opacity-100"
              aria-hidden="true"
            >
              {input}
              <span className="cursor-blink inline-block w-[0.6em] h-[1.1em] align-middle bg-primary" />
            </span>
          </span>
        </label>
      </div>
    </div>
  )
}
