import { AnimatePresence, motion } from 'framer-motion'
import {
  BarChart3,
  ChevronRight,
  Cpu,
  LayoutDashboard,
  Menu,
  Radar,
  RefreshCw,
  Rocket,
  Settings2,
  UserRound,
  Wallet,
  X,
} from 'lucide-react'
import { Suspense, useEffect, useRef, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { clock, cn, money, timeAgo } from '../lib/format'
import { useData, useNow } from '../lib/store'
import { useModalFocus } from '../lib/useModalFocus'
import { CaveBackground } from './CaveBackground'
import { CaveMark } from './CaveMark'
import { RouteFallback } from './RouteFallback'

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
      { to: '/fleet', label: 'Fleet', icon: Cpu },
      { to: '/profile', label: 'Profile', icon: UserRound },
      { to: '/setup', label: 'Setup', icon: Settings2 },
    ],
  },
]

const routeNames: Record<string, string> = {
  '/': 'Command',
  '/opportunities': 'Opportunities',
  '/missions': 'Missions',
  '/payouts': 'Payouts',
  '/analytics': 'Analytics',
  '/fleet': 'Fleet',
  '/profile': 'Profile',
  '/setup': 'Setup',
}

function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <CaveMark className={compact ? 'h-8 w-8' : 'h-9 w-9'} />
      <div>
        <div className={cn('brand-word', compact ? 'text-[1.02rem]' : 'text-[1.2rem]')}>MOREIGGA</div>
        <div className={cn('brand-cave mt-0.5', compact ? 'text-[0.48rem]' : 'text-[0.52rem]')}>CAVE</div>
      </div>
    </div>
  )
}

function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { state } = useData()
  const status = state?.system.status ?? 'standby'
  const tone = status === 'operational' ? 'bg-mint' : status === 'degraded' ? 'bg-coral' : 'bg-amber'

  return (
    <div className="flex h-full flex-col">
      <div className="px-5 pb-5 pt-5">
        <Logo />
        <div className="mt-4 text-[0.66rem] text-[#7e93b5]">Survey operations</div>
      </div>

      <nav aria-label="Primary navigation" className="flex-1 overflow-y-auto px-3 py-2">
        {navGroups.map((group) => (
          <div key={group.label} className="mb-5">
            <div className="mb-1.5 px-2.5 text-[0.6rem] font-semibold uppercase tracking-[0.12em] text-[#6f86a8]">
              {group.label}
            </div>
            <div className="space-y-0.5">
              {group.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={onNavigate}
                  className={({ isActive }) => cn('nav-item', isActive && 'nav-item-active')}
                >
                  <item.icon size={15} strokeWidth={1.8} className="shrink-0" />
                  <span className="flex-1 text-[0.76rem] font-medium">{item.label}</span>
                  {item.to === '/opportunities' && state && state.stats.queuedOpportunities > 0 && (
                    <span className="font-mono text-[0.62rem] text-[#7e93b5]">{state.stats.queuedOpportunities}</span>
                  )}
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-white/[0.06] p-3">
        <NavLink
          to="/setup"
          onClick={onNavigate}
          className="block rounded-lg border border-white/[0.07] bg-white/[0.02] px-3 py-2.5 transition-colors hover:border-white/15"
        >
          <div className="flex items-center gap-2">
            <span className={cn('h-1.5 w-1.5 rounded-full', tone)} />
            <span className="text-[0.68rem] font-semibold uppercase tracking-[0.1em] text-[#cfe0f6]">{status}</span>
            {state && <span className="ml-auto font-mono text-[0.6rem] text-[#7e93b5]">{state.system.cycle.mode}</span>}
          </div>
          <div className="mt-1.5 text-[0.64rem] text-[#7e93b5]">
            {state ? `${state.stats.workersOnline}/${state.stats.workersConfigured} active · ${state.system.cycle.authenticated} authenticated` : 'Connecting'}
          </div>
        </NavLink>
      </div>
    </div>
  )
}

function Topbar({ onMenu }: { onMenu: () => void }) {
  const { state, refresh, refreshing } = useData()
  const now = useNow(1000)
  const location = useLocation()
  const status = state?.system.status ?? 'standby'
  const statusLabel = status === 'operational' ? 'Live' : status === 'degraded' ? 'Degraded' : 'Standby'
  const statusTone =
    status === 'operational'
      ? 'border-mint/20 bg-mint/[0.06] text-[#afffda]'
      : status === 'degraded'
        ? 'border-coral/25 bg-coral/[0.06] text-[#ffc4ce]'
        : 'border-amber/20 bg-amber/[0.05] text-[#ffe7ad]'

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.07] bg-[rgba(5,8,14,0.78)] backdrop-blur-xl">
      <div className="flex h-[58px] items-center gap-3 px-4 lg:px-7">
        <button type="button" onClick={onMenu} className="icon-button lg:hidden" aria-label="Open navigation">
          <Menu size={16} />
        </button>
        <div className="hidden items-center gap-2 lg:flex">
          <span className="text-[0.68rem] font-medium uppercase tracking-[0.12em] text-[#6f86a8]">Cave</span>
          <ChevronRight size={11} className="text-[#546a8a]" />
          <span className="text-[0.74rem] font-semibold text-[#dce8fa]">{routeNames[location.pathname] ?? 'Command'}</span>
        </div>
        <div className="lg:hidden">
          <Logo compact />
        </div>

        <div className="flex-1" />

        <div className="hidden text-right sm:block">
          <div className="num text-[0.7rem] text-[#cfe0f6]">{clock(new Date(now))}</div>
          <div className="text-[0.58rem] text-[#7e93b5]">{state ? timeAgo(state.system.lastSync, now) : 'syncing'}</div>
        </div>

        <button type="button" onClick={refresh} className="icon-button" aria-label="Refresh ledger" title="Refresh ledger">
          <RefreshCw size={14} className={cn(refreshing && 'animate-spin')} />
        </button>

        <NavLink
          to="/setup"
          className={cn('flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5', statusTone)}
          title="Open setup"
        >
          <span className="text-[0.62rem] font-semibold uppercase tracking-[0.1em]">{statusLabel}</span>
        </NavLink>

        <NavLink
          to="/payouts"
          className="hidden items-center gap-2 rounded-lg border border-white/[0.07] bg-white/[0.02] px-2.5 py-1.5 hover:border-white/15 md:flex"
        >
          <Wallet size={13} className="text-mint" />
          <span className="num text-[0.68rem] font-semibold text-[#d8ffed]">{state ? money(state.stats.availableToClaim) : '—'}</span>
        </NavLink>

        <NavLink to="/profile" className="glass-avatar h-8 w-8 text-[0.62rem]" aria-label="Profile">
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
  const { state, source } = useData()
  const location = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const mobileNavRef = useRef<HTMLElement>(null)
  useModalFocus(mobileNavRef, menuOpen, () => setMenuOpen(false))

  useEffect(() => {
    window.scrollTo(0, 0)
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
        <aside
          aria-label="Primary navigation"
          className="fixed inset-y-0 left-0 z-50 hidden w-[236px] border-r border-white/[0.07] bg-[rgba(5,9,16,0.7)] backdrop-blur-xl lg:block"
        >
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
                aria-label="Navigation"
                tabIndex={-1}
                initial={{ x: -280 }}
                animate={{ x: 0 }}
                exit={{ x: -280 }}
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                className="h-full w-[272px] border-r border-white/10 bg-[#070b13]"
                onClick={(event) => event.stopPropagation()}
              >
                <div className="flex items-center justify-between px-4 pt-3">
                  <span className="text-[0.62rem] font-semibold uppercase tracking-[0.12em] text-[#7e93b5]">Navigation</span>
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

        <div className="flex min-w-0 flex-1 flex-col lg:pl-[236px]">
          <Topbar onMenu={() => setMenuOpen(true)} />
          <main className="flex-1 px-4 pb-28 pt-5 sm:px-5 lg:px-7 lg:pb-12 lg:pt-6">
            <div className="mx-auto w-full max-w-[1320px]">
              <Suspense fallback={<RouteFallback />}>
                <Outlet />
              </Suspense>
            </div>
            <footer className="mx-auto mt-10 flex w-full max-w-[1320px] flex-col items-start justify-between gap-1.5 border-t border-white/[0.06] pt-4 text-[0.62rem] text-[#6f86a8] sm:flex-row sm:items-center">
              <span>Moreigga Cave</span>
              <span className="font-mono">
                {state
                  ? `${source === 'remote' ? 'Remote' : 'Bundled'} ledger · ${state.system.cycle.mode} · `
                  : 'Syncing · '}
                {state && <LedgerAge iso={state.system.lastSync} />}
              </span>
            </footer>
          </main>
        </div>
      </div>

      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-white/[0.07] bg-[rgba(5,9,16,0.94)] px-2 pb-[calc(0.45rem+env(safe-area-inset-bottom))] pt-1.5 backdrop-blur-xl lg:hidden"
      >
        <div className="grid grid-cols-4 gap-1">
          {(state?.system.cycle.authenticated === 0
            ? [
                { to: '/', label: 'Command', icon: LayoutDashboard, end: true },
                { to: '/opportunities', label: 'Opportunities', icon: Radar, end: false },
                { to: '/fleet', label: 'Fleet', icon: Cpu, end: false },
                { to: '/setup', label: 'Setup', icon: Settings2, end: false },
              ]
            : [
                { to: '/', label: 'Command', icon: LayoutDashboard, end: true },
                { to: '/opportunities', label: 'Opportunities', icon: Radar, end: false },
                { to: '/fleet', label: 'Fleet', icon: Cpu, end: false },
                { to: '/payouts', label: 'Payouts', icon: Wallet, end: false },
              ]
          ).map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  'flex min-h-[46px] flex-col items-center justify-center gap-1 rounded-lg px-1 py-1.5 text-[0.56rem] font-medium',
                  isActive ? 'bg-mint/[0.08] text-[#c9ffe4]' : 'text-[#7e93b5]',
                )
              }
            >
              <item.icon size={16} strokeWidth={1.8} />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  )
}
