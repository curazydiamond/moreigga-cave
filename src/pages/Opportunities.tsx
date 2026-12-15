import { AnimatePresence, motion } from 'framer-motion'
import {
  Bot,
  ChevronRight,
  Clock3,
  Crosshair,
  ExternalLink,
  Filter,
  Radar,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Target,
  X,
  Zap,
} from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Cell, Pie, PieChart, ResponsiveContainer } from 'recharts'
import { useToast } from '../components/Toast'
import {
  Badge,
  FadeIn,
  Panel,
  PlatformGlyph,
  Progress,
  Ring,
  SectionHeading,
  StatusDot,
  Tabs,
} from '../components/ui'
import { cn, cycleLabel, money, num, timeAgo } from '../lib/format'
import { EmptyState } from '../components/EmptyState'
import { useLocalSetting } from '../lib/useLocalSetting'
import { useData, useNow } from '../lib/store'
import { useModalFocus } from '../lib/useModalFocus'
import type { Opportunity, Platform } from '../lib/types'

type StatusFilter = 'all' | 'queued' | 'assigned' | 'running'

const statusTone: Record<Opportunity['status'], 'mint' | 'electric' | 'amber'> = {
  queued: 'amber',
  assigned: 'electric',
  running: 'mint',
  expired: 'amber',
}

function OpportunityDetail({
  opportunity,
  platform,
  onClose,
}: {
  opportunity: Opportunity
  platform?: Platform
  onClose: () => void
}) {
  const { push } = useToast()
  const now = useNow(1000)
  const drawerRef = useRef<HTMLElement>(null)
  const expiring = Math.max(0, Math.round((new Date(opportunity.expiresAt).getTime() - now) / 60000))
  useModalFocus(drawerRef, true, onClose)

  useEffect(() => {
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
    }
  }, [])

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 z-[75] bg-black/55 backdrop-blur-sm"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
      >
        <motion.aside
          ref={drawerRef}
          role="dialog"
          aria-modal="true"
          aria-label="Opportunity dossier"
          initial={{ x: 460 }}
          animate={{ x: 0 }}
          exit={{ x: 470 }}
          transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
          className="absolute inset-y-0 right-0 w-[min(440px,100vw)] overflow-y-auto border-l border-[rgba(130,163,220,0.14)] bg-[rgba(6,10,18,0.97)] p-5 shadow-[-30px_0_80px_rgba(0,0,0,0.6)]"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="hud-label">Opportunity dossier</span>
              <Badge tone={statusTone[opportunity.status]}>{opportunity.status}</Badge>
            </div>
            <button type="button" className="icon-button" onClick={onClose} aria-label="Close opportunity dossier">
              <X size={15} />
            </button>
          </div>

          <div className="mt-5 flex items-center gap-3">
            {platform && <PlatformGlyph short={platform.short} color={platform.color} size={44} />}
            <div>
              <div className="text-[0.65rem] font-semibold uppercase tracking-[0.13em] text-[#7e93b5]">{platform?.name}</div>
              <h2 className="display mt-0.5 text-[1.15rem] font-semibold leading-tight text-[#edf5ff]">{opportunity.title}</h2>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-3 gap-2">
            {[
              { label: 'Reward', value: money(opportunity.reward), tone: '#5dffb2' },
              { label: 'Est. time', value: `${opportunity.minutes}m`, tone: '#3db7ff' },
              { label: 'Expires', value: `${expiring}m`, tone: '#ffd166' },
            ].map((item) => (
              <div key={item.label} className="panel-flat px-3 py-2.5">
                <div className="text-[0.72rem] uppercase tracking-[0.13em] text-[#7e93b5]">{item.label}</div>
                <div className="num mt-1 text-[0.88rem] font-semibold" style={{ color: item.tone }}>
                  {item.value}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-4 flex flex-wrap gap-1.5">
            {[opportunity.category, ...opportunity.tags].map((tag) => (
              <span key={tag} className="chip">
                {tag}
              </span>
            ))}
          </div>

          <div className="mt-6">
            <SectionHeading label="Fit model" title="Why the cave wants this" />
            <div className="mt-3 flex items-center gap-4">
              <Ring value={opportunity.fit} size={86} stroke={5} color="#5dffb2">
                <div className="text-center">
                  <div className="num text-[1.05rem] font-semibold text-[#effff9]">{opportunity.fit}</div>
                  <div className="text-[0.72rem] uppercase tracking-[0.14em] text-[#6f8f88]">fit</div>
                </div>
              </Ring>
              <div className="flex-1 space-y-2.5">
                {[
                  { label: 'Profile match', value: Math.min(99, opportunity.fit + 2) },
                  { label: 'Reward efficiency', value: Math.min(99, opportunity.score) },
                  { label: 'Competition', value: Math.max(48, opportunity.score - 18) },
                ].map((row) => (
                  <div key={row.label}>
                    <div className="flex items-center justify-between text-[0.7rem]">
                      <span className="text-[#7e93b5]">{row.label}</span>
                      <span className="num text-[#cfe0f6]">{row.value}</span>
                    </div>
                    <Progress value={row.value} height={3} className="mt-1" />
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-6 space-y-2.5">
            {[
              { icon: ShieldCheck, label: 'Attention checks detected', value: `${opportunity.attentionChecks} traps`, detail: 'Trap guard will resolve before submission.' },
              { icon: Crosshair, label: 'Assignment', value: opportunity.workerId ?? 'Unassigned', detail: opportunity.workerId ? 'Agent is holding the route.' : 'Copy a dispatch request for the next live cycle.' },
              { icon: Zap, label: 'Discovery', value: timeAgo(opportunity.discoveredAt), detail: 'Indexed by the last live cycle.' },
            ].map((row) => (
              <div key={row.label} className="flex items-start gap-3 rounded-xl border border-white/6 bg-white/[0.02] p-3">
                <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg border border-white/8 bg-white/[0.03] text-[#8fa5c4]">
                  <row.icon size={13} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[0.66rem] text-[#8ea3c2]">{row.label}</span>
                    <span className="text-[0.66rem] font-semibold text-[#d9e8fb]">{row.value}</span>
                  </div>
                  <div className="mt-0.5 text-[0.7rem] leading-relaxed text-[#7e93b5]">{row.detail}</div>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 flex gap-2">
            <button
              type="button"
              className="button-primary flex-1"
              onClick={async () => {
                const request = {
                  opportunityId: opportunity.id,
                  platformId: opportunity.platformId,
                  workerId: opportunity.workerId ?? 'auto',
                  requestedAt: new Date().toISOString(),
                }
                try {
                  await navigator.clipboard.writeText(JSON.stringify(request, null, 2))
                  push('Dispatch request copied', 'Paste it into the bot control flow. The static hub does not write to the queue.', 'info')
                } catch {
                  push('Clipboard unavailable', 'Open the provider rail and claim the survey there.', 'warn')
                }
                onClose()
              }}
            >
              <Zap size={13} /> Copy dispatch request
            </button>
            {platform && (
              <a href={platform.url} target="_blank" rel="noreferrer noopener" className="button-ghost">
                Open rail <ExternalLink size={11} />
              </a>
            )}
          </div>
          <p className="mt-2 text-center text-[0.64rem] text-[#6f86a8]">
            Static hub: copies a dispatch request; the bot cycle performs the claim
          </p>
        </motion.aside>
      </motion.div>
    </AnimatePresence>
  )
}

export function Opportunities() {
  const { state, refresh, refreshing } = useData()
  const { push } = useToast()
  const now = useNow(30_000)
  const [params, setParams] = useSearchParams()
  const [status, setStatus] = useState<StatusFilter>('all')
  const platformId = params.get('platform') ?? 'all'
  const [category, setCategory] = useState('all')
  const [query, setQuery] = useState('')
  const [autoDispatch, setAutoDispatch] = useLocalSetting('moreigga.autoDispatchPreview', false)
  const [selected, setSelected] = useState<Opportunity | null>(null)
  const closeSelected = useCallback(() => setSelected(null), [])

  if (!state) return null

  const platformMap = new Map(state.platforms.map((p) => [p.id, p]))
  const categories = ['all', ...Array.from(new Set(state.opportunities.map((o) => o.category)))]
  const statusCounts = {
    all: state.opportunities.length,
    queued: state.opportunities.filter((o) => o.status === 'queued').length,
    assigned: state.opportunities.filter((o) => o.status === 'assigned').length,
    running: state.opportunities.filter((o) => o.status === 'running').length,
  }

  const filtered = state.opportunities.filter((o) => {
    if (status !== 'all' && o.status !== status) return false
    if (platformId !== 'all' && o.platformId !== platformId) return false
    if (category !== 'all' && o.category !== category) return false
    if (query && !o.title.toLowerCase().includes(query.toLowerCase())) return false
    return true
  })

  const avgFit = state.opportunities.length === 0
    ? '—'
    : String(Math.round(state.opportunities.reduce((s, o) => s + o.fit, 0) / state.opportunities.length))
  const expiringSoon = state.opportunities.filter(
    (o) => new Date(o.expiresAt).getTime() - now < 25 * 60_000,
  ).length
  const nextCycle = cycleLabel(state.system.nextSweep, state.system.cycle.authenticated, now)
  const filtersActive = platformId !== 'all' || category !== 'all' || query.trim().length > 0
  const hasSignals = state.opportunities.length > 0

  const clearPlatform = () => {
    const next = new URLSearchParams(params)
    next.delete('platform')
    setParams(next)
  }

  return (
    <div className="space-y-5">
      <FadeIn>
        <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="live-dot" />
              <span className="hud-label hud-label-mint">Opportunity radar</span>
            </div>
            <h1 className="display mt-2 text-[2rem] font-semibold leading-[1.02] text-[#eef6ff] sm:text-[2.35rem]">
              {state.opportunities.length > 0 ? 'Every open survey, already ranked.' : 'The radar is armed.'}
            </h1>
            <p className="mt-2 max-w-2xl text-[0.8rem] leading-relaxed text-[#8ea3c2]">
              Twenty-eight adapters are linked. {state.system.cycle.authenticated} sessions are authenticated, so the
              hub is in {state.system.cycle.mode}-run. Add a storage-state session to let the live cycle index and claim.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              aria-pressed={autoDispatch}
              onClick={() => {
                const next = !autoDispatch
                setAutoDispatch(next)
                push(
                  next ? 'Auto-dispatch preview on' : 'Auto-dispatch preview off',
                  'Saved locally. The engine dispatch policy is configured in the bot workflow, not this static page.',
                  next ? 'ok' : 'warn',
                )
              }}
              className={cn(
                'inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-[0.64rem] font-bold uppercase tracking-[0.09em] transition-colors',
                autoDispatch
                  ? 'border-mint/25 bg-mint/[0.07] text-[#c9ffe4]'
                  : 'border-white/10 bg-white/[0.02] text-[#8ea3c2]',
              )}
            >
              <span className={cn('h-1.5 w-1.5 rounded-full', autoDispatch ? 'bg-mint shadow-[0_0_8px_rgba(93,255,178,0.9)]' : 'bg-steel')} />
              auto-dispatch preview {autoDispatch ? 'on' : 'off'}
            </button>
            <button
              type="button"
              className="button-ghost"
              onClick={() => {
                refresh()
                push('Ledger refreshed', 'Fetched the latest committed state ledger.', 'info')
              }}
            >
              <RefreshCw size={13} className={cn(refreshing && 'animate-spin')} /> Refresh feed
            </button>
            <Link to="/missions" className="button-primary">
              <Radar size={13} /> Mission control
            </Link>
          </div>
        </div>
      </FadeIn>

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {[
          { label: 'In queue', value: num(statusCounts.queued), hint: 'auto-ranked', icon: Radar, accent: '#3db7ff' },
          { label: 'Agent-held', value: num(statusCounts.assigned + statusCounts.running), hint: 'routes locked', icon: Bot, accent: '#a06bff' },
          { label: 'Avg fit score', value: avgFit, hint: 'profile match', icon: Target, accent: '#5dffb2' },
          { label: 'Expiring soon', value: num(expiringSoon), hint: 'under 25 minutes', icon: Clock3, accent: '#ffd166' },
        ].map((item, i) => (
          <FadeIn key={item.label} delay={0.03 * i}>
            <Panel className="p-4" interactive>
              <div className="flex items-start justify-between">
                <div>
                  <div className="hud-label">{item.label}</div>
                  <div className="num mt-1.5 text-[1.35rem] font-semibold text-[#f0f7ff]">{item.value}</div>
                  <div className="mt-0.5 text-[0.68rem] text-[#7e93b5]">{item.hint}</div>
                </div>
                <span
                  className="grid h-8 w-8 place-items-center rounded-xl border"
                  style={{ color: item.accent, borderColor: `${item.accent}33`, background: `${item.accent}0f` }}
                >
                  <item.icon size={15} />
                </span>
              </div>
            </Panel>
          </FadeIn>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-3 xl:grid-cols-12">
        <FadeIn delay={0.12} className="xl:col-span-8">
          <Panel className="overflow-hidden">
            <div className="border-b border-white/5 p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <SectionHeading
                  label="Live queue"
                  title="Ranked opportunity feed"
                  hint={hasSignals ? `${filtered.length} of ${state.opportunities.length} signals · sorted by fit` : 'No signals indexed · awaiting first live cycle'}
                />
                {hasSignals && (
                  <Tabs
                    value={status}
                    onChange={setStatus}
                    tabs={[
                      { value: 'all', label: 'All', count: statusCounts.all },
                      { value: 'queued', label: 'Queued', count: statusCounts.queued },
                      { value: 'assigned', label: 'Assigned', count: statusCounts.assigned },
                      { value: 'running', label: 'Running', count: statusCounts.running },
                    ]}
                  />
                )}
              </div>
              {hasSignals && (
              <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                <div className="flex flex-1 items-center gap-2 rounded-xl border border-white/8 bg-[#070d16]/70 px-3 py-2">
                  <Search size={13} className="text-[#6f86a8]" />
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    aria-label="Search survey titles"
                    placeholder="Search survey titles…"
                    className="w-full bg-transparent text-[0.72rem] text-[#d8e7fb] outline-none placeholder:text-[#6f86a8]"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <div className="relative">
                    <Filter size={12} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[#6f86a8]" />
                    <select
                      aria-label="Filter by category"
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="h-[34px] appearance-none rounded-xl border border-white/8 bg-[#070d16] pl-7 pr-7 text-[0.66rem] text-[#a9bdd8] outline-none"
                    >
                      {categories.map((c) => (
                        <option key={c} value={c}>
                          {c === 'all' ? 'All categories' : c}
                        </option>
                      ))}
                    </select>
                    <ChevronRight size={11} className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 rotate-90 text-[#6f86a8]" />
                  </div>
                  <select
                    aria-label="Filter by platform"
                    value={platformId}
                    onChange={(e) => {
                      const next = new URLSearchParams(params)
                      next.set('platform', e.target.value)
                      setParams(next)
                    }}
                    className="h-[34px] max-w-[150px] rounded-xl border border-white/8 bg-[#070d16] px-2.5 text-[0.66rem] text-[#a9bdd8] outline-none"
                  >
                    <option value="all">All platforms</option>
                    {state.platforms.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                  {filtersActive && (
                    <button
                      type="button"
                      onClick={() => {
                        setCategory('all')
                        setQuery('')
                        clearPlatform()
                      }}
                      className="icon-button h-[34px] w-[34px]"
                      aria-label="Clear filters"
                    >
                      <X size={13} />
                    </button>
                  )}
                </div>
              </div>
              )}
            </div>

            {filtered.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] border-collapse">
                <thead>
                  <tr className="border-b border-white/5 text-left">
                    {['Opportunity', 'Platform', 'Reward', 'Window', 'Fit', 'Status', 'Agent'].map((h, i) => (
                      <th
                        key={h}
                        className={cn(
                          'hud-label px-4 py-2.5 font-bold',
                          i === 2 && 'text-right',
                          i === 3 && 'text-right',
                          i === 4 && 'text-center',
                          i === 5 && 'text-center',
                          i === 6 && 'text-right',
                        )}
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtered.slice(0, 24).map((o) => {
                    const platform = platformMap.get(o.platformId)
                    const minutesLeft = Math.max(0, Math.round((new Date(o.expiresAt).getTime() - now) / 60000))
                    return (
                      <tr
                        key={o.id}
                        tabIndex={0}
                        aria-label={`Open ${o.title}`}
                        className="table-row cursor-pointer border-b border-white/[0.035] focus-visible:outline focus-visible:outline-2 focus-visible:outline-mint/60"
                        onClick={() => setSelected(o)}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter' || event.key === ' ') {
                            event.preventDefault()
                            setSelected(o)
                          }
                        }}
                      >
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2.5">
                            {platform && <PlatformGlyph short={platform.short} color={platform.color} size={28} />}
                            <div className="min-w-0">
                              <div className="max-w-[250px] truncate text-[0.72rem] font-semibold text-[#d3e2f6]">
                                {o.title}
                              </div>
                              <div className="mt-0.5 flex items-center gap-1.5 text-[0.64rem] text-[#7e93b5]">
                                <span>{o.category}</span>
                                <span>·</span>
                                <span>{o.minutes} min</span>
                                <span>·</span>
                                <span className="font-mono">{o.id}</span>
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="text-[0.66rem] text-[#a9bdd8]">{platform?.name}</div>
                          <div className="mt-0.5 flex items-center gap-1 text-[0.64rem] text-[#7e93b5]">
                            <StatusDot tone={platform?.authState === 'authenticated' ? 'mint' : 'electric'} />
                            <span className="max-w-[130px] truncate">{platform?.focus}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="num text-[0.74rem] font-semibold text-mint">{money(o.reward)}</div>
                          <div className="text-[0.72rem] text-[#7e93b5]">{o.attentionChecks} checks</div>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="num text-[0.68rem] text-[#c8d8ed]">{minutesLeft}m</div>
                          <div className="text-[0.72rem] text-[#7e93b5]">to expiry</div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="mx-auto w-[58px]">
                            <div className="num text-center text-[0.66rem] text-[#d3e2f6]">{o.fit}</div>
                            <Progress
                              value={o.fit}
                              height={3}
                              color={o.fit > 90 ? '#5dffb2' : o.fit > 80 ? '#3db7ff' : '#ffd166'}
                              className="mt-1"
                            />
                          </div>
                        </td>
                        <td className="px-4 py-3 text-center">
                          <Badge tone={statusTone[o.status]}>{o.status}</Badge>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="font-mono text-[0.7rem] text-[#a9bdd8]">{o.workerId ?? '—'}</div>
                          <div className="text-[0.72rem] text-[#7e93b5]">{o.workerId ? 'route locked' : 'open'}</div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            )}
            {filtered.length === 0 && (
              <EmptyState
                icon={hasSignals ? Filter : Radar}
                title={hasSignals ? 'No opportunities match this filter.' : 'No signals indexed yet.'}
                body={
                  hasSignals
                    ? 'Clear the filters to return to the full ranked feed.'
                    : 'The 28 adapters are linked. Authenticate a session, then wait for the next 30-minute cycle to populate the feed.'
                }
                action={
                  hasSignals ? (
                    <button
                      type="button"
                      className="button-ghost"
                      onClick={() => {
                        setCategory('all')
                        setQuery('')
                        clearPlatform()
                      }}
                    >
                      Clear filters
                    </button>
                  ) : (
                    <Link to="/setup" className="button-primary">
                      <Radar size={13} /> Connect session
                    </Link>
                  )
                }
              />
            )}
            <div className="flex items-center justify-between border-t border-white/5 px-4 py-2.5">
              <span className="text-[0.68rem] text-[#7e93b5]">
                {hasSignals ? `Showing ${Math.min(24, filtered.length)} · dedupe and expiring filters applied` : 'No signals indexed yet'}
              </span>
              <span className="flex items-center gap-1.5 text-[0.68rem] text-[#6f86a8]">
                <span className="live-dot" /> {hasSignals ? nextCycle : `${state.platforms.length} adapters linked`}
              </span>
            </div>
          </Panel>
        </FadeIn>

        <div className="space-y-3 xl:col-span-4">
          <FadeIn delay={0.15}>
            <Panel className="p-4">
              <SectionHeading label="Cycle geometry" title="Discovery cadence" hint="30-minute bot cycle" />
              <div className="mt-4 flex items-center gap-4">
                <Ring value={state.system.cycle.authenticated > 0 ? 100 : 0} size={88} stroke={5} color="#3db7ff">
                  <div className="text-center">
                    <div className="num text-[0.98rem] font-semibold text-[#eff8ff]">{state.system.cycle.authenticated}</div>
                    <div className="text-[0.72rem] uppercase tracking-[0.14em] text-[#6f86a8]">auth</div>
                  </div>
                </Ring>
                <div className="flex-1 space-y-2">
                  {[
                    { label: 'Rails linked', value: `${state.platforms.length}/${state.platforms.length}` },
                    { label: 'Cycle interval', value: '30 min' },
                    { label: 'Dedupe mode', value: 'on' },
                    { label: 'Listing lag', value: state.opportunities.length > 0 ? 'live' : '—' },
                  ].map((row) => (
                    <div key={row.label} className="flex items-center justify-between text-[0.72rem]">
                      <span className="text-[#7e93b5]">{row.label}</span>
                      <span className="num text-[#d3e2f6]">{row.value}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="mt-4 rounded-xl border border-mint/15 bg-mint/[0.04] p-3">
                <div className="flex items-center gap-1.5">
                  <Sparkles size={12} className="text-mint" />
                  <span className="text-[0.64rem] font-semibold text-[#c9ffe4]">Dry-run now, live on session</span>
                </div>
                <p className="mt-1 text-[0.7rem] leading-relaxed text-[#7f9a92]">
                  {state.system.cycle.authenticated === 0
                    ? 'Add one storage-state session and the next cycle rotates across any rails you authenticate.'
                    : 'The live cycle rotates across authenticated rails. No agent waits on a dry rail.'}
                </p>
              </div>
            </Panel>
          </FadeIn>

          <FadeIn delay={0.18}>
            <Panel className="p-4">
              <SectionHeading label="Category mix" title="Where the volume is" hint="Last 30 days" />
              {state.categoryShare.length > 0 ? (
                <div className="mt-2 flex items-center gap-3">
                  <div className="h-[124px] w-[124px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={state.categoryShare}
                          dataKey="value"
                          nameKey="name"
                          innerRadius={38}
                          outerRadius={58}
                          paddingAngle={2}
                          stroke="none"
                        >
                          {state.categoryShare.map((entry) => (
                            <Cell key={entry.name} fill={entry.color} fillOpacity={0.85} />
                          ))}
                        </Pie>
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="flex-1 space-y-1.5">
                    {state.categoryShare.slice(0, 5).map((entry) => (
                      <div key={entry.name} className="flex items-center gap-1.5 text-[0.68rem]">
                        <span className="h-1.5 w-1.5 rounded-full" style={{ background: entry.color }} />
                        <span className="flex-1 text-[#8ea3c2]">{entry.name}</span>
                        <span className="num text-[#cfe0f6]">{entry.value}%</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="mt-2 flex h-[124px] items-center justify-center rounded-xl border border-white/6 bg-white/[0.015] text-center">
                  <div>
                    <div className="text-[0.66rem] font-semibold text-[#a9bdd8]">No category data yet</div>
                    <div className="mt-0.5 text-[0.66rem] text-[#7e93b5]">Populates from discovered opportunities.</div>
                  </div>
                </div>
              )}
            </Panel>
          </FadeIn>

          <FadeIn delay={0.21}>
            <Panel className="p-4">
              <SectionHeading label="Dispatch doctrine" title="Configured selection rules" hint="Applied by the live engine" />
              <div className="mt-3 space-y-2">
                {[
                  ['Fit score', '≥ 82 required', 'mint'],
                  ['Reward efficiency', '≥ $0.24 / minute', 'electric'],
                  ['Expiry urgency', 'under 30m boosted', 'amber'],
                  ['Profile match', 'hard screeners filtered', 'mint'],
                ].map(([label, value, tone]) => (
                  <div key={label} className="flex items-center justify-between rounded-lg border border-white/6 bg-white/[0.02] px-2.5 py-2">
                    <span className="flex items-center gap-1.5 text-[0.72rem] text-[#8ea3c2]">
                      <StatusDot tone={tone} />
                      {label}
                    </span>
                    <span className="text-[0.7rem] font-semibold text-[#d3e2f6]">{value}</span>
                  </div>
                ))}
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-white/5 pt-2.5 text-[0.68rem]">
                <span className="text-[#7e93b5]">Queue depth</span>
                <span className="num text-mint">{num(statusCounts.queued)} queued now</span>
              </div>
            </Panel>
          </FadeIn>
        </div>
      </div>

      {selected && (
        <OpportunityDetail
          opportunity={selected}
          platform={platformMap.get(selected.platformId)}
          onClose={closeSelected}
        />
      )}
    </div>
  )
}
