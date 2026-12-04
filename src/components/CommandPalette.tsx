import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { MASKS, type Mask } from '../theme'
import { DOMAINS } from '../data/domains'

export interface PaletteItem {
  id: string
  title: string
  category: 'Navigation' | 'Projects' | 'Events' | 'Resources' | 'Actions'
  subtitle?: string
  shortcut?: string
  action: () => void
}

interface Props {
  isOpen: boolean
  onClose: () => void
  onOpenJoinModal: () => void
  onOpenSubmitProjectModal: () => void
  onOpenTerminal: () => void
  onOpenSecurityModal: () => void
  onToggleTheme: () => void
  currentTheme?: Mask
}

export default function CommandPalette({
  isOpen,
  onClose,
  onOpenJoinModal,
  onOpenSubmitProjectModal,
  onOpenTerminal,
  onOpenSecurityModal,
  onToggleTheme,
  currentTheme = 'purple',
}: Props) {
  const [query, setQuery] = useState('')
  const [selectedIndex, setSelectedIndex] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const navigate = useNavigate()

  const ITEMS: PaletteItem[] = [
    // Actions
    {
      id: 'act-join',
      title: 'Apply for Club Membership ($ join --apply)',
      category: 'Actions',
      subtitle: 'Submit candidate recruitment application for NIT Rourkela chapter',
      shortcut: '↵',
      action: () => {
        onClose()
        onOpenJoinModal()
      },
    },
    {
      id: 'act-submit-proj',
      title: 'Submit an Open Source Project',
      category: 'Actions',
      subtitle: 'Add tool/project to OpenCode repository catalog',
      action: () => {
        onClose()
        onOpenSubmitProjectModal()
      },
    },
    {
      id: 'act-term',
      title: 'Launch Interactive Club Terminal',
      category: 'Actions',
      subtitle: 'Run hacker-console commands, CTF flags, and diagnostics',
      shortcut: '↑↑↓↓←→←→BA',
      action: () => {
        onClose()
        onOpenTerminal()
      },
    },
    {
      id: 'act-sec',
      title: 'Responsible Disclosure & security.txt Policy',
      category: 'Actions',
      subtitle: 'RFC 9116 security policy, PGP keys, and vulnerability reporting',
      action: () => {
        onClose()
        onOpenSecurityModal()
      },
    },
    {
      id: 'act-theme',
      title: `Switch to the ${currentTheme === 'purple' ? 'black' : 'purple'} solder mask`,
      category: 'Actions',
      subtitle: `The board is printed on ${MASKS[currentTheme].label.toLowerCase()} right now`,
      shortcut: 'Theme',
      action: () => {
        onToggleTheme()
      },
    },

    // Navigation
    {
      id: 'nav-home',
      title: 'Go to Overview & Home',
      category: 'Navigation',
      subtitle: 'Club story, mission, timeline, and CTF hub',
      action: () => {
        onClose()
        navigate('/')
      },
    },
    {
      id: 'nav-domains',
      title: 'Go to Specialization Domains Tab',
      category: 'Navigation',
      subtitle: 'AI/ML, cybersecurity, web development and open source roadmaps',
      action: () => {
        onClose()
        navigate('/domains')
      },
    },
    ...DOMAINS.map(
      (d): PaletteItem => ({
        id: `domain-${d.id}`,
        title: `${d.name} roadmap`,
        category: 'Navigation',
        subtitle: d.line,
        action: () => {
          onClose()
          navigate(`/domains?d=${d.id}`)
        },
      }),
    ),
    {
      id: 'nav-events',
      title: 'Go to Events & Workshops Tab',
      category: 'Navigation',
      subtitle: 'Reverse Engineering 101, OpenHack, Linux Kernel Talks',
      action: () => {
        onClose()
        navigate('/events')
      },
    },
    {
      id: 'nav-team',
      title: 'Go to Core Team Tab',
      category: 'Navigation',
      subtitle: '2026–27 executive body',
      action: () => {
        onClose()
        navigate('/team')
      },
    },
    {
      id: 'nav-github',
      title: 'Go to GitHub Page',
      category: 'Navigation',
      subtitle: 'OpenCode & NullSec repositories, contributions, and tools',
      action: () => {
        onClose()
        navigate('/github')
      },
    },
  ]

  const filtered = ITEMS.filter(item => {
    const q = query.toLowerCase().trim()
    if (!q) return true
    return (
      item.title.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q) ||
      (item.subtitle && item.subtitle.toLowerCase().includes(q))
    )
  })

  const itemRefs = useRef<(HTMLButtonElement | null)[]>([])

  useEffect(() => {
    if (isOpen) {
      setQuery('')
      setSelectedIndex(0)
      setTimeout(() => inputRef.current?.focus(), 50)
    }
  }, [isOpen])

  // Automatically scroll selected item into view during keyboard navigation
  useEffect(() => {
    itemRefs.current[selectedIndex]?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [selectedIndex])

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setSelectedIndex(i => (i + 1) % (filtered.length || 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setSelectedIndex(i => (i - 1 + filtered.length) % (filtered.length || 1))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (filtered[selectedIndex]) {
        filtered[selectedIndex].action()
      }
    } else if (e.key === 'Escape') {
      e.preventDefault()
      onClose()
    }
  }

  if (!isOpen) return null

  return (
    <AnimatePresence>
      <div
        data-lenis-prevent
        onClick={e => {
          if (e.target === e.currentTarget) onClose()
        }}
        className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4 bg-black/75 backdrop-blur-md"
      >
        <motion.div
          data-lenis-prevent
          initial={{ opacity: 0, scale: 0.96, y: -10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: -10 }}
          transition={{ duration: 0.15 }}
          className="w-full max-w-2xl bg-card border border-borderc rounded-sm shadow-2xl overflow-hidden font-mono"
        >
          {/* Input Header */}
          <div className="flex items-center px-4 py-3.5 border-b border-borderc gap-3 bg-muted/30">
            <span className="text-primary font-bold text-sm">&gt;_</span>
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={e => {
                setQuery(e.target.value)
                setSelectedIndex(0)
              }}
              onKeyDown={handleKeyDown}
              placeholder="Type a command, search projects, roadmaps, events... (ESC to exit)"
              className="w-full bg-transparent text-fg placeholder:text-muted-fg text-sm outline-none font-mono"
            />
            <span className="text-[11px] px-1.5 py-0.5 border border-borderc rounded text-muted-fg bg-bg">
              ESC
            </span>
          </div>

          {/* Results List */}
          <div
            data-lenis-prevent
            onWheel={e => e.stopPropagation()}
            className="max-h-[380px] overflow-y-auto p-2 divide-y divide-borderc/40 overscroll-contain"
            style={{ scrollbarWidth: 'thin' }}
          >
            {filtered.length === 0 ? (
              <div className="py-12 text-center text-muted-fg text-xs">
                No matching commands or resources found for &quot;{query}&quot;
              </div>
            ) : (
              filtered.map((item, index) => {
                const isSelected = index === selectedIndex
                return (
                  <button
                    key={item.id}
                    ref={el => {
                      itemRefs.current[index] = el
                    }}
                    onClick={() => item.action()}
                    onMouseMove={() => {
                      if (selectedIndex !== index) setSelectedIndex(index)
                    }}
                    className={`w-full text-left px-3.5 py-2.5 rounded-sm flex items-center justify-between transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-primary/15 text-primary border border-primary/40'
                        : 'text-fg/90 hover:bg-muted/40 border border-transparent'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="text-[11px] text-muted-fg uppercase tracking-wider px-1.5 py-0.5 border border-borderc rounded bg-bg flex-shrink-0">
                        {item.category}
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate">{item.title}</div>
                        {item.subtitle && (
                          <div className="text-[11px] text-muted-fg truncate mt-0.5">
                            {item.subtitle}
                          </div>
                        )}
                      </div>
                    </div>
                    {item.shortcut && (
                      <span className="text-[11px] text-muted-fg ml-3 flex-shrink-0 font-mono">
                        {item.shortcut}
                      </span>
                    )}
                  </button>
                )
              })
            )}
          </div>

          {/* Footer Guide */}
          <div className="px-4 py-2 bg-muted/40 border-t border-borderc text-[11px] text-muted-fg flex items-center justify-between">
            <div className="flex items-center gap-4">
              <span>↑↓ Navigate</span>
              <span>↵ Execute</span>
              <span>ESC Close</span>
            </div>
            <span className="text-primary">NIT Rourkela Chapter</span>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  )
}
