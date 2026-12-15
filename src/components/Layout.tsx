import { AnimatePresence, motion } from 'framer-motion'
import {
  Activity,
  BarChart3,
  Bell,
  ChevronRight,
  Cpu,
  LayoutDashboard,
  Menu,
  Radar,
  RefreshCw,
  Rocket,
  Search,
  Settings2,
  UserRound,
  Wallet,
  X,
} from 'lucide-react'
import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { clock, cn, money, pct, timeAgo } from '../lib/format'
import { useData, useNow } from '../lib/store'
import { useModalFocus } from '../lib/useModalFocus'
import { CaveBackground } from './CaveBackground'
import { CaveMark } from './CaveMark'
import { RouteFallback } from './RouteFallback'
import { Progress, StatusDot } from './ui'

const navGroups = [
  {
    label: 'Operations',
    items: [
      { to: '/', label: 'Command', icon: LayoutDashboard, end: true },
      { to: '/opportunities', label: 'Opportunities', icon: Radar },
      { to: '/missions', label: 'Missions', icon: Rocket },
    ],
  },
  {
    label: 'Capital',
    items: [
      { to: '/payouts', label: 'Payouts', icon: Wallet },
      { to: '/analytics', label: 'Analytics', icon: BarChart3 },
    ],
  },
  {
    label: 'System',
    items: [
      { to: '/setup', label: 'Setup', icon: Settings2 },
      { to: '/fleet', label: 'Fleet', icon: Cpu },
      { to: '/profile', label: 'Profile & directives', icon: UserRound },
    ],
  },
]

const routeNames: Record<string, string> = {
  '/': 'Command deck',
  '/opportunities': 'Opportunity radar',
  '/missions': 'Mission control',
  '/payouts': 'Payout vault',
  '/analytics': 'Signal analytics',
  '/fleet': 'Agent fleet',
  '/setup': 'Ignition sequence',
  '/profile': 'Respondent profile',
}

function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <div className="relative">
        <div className="absolute inset-0 rounded-full bg-mint/10 blur-xl" />
        <CaveMark className={compact ? 'relative h-8 w-8' : 'relative h-10 w-10'} />
      </div>
      <div>
        <div className={cn('brand-word', compact ? 'text-[1.06rem]' : 'text-[1.28rem]')}>MOREIGGA</div>
        <div className={cn('brand-cave mt-0.5', compact ? 'text-[0.7rem]' : 'text-[0.64rem]')}>CAVE</div>
      </div>
    </div>
  )
}

function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { state } = useData()
  const systemStatus = state?.system.status ?? 'standby'
  const statusTone = systemStatus === 'operational' ? 'mint' : systemStatus === 'degraded' ? 'coral' : 'amber'
  return (
    <div className="flex h-full flex-col">
      <div className="px-5 pb-6 pt-5">
        <Logo />
        <div className="mt-5 flex items-center gap-2">
          <span className="live-dot" />
          <span className="hud-label hud-label-mint">Autonomous survey ops</span>
        </div>
      </div>

      <div className="metal-line mx-4" />

      <nav className="flex-1 overflow-y-auto px-3 py-5">
        {navGroups.map((group) => (
          <div key={group.label} className="mb-5 last:mb-0">
            <div className="hud-label mb-2 px-3">{group.label}</div>
            <div className="space-y-0.5">
              {group.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={onNavigate}
                  className={({ isActive }) => cn('nav-item group', isActive && 'nav-item-active')}
                >
                  <item.icon size={15} strokeWidth={1.8} className="shrink-0" />
                  <span className="flex-1 text-[0.76rem] font-semibold tracking-wide">{item.label}</span>
                  {item.to === '/opportunities' && state && (
                    <span className="font-mono text-[0.7rem] text-[#6e86a9]">
                      {state.stats.queuedOpportunities}
                    </span>
                  )}
                  {item.to === '/setup' && state && state.system.cycle.authenticated === 0 && (
                    <span className="h-1.5 w-1.5 rounded-full bg-amber shadow-[0_0_8px_rgba(255,209,102,0.8)]" />
                  )}
                  <ChevronRight
                    size={12}
                    className="shrink-0 text-[#6f86a8] opacity-0 transition-all group-hover:translate-x-0.5 group-hover:opacity-100"
                  />
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>

      <div className="p-3">
        <div className="panel-flat scan-line overflow-hidden p-3.5">
          <div className="flex items-center justify-between">
            <span className="hud-label">Cave core</span>
            <StatusDot tone={statusTone} pulse={systemStatus === 'operational'} />
          </div>
          <div className="mt-3 flex items-center gap-3">
            <div className="relative grid h-12 w-12 place-items-center">
              <span className="absolute inset-0 rounded-full border border-mint/20" />
              <span className="absolute inset-1.5 rounded-full border border-dashed border-electric/30 [animation:spin-slow_18s_linear_infinite]" />
              <span className="h-3 w-3 rounded-full bg-mint shadow-[0_0_18px_rgba(93,255,178,0.9)]" />
            </div>
            <div className="min-w-0">
              <div className="font-mono text-[0.72rem] font-semibold text-[#d9f8ec]">
                {state ? `${state.stats.workersOnline}/${state.stats.workersConfigured} active` : '— active'}
              </div>
              <div className="text-[0.72rem] text-[#7187a7]">
                {state ? state.system.note : 'Connecting to ledger'}
              </div>
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between text-[0.7rem]">
            <span className="text-[#7187a7]">Scheduler</span>
            <span className="num text-mint">{state ? pct(state.stats.uptime, 2) : '—'}</span>
          </div>
          <Progress value={state?.stats.uptime ?? 0} height={3} className="mt-1.5" />
          <div className="mt-3 flex items-center justify-between border-t border-white/5 pt-2.5">
            <span className="text-[0.68rem] uppercase tracking-[0.16em] text-[#6f86a8]">
              {state?.system.version ?? 'CAVE-OS'}
            </span>
            <span className="font-mono text-[0.68rem] text-[#6f86a8]">{systemStatus.toUpperCase()}</span>
          </div>
        </div>
      </div>
    </div>
  )
}

function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, refresh } = useData()
  const navigate = useNavigate()
  const panelRef = useRef<HTMLDivElement>(null)
  const [query, setQuery] = useState('')
  useModalFocus(panelRef, open, onClose)
  const items = useMemo(() => {
    const pages = [
      { id: 'command', label: 'Command deck', hint: 'Overview', to: '/', icon: LayoutDashboard },
      { id: 'opportunities', label: 'Opportunity radar', hint: 'Queue & discovery', to: '/opportunities', icon: Radar },
      { id: 'missions', label: 'Mission control', hint: 'Live completions', to: '/missions', icon: Rocket },
      { id: 'payouts', label: 'Payout vault', hint: 'Rewards & cashout', to: '/payouts', icon: Wallet },
      { id: 'analytics', label: 'Signal analytics', hint: 'Performance', to: '/analytics', icon: BarChart3 },
      { id: 'setup', label: 'Ignition sequence', hint: 'Connect a session', to: '/setup', icon: Settings2 },
      { id: 'fleet', label: 'Agent fleet', hint: 'Workers & rails', to: '/fleet', icon: Cpu },
      { id: 'profile', label: 'Respondent profile', hint: 'Identity & directives', to: '/profile', icon: UserRound },
    ]
    const platforms =
      state?.platforms.map((p) => ({
        id: `p-${p.id}`,
        label: p.name,
        hint: `${p.focus} · ${money(p.available)} ready`,
        to: `/opportunities?platform=${p.id}`,
        icon: Activity,
      })) ?? []
    const all = [...pages, ...platforms]
    if (!query.trim()) return all.slice(0, 9)
    const q = query.toLowerCase()
    return all.filter((item) => `${item.label} ${item.hint}`.toLowerCase().includes(q)).slice(0, 9)
  }, [query, state])

  useEffect(() => {
    if (!open) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && items[0] && document.activeElement?.tagName === 'INPUT') {
        navigate(items[0].to)
        onClose()
      }
    }
    window.addEventListener('keydown', handler)
    return () => {
      document.body.style.overflow = previous
      window.removeEventListener('keydown', handler)
    }
  }, [open, items, navigate, onClose])

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[80] flex items-start justify-center bg-black/60 px-4 pt-[12vh] backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            ref={panelRef}
            initial={{ opacity: 0, y: -12, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.99 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            role="dialog"
            aria-modal="true"
            aria-label="Command index"
            className="panel w-full max-w-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 border-b border-white/5 px-4 py-3">
              <Search size={16} className="text-mint" />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label="Search command index"
                placeholder="Search decks, platforms, signals…"
                className="flex-1 bg-transparent text-[0.82rem] text-[#e5f1ff] outline-none placeholder:text-[#6f86a8]"
              />
              <kbd className="rounded-md border border-white/10 px-1.5 py-0.5 font-mono text-[0.68rem] text-[#6f86a8]">
                ESC
              </kbd>
            </div>
            <div className="max-h-[48vh] overflow-y-auto p-2">
              {items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    navigate(item.to)
                    onClose()
                  }}
                  className="group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-[rgba(93,255,178,0.07)]"
                >
                  <span className="grid h-7 w-7 place-items-center rounded-lg border border-white/8 bg-white/[0.03] text-[#8fa5c4] group-hover:text-mint">
                    <item.icon size={14} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[0.78rem] font-semibold text-[#dbe8fa]">{item.label}</span>
                    <span className="block text-[0.64rem] text-[#6f86a8]">{item.hint}</span>
                  </span>
                  <ChevronRight size={13} className="text-[#5e7596]" />
                </button>
              ))}
              {items.length === 0 && (
                <div className="px-3 py-8 text-center text-[0.72rem] text-[#6f86a8]">No signals matched.</div>
              )}
            </div>
            <div className="flex items-center justify-between border-t border-white/5 px-4 py-2">
              <span className="text-[0.7rem] text-[#6f86a8]">MOREIGGA CAVE · COMMAND INDEX</span>
              <button
                type="button"
                onClick={() => {
                  refresh()
                  onClose()
                }}
                className="inline-flex items-center gap-1 text-[0.72rem] font-semibold text-[#8fa5c4] hover:text-mint"
              >
                <RefreshCw size={11} /> Sync ledger
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

function Topbar({ onMenu, onSearch }: { onMenu: () => void; onSearch: () => void }) {
  const { state, refresh, refreshing } = useData()
  const now = useNow(1000)
  const location = useLocation()
  const [notify, setNotify] = useState(false)

  return (
    <header className="sticky top-0 z-40 border-b border-[rgba(130,163,220,0.1)] bg-[rgba(5,8,14,0.72)] backdrop-blur-xl">
      <div className="flex h-[62px] items-center gap-3 px-4 lg:px-7">
        <button type="button" onClick={onMenu} className="icon-button lg:hidden" aria-label="Open navigation">
          <Menu size={16} />
        </button>
        <div className="hidden items-center gap-2.5 sm:flex">
          <span className="hud-label text-[#6b82a3]">CAVE</span>
          <ChevronRight size={11} className="text-[#546a8a]" />
          <span className="text-[0.7rem] font-bold uppercase tracking-[0.16em] text-[#b9cbe5]">
            {routeNames[location.pathname] ?? 'Command deck'}
          </span>
        </div>
        <div className="lg:hidden">
          <Logo compact />
        </div>

        <div className="flex-1" />

        <button
          type="button"
          onClick={onSearch}
          className="hidden items-center gap-2.5 rounded-xl border border-[rgba(130,163,220,0.14)] bg-[rgba(13,20,33,0.6)] px-3 py-2 text-[#748aa9] transition-colors hover:border-[rgba(93,255,178,0.25)] hover:text-[#c9d9ef] md:flex"
        >
          <Search size={14} />
          <span className="text-[0.68rem]">Search command index</span>
          <kbd className="ml-3 rounded border border-white/10 px-1.5 py-0.5 font-mono text-[0.66rem] text-[#6b82a3]">
            ⌘K
          </kbd>
        </button>

        <div className="hidden items-center gap-2 xl:flex">
          <NavLink
            to="/setup"
            title="Open ignition sequence"
            className={cn(
              'flex items-center gap-1.5 rounded-full border px-2.5 py-1',
              state?.system.status === 'operational'
                ? 'border-mint/20 bg-mint/[0.06]'
                : state?.system.status === 'degraded'
                  ? 'border-coral/25 bg-coral/[0.06]'
                  : 'border-amber/20 bg-amber/[0.05]',
            )}
          >
            <StatusDot
              tone={state?.system.status === 'operational' ? 'mint' : state?.system.status === 'degraded' ? 'coral' : 'amber'}
              pulse={state?.system.status === 'operational'}
            />
            <span
              className={cn(
                'text-[0.66rem] font-bold uppercase tracking-[0.16em]',
                state?.system.status === 'operational'
                  ? 'text-[#afffda]'
                  : state?.system.status === 'degraded'
                    ? 'text-[#ffc4ce]'
                    : 'text-[#ffe7ad]',
              )}
            >
              {state?.system.status === 'operational' ? 'Autopilot' : state?.system.status === 'degraded' ? 'Degraded' : 'Standby'}
            </span>
          </NavLink>
          <div className="flex items-center gap-1.5 rounded-full border border-white/8 bg-white/[0.02] px-2.5 py-1">
            <Activity size={10} className="text-electric" />
            <span className="font-mono text-[0.68rem] text-[#8fa5c4]">
              {state ? `${state.stats.workersOnline} active` : '— active'}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={refresh}
          title="Sync ledger"
          className="icon-button hidden sm:inline-flex"
          aria-label="Sync ledger"
        >
          <RefreshCw size={14} className={cn(refreshing && 'animate-spin')} />
        </button>

        <div className="hidden items-center gap-2 border-l border-white/8 pl-3 sm:flex">
          <div className="text-right">
            <div className="num text-[0.7rem] text-[#cfe0f6]">{clock(new Date(now))}</div>
            <div className="text-[0.64rem] uppercase tracking-[0.14em] text-[#7e93b5]">
              {state ? timeAgo(state.system.lastSync, now) : 'syncing'}
            </div>
          </div>
        </div>

        <NavLink
          to="/payouts"
          className="hidden items-center gap-2 rounded-xl border border-mint/20 bg-gradient-to-b from-mint/10 to-transparent px-3 py-2 transition-colors hover:border-mint/40 md:flex"
        >
          <Wallet size={14} className="text-mint" />
          <div>
            <div className="num text-[0.7rem] font-semibold text-[#c9ffe4]">
              {state ? money(state.stats.availableToClaim) : '—'}
            </div>
            <div className="text-[0.7rem] uppercase tracking-[0.14em] text-[#6e8da4]">ready to claim</div>
          </div>
        </NavLink>

        <div className="relative">
          <button
            type="button"
            className="icon-button"
            onClick={() => setNotify((v) => !v)}
            aria-label="Signals"
            aria-expanded={notify}
          >
            <Bell size={14} />
            <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-mint shadow-[0_0_8px_rgba(93,255,178,0.9)]" />
          </button>
          <AnimatePresence>
            {notify && (
              <motion.div
                initial={{ opacity: 0, y: 6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 4, scale: 0.98 }}
                transition={{ duration: 0.2 }}
                className="panel absolute right-0 top-11 w-[290px] p-3"
              >
                <div className="flex items-center justify-between">
                  <span className="hud-label">Cycle log</span>
                  <span className="chip chip-electric">{state?.system.cycle.mode ?? 'dry'}</span>
                </div>
                <div className="mt-3 space-y-2.5">
                  {state?.events.slice(0, 3).map((event) => (
                    <div key={event.id} className="flex gap-2.5">
                      <StatusDot tone={event.severity === 'warn' ? 'amber' : 'mint'} />
                      <div className="min-w-0">
                        <div className="truncate text-[0.68rem] text-[#c7d8ee]">{event.message}</div>
                        <div className="mt-0.5 font-mono text-[0.66rem] text-[#7e93b5]">{timeAgo(event.ts, now)}</div>
                      </div>
                    </div>
                  ))}
                </div>
                <NavLink
                  to="/missions"
                  onClick={() => setNotify(false)}
                  className="mt-3 flex items-center justify-between rounded-lg border border-white/6 bg-white/[0.02] px-2.5 py-2 text-[0.72rem] font-semibold text-[#8fa5c4] hover:text-mint"
                >
                  Open mission feed <ChevronRight size={12} />
                </NavLink>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <NavLink to="/profile" className="glass-avatar h-8 w-8 text-[0.72rem]" aria-label="Respondent profile">
          JE
        </NavLink>
      </div>
    </header>
  )
}

function LedgerAge({ iso }: { iso: string }) {
  const now = useNow(30_000)
  return <>{timeAgo(iso, now)}</>
}

export function Layout() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const mobileNavRef = useRef<HTMLElement>(null)
  const { state, source } = useData()
  const location = useLocation()
  useModalFocus(mobileNavRef, menuOpen, () => setMenuOpen(false))

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPaletteOpen((v) => !v)
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [location.pathname])

  useEffect(() => {
    if (!menuOpen) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
    }
  }, [menuOpen])

  return (
    <div className="relative min-h-screen">
      <CaveBackground />

      <div className="relative z-10 flex min-h-screen">
        <aside aria-label="Primary navigation" className="fixed inset-y-0 left-0 z-50 hidden w-[248px] border-r border-[rgba(130,163,220,0.1)] bg-[rgba(5,9,16,0.62)] backdrop-blur-2xl lg:block">
          <Sidebar />
        </aside>

        <AnimatePresence>
          {menuOpen && (
            <motion.div
              className="fixed inset-0 z-[70] bg-black/60 backdrop-blur-sm lg:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMenuOpen(false)}
            >
              <motion.aside
                ref={mobileNavRef}
                role="dialog"
                aria-modal="true"
                aria-label="Navigation menu"
                initial={{ x: -280 }}
                animate={{ x: 0 }}
                exit={{ x: -280 }}
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                className="h-full w-[272px] border-r border-white/10 bg-[#060a12]"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between px-4 pt-3">
                  <span className="hud-label">Navigation</span>
                  <button type="button" className="icon-button" onClick={() => setMenuOpen(false)} aria-label="Close navigation">
                    <X size={15} />
                  </button>
                </div>
                <div className="h-[calc(100%-52px)]">
                  <Sidebar onNavigate={() => setMenuOpen(false)} />
                </div>
              </motion.aside>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="flex min-w-0 flex-1 flex-col lg:pl-[248px]">
          <Topbar onMenu={() => setMenuOpen(true)} onSearch={() => setPaletteOpen(true)} />
          <main className="flex-1 px-4 pb-28 pt-5 sm:px-5 lg:px-7 lg:pb-16 lg:pt-7">
            <div className="mx-auto w-full max-w-[1480px]">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={location.pathname}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                >
                  <Suspense fallback={<RouteFallback />}>
                    <Outlet />
                  </Suspense>
                </motion.div>
              </AnimatePresence>
            </div>
            <footer className="mx-auto mt-12 flex w-full max-w-[1480px] flex-col items-start justify-between gap-2 border-t border-white/5 pt-4 text-[0.68rem] uppercase tracking-[0.14em] text-[#6f86a8] sm:flex-row sm:items-center">
              <span>MOREIGGA CAVE · AUTONOMOUS RESEARCH OPERATIONS</span>
              <span className="font-mono normal-case tracking-normal">
                {state
                  ? `${state.system.cycle.authenticated} AUTHENTICATED · ${state.stats.workersConfigured} CONFIGURED · ${source === 'remote' ? 'REMOTE' : 'BUNDLED'} LEDGER · `
                  : 'LEDGER SYNC'}
                {state && <LedgerAge iso={state.system.lastSync} />}
                {state && ` · ${state.system.cycle.mode.toUpperCase()}`}
              </span>
            </footer>
          </main>
        </div>
      </div>

      <nav aria-label="Mobile navigation" className="fixed inset-x-0 bottom-0 z-40 border-t border-white/8 bg-[rgba(5,9,16,0.92)] px-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] pt-1.5 backdrop-blur-xl lg:hidden">
        <div className="grid grid-cols-4 gap-1">
          {[
            { to: '/', label: 'Command', icon: LayoutDashboard, end: true },
            { to: '/opportunities', label: 'Opportunities', icon: Radar, end: false },
            { to: '/fleet', label: 'Fleet', icon: Cpu, end: false },
            { to: '/payouts', label: 'Payouts', icon: Wallet, end: false },
          ].map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  'relative flex min-h-[48px] flex-1 flex-col items-center justify-center gap-1 rounded-lg px-1 py-1.5 font-semibold',
                  isActive ? 'bg-mint/[0.08] text-[#c9ffe4]' : 'text-[#7e93b5]',
                )
              }
            >
              <item.icon size={16} strokeWidth={1.8} />
              <span className="w-full truncate text-center text-[0.7rem]">{item.label}</span>
            </NavLink>
          ))}
        </div>
      </nav>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </div>
  )
}
