import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Link, useLocation } from 'react-router-dom'
import OpenCodeLogo from './OpenCodeLogo'
import { MASKS, type Mask } from '../theme'

const NAV_LINKS = [
  { label: 'Overview', to: '/' },
  { label: 'Domains', to: '/domains' },
  { label: 'Events', to: '/events' },
  { label: 'Team', to: '/team' },
  { label: 'GitHub', to: '/github' },
]

interface Props {
  theme: Mask
  onThemeToggle: () => void
  onJoinClick?: () => void
  onOpenSearch?: () => void
}

export default function NavBar({ theme, onThemeToggle, onJoinClick, onOpenSearch }: Props) {
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const { pathname } = useLocation()

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 24)
    handler()
    window.addEventListener('scroll', handler, { passive: true })
    return () => window.removeEventListener('scroll', handler)
  }, [])

  useEffect(() => setMenuOpen(false), [pathname])

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-colors duration-300 ${
        scrolled || menuOpen ? 'bg-bg/92 backdrop-blur-md border-b border-borderc' : 'bg-transparent border-b border-transparent'
      }`}
    >
      <nav className="max-w-7xl mx-auto px-5 md:px-8 h-16 flex items-center justify-between gap-6">
        <Link to="/" className="flex items-center gap-3 group" aria-label="OpenCode home">
          <span className="w-8 h-8 border border-primary/50 p-1 flex items-center justify-center group-hover:border-primary transition-colors">
            <OpenCodeLogo showText={false} className="w-full h-full" />
          </span>
          <span className="leading-none">
            <span className="block wide font-bold text-[15px] tracking-tight text-fg">OpenCode</span>
            <span className="block text-[11px] text-muted-fg mt-1">NIT Rourkela</span>
          </span>
        </Link>

        <ul className="hidden lg:flex items-center gap-7">
          {NAV_LINKS.map(item => {
            const active = pathname === item.to
            return (
              <li key={item.to}>
                <Link
                  to={item.to}
                  aria-current={active ? 'page' : undefined}
                  className={`group flex items-center gap-2 text-[14px] transition-colors ${
                    active ? 'text-fg font-semibold' : 'text-muted-fg hover:text-fg'
                  }`}
                >
                  <span
                    className={`w-[7px] h-[7px] border transition-colors ${
                      active ? 'bg-primary border-primary' : 'border-muted-fg/60 group-hover:border-primary'
                    }`}
                  />
                  {item.label}
                </Link>
              </li>
            )
          })}
        </ul>

        <div className="flex items-center gap-3">
          <button
            onClick={onOpenSearch}
            className="hidden sm:flex items-center gap-2.5 h-9 px-3 border border-borderc text-muted-fg hover:text-fg hover:border-fg/40 transition-colors text-[13px] cursor-pointer"
            title="Search pages and actions"
          >
            Search
            <kbd className="font-mono text-[10px] px-1.5 py-0.5 bg-muted text-muted-fg">Ctrl K</kbd>
          </button>

          <MaskSwitch theme={theme} onToggle={onThemeToggle} />

          <button
            data-magnetic
            onClick={onJoinClick}
            className="hidden md:inline-flex items-center h-9 px-4 bg-primary text-bg font-semibold text-[13px] hover:brightness-110 transition-[filter] cursor-pointer"
          >
            Join OpenCode
          </button>

          <button
            className="lg:hidden w-9 h-9 flex flex-col items-center justify-center gap-1.5 text-fg cursor-pointer"
            onClick={() => setMenuOpen(m => !m)}
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
          >
            <span className={`w-5 h-px bg-current transition-transform ${menuOpen ? 'translate-y-[3.5px] rotate-45' : ''}`} />
            <span className={`w-5 h-px bg-current transition-transform ${menuOpen ? '-translate-y-[3.5px] -rotate-45' : ''}`} />
          </button>
        </div>
      </nav>

      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ height: 0 }}
            animate={{ height: 'auto' }}
            exit={{ height: 0 }}
            transition={{ duration: 0.25, ease: [0.2, 0.8, 0.2, 1] }}
            className="lg:hidden overflow-hidden"
          >
            <ul className="px-5 md:px-8 pt-4 pb-6 flex flex-col">
              {NAV_LINKS.map((item, i) => {
                const active = pathname === item.to
                return (
                  <motion.li
                    key={item.to}
                    initial={{ opacity: 0, x: -12 }}
                    animate={{ opacity: 1, x: 0, transition: { delay: 0.04 * i } }}
                    className="border-b border-borderc"
                  >
                    <Link
                      to={item.to}
                      className={`flex items-center gap-3 py-3.5 wide text-xl ${active ? 'text-fg font-bold' : 'text-muted-fg'}`}
                    >
                      <span className={`w-2 h-2 ${active ? 'bg-primary' : 'border border-muted-fg/60'}`} />
                      {item.label}
                    </Link>
                  </motion.li>
                )
              })}
              <li className="flex gap-3 pt-5">
                <button
                  onClick={() => {
                    setMenuOpen(false)
                    onJoinClick?.()
                  }}
                  className="flex-1 h-11 bg-primary text-bg font-semibold cursor-pointer"
                >
                  Join OpenCode
                </button>
                <button
                  onClick={() => {
                    setMenuOpen(false)
                    onOpenSearch?.()
                  }}
                  className="flex-1 h-11 border border-borderc text-fg cursor-pointer"
                >
                  Search
                </button>
              </li>
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}

/** Two square swatches; the board is "printed" on whichever is selected */
function MaskSwitch({ theme, onToggle }: { theme: Mask; onToggle: () => void }) {
  const next = theme === 'purple' ? 'black' : 'purple'
  return (
    <button
      onClick={onToggle}
      className="flex items-center gap-1 h-9 px-2 border border-borderc hover:border-fg/40 transition-colors cursor-pointer"
      aria-label={`Switch to ${MASKS[next].label.toLowerCase()}`}
      title={`${MASKS[theme].label}. Switch to ${MASKS[next].label.toLowerCase()}`}
    >
      {(Object.keys(MASKS) as Mask[]).map(m => (
        <span
          key={m}
          className={`w-4 h-4 transition-shadow ${theme === m ? 'shadow-[0_0_0_2px_var(--primary)]' : 'opacity-70'}`}
          style={{ background: MASKS[m].swatch, border: '1px solid rgba(244,239,228,0.35)' }}
        />
      ))}
    </button>
  )
}
