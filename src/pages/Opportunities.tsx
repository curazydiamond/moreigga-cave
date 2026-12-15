import { AnimatePresence, motion } from 'framer-motion'
import {
  ExternalLink,
  Filter,
  Radar,
  RefreshCw,
  Search,
  X,
  Zap,
} from 'lucide-react'
import { useCallback, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { EmptyState } from '../components/EmptyState'
import { useToast } from '../components/Toast'
import {
  Badge,
  FadeIn,
  PageHeader,
  Panel,
  PlatformGlyph,
  SectionHeading,
  Tabs,
} from '../components/ui'
import { cn, money, timeAgo } from '../lib/format'
import { useData, useNow } from '../lib/store'
import { useModalFocus } from '../lib/useModalFocus'
import type { Opportunity } from '../lib/types'

type StatusFilter = 'all' | 'queued' | 'assigned' | 'running'

const statusTone: Record<Opportunity['status'], 'mint' | 'electric' | 'amber'> = {
  queued: 'amber',
  assigned: 'electric',
  running: 'mint',
  expired: 'amber',
}

function OpportunityDrawer({ opportunity, onClose }: { opportunity: Opportunity; onClose: () => void }) {
  const { state } = useData()
  const { push } = useToast()
  const now = useNow(30_000)
  const ref = useRef<HTMLElement>(null)
  useModalFocus(ref, true, onClose)
  const platform = state?.platforms.find((item) => item.id === opportunity.platformId)
  const minutesLeft = Math.max(0, Math.round((new Date(opportunity.expiresAt).getTime() - now) / 60000))

  const copyRequest = async () => {
    try {
      await navigator.clipboard.writeText(
        JSON.stringify(
          {
            opportunityId: opportunity.id,
            platformId: opportunity.platformId,
            workerId: opportunity.workerId ?? 'auto',
            requestedAt: new Date().toISOString(),
          },
          null,
          2,
        ),
      )
      push('Dispatch request copied', 'Paste it into the bot control flow. The static hub does not write to the queue.', 'info')
    } catch {
      push('Clipboard unavailable', 'Open the provider rail and claim the survey there.', 'warn')
    }
    onClose()
  }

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
          ref={ref}
          role="dialog"
          aria-modal="true"
          aria-label="Opportunity details"
          tabIndex={-1}
          initial={{ x: 420 }}
          animate={{ x: 0 }}
          exit={{ x: 430 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          className="absolute inset-y-0 right-0 w-[min(420px,100vw)] overflow-y-auto border-l border-white/10 bg-[#070b13] p-5"
          onClick={(event) => event.stopPropagation()}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="text-[0.64rem] font-semibold uppercase tracking-[0.12em] text-[#8ea3c2]">Opportunity</span>
              <Badge tone={statusTone[opportunity.status]}>{opportunity.status}</Badge>
            </div>
            <button type="button" className="icon-button" onClick={onClose} aria-label="Close opportunity">
              <X size={15} />
            </button>
          </div>

          <div className="mt-5 flex items-start gap-3">
            {platform && <PlatformGlyph short={platform.short} color={platform.color} size={38} />}
            <div>
              <div className="text-[0.66rem] text-[#7e93b5]">{platform?.name}</div>
              <h2 className="display mt-0.5 text-[1.08rem] font-semibold leading-snug text-[#edf5ff]">{opportunity.title}</h2>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2">
            {[
              { label: 'Reward', value: money(opportunity.reward) },
              { label: 'Est. time', value: `${opportunity.minutes}m` },
              { label: 'Expires', value: `${minutesLeft}m` },
            ].map((item) => (
              <div key={item.label} className="rounded-lg border border-white/[0.07] bg-white/[0.02] px-2.5 py-2">
                <div className="text-[0.6rem] text-[#7e93b5]">{item.label}</div>
                <div className="num mt-0.5 text-[0.78rem] font-semibold text-[#e6f1ff]">{item.value}</div>
              </div>
            ))}
          </div>

          <div className="mt-4 flex flex-wrap gap-1.5">
            {[opportunity.category, ...opportunity.tags].map((tag) => (
              <span key={tag} className="chip">{tag}</span>
            ))}
          </div>

          <div className="mt-5 space-y-2 text-[0.7rem]">
            <div className="flex justify-between gap-3 rounded-lg border border-white/[0.07] px-3 py-2">
              <span className="text-[#7e93b5]">Attention checks</span>
              <span className="text-[#cfe0f6]">{opportunity.attentionChecks}</span>
            </div>
            <div className="flex justify-between gap-3 rounded-lg border border-white/[0.07] px-3 py-2">
              <span className="text-[#7e93b5]">Assignment</span>
              <span className="font-mono text-[0.66rem] text-[#cfe0f6]">{opportunity.workerId ?? 'Unassigned'}</span>
            </div>
            <div className="flex justify-between gap-3 rounded-lg border border-white/[0.07] px-3 py-2">
              <span className="text-[#7e93b5]">Discovered</span>
              <span className="text-[#cfe0f6]">{timeAgo(opportunity.discoveredAt)}</span>
            </div>
          </div>

          <div className="mt-5 flex gap-2">
            <button type="button" className="button-primary flex-1" onClick={copyRequest}>
              <Zap size={13} /> Copy dispatch request
            </button>
            {platform && (
              <a href={platform.url} target="_blank" rel="noreferrer noopener" className="button-ghost">
                Open rail <ExternalLink size={11} />
              </a>
            )}
          </div>
        </motion.aside>
      </motion.div>
    </AnimatePresence>
  )
}

export function Opportunities() {
  const { state, refresh, refreshing } = useData()
  const [params, setParams] = useSearchParams()
  const [status, setStatus] = useState<StatusFilter>('all')
  const [category, setCategory] = useState('all')
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState<Opportunity | null>(null)
  const now = useNow(30_000)
  const closeSelected = useCallback(() => setSelected(null), [])

  if (!state) return null

  const platformId = params.get('platform') ?? 'all'
  const hasSignals = state.opportunities.length > 0
  const authenticated = state.system.cycle.authenticated
  const platformMap = new Map(state.platforms.map((platform) => [platform.id, platform]))
  const categories = ['all', ...Array.from(new Set(state.opportunities.map((item) => item.category)))]
  const statusCounts = {
    all: state.opportunities.length,
    queued: state.opportunities.filter((item) => item.status === 'queued').length,
    assigned: state.opportunities.filter((item) => item.status === 'assigned').length,
    running: state.opportunities.filter((item) => item.status === 'running').length,
  }
  const filtersActive = platformId !== 'all' || category !== 'all' || query.trim().length > 0
  const filtered = state.opportunities.filter((item) => {
    if (status !== 'all' && item.status !== status) return false
    if (platformId !== 'all' && item.platformId !== platformId) return false
    if (category !== 'all' && item.category !== category) return false
    if (query && !item.title.toLowerCase().includes(query.toLowerCase())) return false
    return true
  })

  const clearFilters = () => {
    setCategory('all')
    setQuery('')
    const next = new URLSearchParams(params)
    next.delete('platform')
    setParams(next)
  }

  return (
    <div className="space-y-5">
      <FadeIn>
        <PageHeader
          eyebrow="Discovery"
          title="Opportunities"
          description={
            hasSignals
              ? `${state.opportunities.length} signals indexed across ${state.platforms.length} adapters.`
              : `${state.platforms.length} adapters linked. The next live cycle will populate the feed.`
          }
          actions={
            hasSignals || authenticated > 0 ? (
              <button type="button" className="button-ghost" onClick={refresh}>
                <RefreshCw size={13} className={cn(refreshing && 'animate-spin')} /> Refresh
              </button>
            ) : undefined
          }
        />
      </FadeIn>

      {!hasSignals ? (
        <FadeIn delay={0.04}>
          <Panel className="p-4">
            <EmptyState
              icon={Radar}
              title="No opportunities yet"
              body="Set up a session and the next 30-minute cycle will discover and rank available surveys."
              action={
                <Link to="/setup" className="button-primary">
                  Set up session
                </Link>
              }
            />
            <div className="mt-2 grid grid-cols-1 gap-2 border-t border-white/[0.06] pt-4 sm:grid-cols-3">
              {[
                ['1', 'Session', 'Authenticate a platform with a storage state.'],
                ['2', 'Cycle', 'Discovery runs on the next 30-minute cycle.'],
                ['3', 'Feed', 'Ranked surveys with reward, fit, and expiry.'],
              ].map(([step, title, body]) => (
                <div key={step} className="rounded-lg border border-white/[0.06] px-3 py-2.5">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[0.62rem] text-[#7e93b5]">0{step}</span>
                    <span className="text-[0.7rem] font-medium text-[#d8e7fb]">{title}</span>
                  </div>
                  <p className="mt-1 text-[0.64rem] leading-relaxed text-[#7e93b5]">{body}</p>
                </div>
              ))}
            </div>
          </Panel>
        </FadeIn>
      ) : (
        <FadeIn delay={0.04}>
          <Panel className="overflow-hidden">
            <div className="border-b border-white/[0.06] p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <SectionHeading
                  label="Ranked feed"
                  title="Available surveys"
                  hint={`${filtered.length} of ${state.opportunities.length} · sorted by fit`}
                />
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
              </div>
              <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                <div className="flex flex-1 items-center gap-2 rounded-lg border border-white/[0.08] bg-white/[0.02] px-3 py-2">
                  <Search size={13} className="text-[#6f86a8]" />
                  <input
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    aria-label="Search survey titles"
                    placeholder="Search surveys…"
                    className="w-full bg-transparent text-[0.72rem] text-[#d8e7fb] outline-none placeholder:text-[#6f86a8]"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <div className="relative">
                    <Filter size={12} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[#6f86a8]" />
                    <select
                      aria-label="Filter by category"
                      value={category}
                      onChange={(event) => setCategory(event.target.value)}
                      className="h-[34px] appearance-none rounded-lg border border-white/[0.08] bg-[#070d16] pl-7 pr-7 text-[0.68rem] text-[#a9bdd8] outline-none"
                    >
                      {categories.map((item) => (
                        <option key={item} value={item}>{item === 'all' ? 'All categories' : item}</option>
                      ))}
                    </select>
                  </div>
                  <select
                    aria-label="Filter by platform"
                    value={platformId}
                    onChange={(event) => {
                      const next = new URLSearchParams(params)
                      next.set('platform', event.target.value)
                      setParams(next)
                    }}
                    className="h-[34px] max-w-[160px] rounded-lg border border-white/[0.08] bg-[#070d16] px-2.5 text-[0.68rem] text-[#a9bdd8] outline-none"
                  >
                    <option value="all">All platforms</option>
                    {state.platforms.map((platform) => (
                      <option key={platform.id} value={platform.id}>{platform.name}</option>
                    ))}
                  </select>
                  {filtersActive && (
                    <button type="button" className="icon-button h-[34px] w-[34px]" onClick={clearFilters} aria-label="Clear filters">
                      <X size={13} />
                    </button>
                  )}
                </div>
              </div>
            </div>

            {filtered.length === 0 ? (
              <EmptyState
                icon={Filter}
                title="No matches"
                body="Adjust the filters to return to the full ranked feed."
                action={<button type="button" className="button-ghost" onClick={clearFilters}>Clear filters</button>}
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] border-collapse">
                  <thead>
                    <tr className="border-b border-white/[0.06] text-left">
                      {['Opportunity', 'Platform', 'Reward', 'Expires', 'Status', 'Agent'].map((header, index) => (
                        <th
                          key={header}
                          className={cn(
                            'px-4 py-2.5 text-[0.62rem] font-semibold uppercase tracking-[0.1em] text-[#7e93b5]',
                            (index === 2 || index === 3 || index === 5) && 'text-right',
                          )}
                        >
                          {header}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.slice(0, 40).map((opportunity) => {
                      const platform = platformMap.get(opportunity.platformId)
                      const minutesLeft = Math.max(0, Math.round((new Date(opportunity.expiresAt).getTime() - now) / 60000))
                      return (
                        <tr
                          key={opportunity.id}
                          tabIndex={0}
                          aria-label={`Open ${opportunity.title}`}
                          className="table-row cursor-pointer border-b border-white/[0.04]"
                          onClick={() => setSelected(opportunity)}
                          onKeyDown={(event) => {
                            if (event.key === 'Enter' || event.key === ' ') {
                              event.preventDefault()
                              setSelected(opportunity)
                            }
                          }}
                        >
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2.5">
                              {platform && <PlatformGlyph short={platform.short} color={platform.color} size={26} />}
                              <div className="min-w-0">
                                <div className="max-w-[320px] truncate text-[0.72rem] font-medium text-[#d8e7fb]">{opportunity.title}</div>
                                <div className="mt-0.5 text-[0.6rem] text-[#7e93b5]">
                                  {opportunity.category} · {opportunity.minutes} min · fit {opportunity.fit}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-[0.68rem] text-[#a9bdd8]">{platform?.name}</td>
                          <td className="px-4 py-3 text-right num text-[0.72rem] font-semibold text-mint">{money(opportunity.reward)}</td>
                          <td className="px-4 py-3 text-right num text-[0.68rem] text-[#c8d8ed]">{minutesLeft}m</td>
                          <td className="px-4 py-3 text-right"><Badge tone={statusTone[opportunity.status]}>{opportunity.status}</Badge></td>
                          <td className="px-4 py-3 text-right font-mono text-[0.62rem] text-[#a9bdd8]">{opportunity.workerId ?? '—'}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
            <div className="border-t border-white/[0.06] px-4 py-2.5 text-[0.62rem] text-[#7e93b5]">
              Select a row for details. The hub copies dispatch requests; the bot cycle performs the claim.
            </div>
          </Panel>
        </FadeIn>
      )}

      {selected && <OpportunityDrawer opportunity={selected} onClose={closeSelected} />}
    </div>
  )
}
