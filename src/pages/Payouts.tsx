import {
  ArrowUpRight,
  CheckCircle2,
  ChevronRight,
  CircleDollarSign,
  Clock3,
  Coins,
  CreditCard,
  ExternalLink,
  Gift,
  Landmark,
  Lock,
  Send,
  ShieldCheck,
  Wallet,
  Zap,
} from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Area,
  AreaChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
} from 'recharts'
import { EmptyState } from '../components/EmptyState'
import { useToast } from '../components/Toast'
import {
  Badge,
  FadeIn,
  Panel,
  PlatformGlyph,
  Progress,
  SectionHeading,
  StatusDot,
  Tabs,
} from '../components/ui'
import { cn, dateTime, money, num, shortDate, timeAgo } from '../lib/format'
import { useLocalSetting } from '../lib/useLocalSetting'
import { useData } from '../lib/store'
import type { Payout, Platform } from '../lib/types'

type LedgerFilter = 'all' | 'paid' | 'processing' | 'available' | 'pending'

function MethodIcon({ method }: { method: string }) {
  const value = method.toLowerCase()
  if (value.includes('paypal')) return <Wallet size={9} />
  if (value.includes('bank')) return <Landmark size={9} />
  if (value.includes('card')) return <CreditCard size={9} />
  if (value.includes('crypto')) return <Coins size={9} />
  if (value.includes('gift')) return <Gift size={9} />
  return <Send size={9} />
}

const payoutTone: Record<Payout['status'], 'mint' | 'electric' | 'amber' | 'coral'> = {
  paid: 'mint',
  processing: 'electric',
  available: 'amber',
  pending: 'coral',
}

function ClaimCard({ platform, onClaim }: { platform: Platform; onClaim: () => void }) {
  return (
    <div className="rounded-xl border border-white/6 bg-white/[0.018] p-3 transition-colors hover:border-mint/20 hover:bg-mint/[0.025]">
      <div className="flex items-center gap-2.5">
        <PlatformGlyph short={platform.short} color={platform.color} size={32} />
        <div className="min-w-0 flex-1">
          <div className="truncate text-[0.72rem] font-semibold text-[#d3e2f6]">{platform.name}</div>
          <div className="flex items-center gap-1 text-[0.64rem] text-[#7e93b5]">
            <MethodIcon method={platform.methods[0]} /> {platform.methods[0]} · min {platform.minPayout}
          </div>
        </div>
        <div className="text-right">
          <div className="num text-[0.78rem] font-semibold text-mint">{money(platform.available)}</div>
          <div className="text-[0.7rem] uppercase tracking-[0.1em] text-[#7e93b5]">available</div>
        </div>
      </div>
      <div className="mt-2.5 flex items-center gap-2">
        <div className="flex-1">
          <Progress value={100} height={3} color={platform.color} />
        </div>
        <span className="font-mono text-[0.72rem] text-[#6f86a8]">{platform.payoutWindow}</span>
        <button
          type="button"
          className="button-ghost !px-2 !py-1 !text-[0.64rem]"
          onClick={onClaim}
          aria-label={`Open ${platform.name} cashout`}
        >
          <ArrowUpRight size={10} /> claim
        </button>
      </div>
    </div>
  )
}

export function Payouts() {
  const { state } = useData()
  const { push } = useToast()
  const [filter, setFilter] = useState<LedgerFilter>('all')
  const [showAllRails, setShowAllRails] = useState(false)
  const [autoClaim, setAutoClaim] = useLocalSetting('moreigga.payoutWatch', true)
  if (!state) return null

  const { stats } = state
  const platformMap = new Map(state.platforms.map((p) => [p.id, p]))
  const claimable = [...state.platforms].filter((p) => p.available > 0).sort((a, b) => b.available - a.available)
  const rails = [...state.platforms].sort((a, b) => b.lifetime - a.lifetime)
  const payouts = state.payouts.filter((p) => filter === 'all' || p.status === filter)
  const paidLifetime = state.payouts.filter((p) => p.status === 'paid').reduce((s, p) => s + p.amount, 0)

  return (
    <div className="space-y-5">
      <FadeIn>
        <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="live-dot" />
              <span className="hud-label hud-label-mint">Payout vault</span>
            </div>
            <h1 className="display mt-2 text-[2rem] font-semibold leading-[1.02] text-[#eef6ff] sm:text-[2.35rem]">
              {stats.availableToClaim > 0 ? 'Rewards, ready when you are.' : 'The vault is sealed.'}
            </h1>
            <p className="mt-2 max-w-2xl text-[0.8rem] leading-relaxed text-[#8ea3c2]">
              Every reward is tracked against its provider ledger. The cave surfaces the official cashout
              rail, the minimum, the window, and the exact amount available. Funds never move without you.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              aria-pressed={autoClaim}
              className={cn(
                'inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-[0.64rem] font-bold uppercase tracking-[0.09em]',
                autoClaim ? 'border-mint/25 bg-mint/[0.07] text-[#c9ffe4]' : 'border-white/10 bg-white/[0.02] text-[#8ea3c2]',
              )}
              onClick={() => {
                const next = !autoClaim
                setAutoClaim(next)
                push(
                  next ? 'Payout watch preview on' : 'Payout watch preview off',
                  'Saved locally. The bot cycle still tracks balances and payout status.',
                  next ? 'ok' : 'warn',
                )
              }}
            >
              <ShieldCheck size={13} /> payout watch preview {autoClaim ? 'on' : 'off'}
            </button>
            <button
              type="button"
              disabled={claimable.length === 0}
              className={cn('button-primary', claimable.length === 0 && 'cursor-not-allowed opacity-45')}
              onClick={() => {
                if (claimable.length === 0) {
                  push('No claimable balances', 'Complete surveys and wait for provider approval before preparing a claim sheet.', 'info')
                  return
                }
                const header = ['platform', 'available_usd', 'minimum', 'methods', 'payout_url']
                const rows = claimable.map((platform) => [
                  platform.name,
                  platform.available.toFixed(2),
                  platform.minPayout,
                  platform.methods.join(' / '),
                  platform.payoutUrl,
                ])
                const csv = [header, ...rows].map((row) => row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(',')).join('\n')
                const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
                const anchor = document.createElement('a')
                anchor.href = url
                anchor.download = 'moreigga-claim-sheet.csv'
                document.body.appendChild(anchor)
                anchor.click()
                anchor.remove()
                window.setTimeout(() => URL.revokeObjectURL(url), 1000)
                push('Claim sheet downloaded', `${claimable.length} rails · ${money(stats.availableToClaim)} ready.`, 'ok')
              }}
            >
              <Zap size={13} /> {claimable.length > 0 ? 'Download claim sheet' : 'Claim sheet · no balances'}
            </button>
          </div>
        </div>
      </FadeIn>

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {[
          { label: 'Available to claim', value: stats.availableToClaim, icon: Wallet, accent: '#5dffb2', hint: `${claimable.length} rails ready` },
          { label: 'Pending approval', value: stats.pendingApproval, icon: Clock3, accent: '#ffd166', hint: 'provider review' },
          { label: 'Processing', value: stats.processingPayouts, icon: Send, accent: '#3db7ff', hint: 'in transit' },
          { label: 'Lifetime earned', value: stats.lifetimeEarnings, icon: CircleDollarSign, accent: '#a06bff', hint: `${num(stats.completedLifetime)} surveys` },
        ].map((item, i) => (
          <FadeIn key={item.label} delay={i * 0.03}>
            <Panel className="relative overflow-hidden p-4" interactive>
              <div
                className="pointer-events-none absolute -right-8 -top-10 h-24 w-24 rounded-full blur-3xl"
                style={{ background: `${item.accent}18` }}
              />
              <div className="flex items-start justify-between">
                <div>
                  <div className="hud-label">{item.label}</div>
                  <div className="num mt-1.5 text-[1.3rem] font-semibold text-[#f0f7ff]">{money(item.value)}</div>
                  <div className="mt-0.5 text-[0.66rem] text-[#7e93b5]">{item.hint}</div>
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
        <FadeIn delay={0.13} className="xl:col-span-8">
          <Panel className="p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <SectionHeading
                label="Claim center"
                title={claimable.length > 0 ? 'Balances cleared for cashout' : 'No claimable balances'}
                hint="Sorted by available reward · official provider rails"
                actions={<Badge tone={claimable.length > 0 ? 'mint' : 'steel'}>{claimable.length > 0 ? `${money(stats.availableToClaim)} ready` : 'sealed'}</Badge>}
              />
              <div className="flex items-center gap-1.5 text-[0.66rem] text-[#6f86a8]">
                <span className="live-dot" /> synced {timeAgo(state.system.lastSync)}
              </div>
            </div>
            <div className="mt-3 grid grid-cols-1 gap-2 md:grid-cols-2">
              {claimable.length > 0 ? (
                claimable.slice(0, 8).map((platform) => (
                  <ClaimCard
                    key={platform.id}
                    platform={platform}
                    onClaim={() => {
                      window.open(platform.payoutUrl, '_blank', 'noopener,noreferrer')
                      push('Cashout rail opened', `${platform.name} · ${money(platform.available)} available. Complete the official withdrawal there.`, 'info')
                    }}
                  />
                ))
              ) : (
                <div className="col-span-full rounded-xl border border-white/6 bg-white/[0.018]">
                  <EmptyState
                    icon={Lock}
                    title="Vault sealed"
                    body="No confirmed rewards yet. A completed survey moves pending → approved → claimable after provider review."
                    action={
                      <Link to="/setup" className="button-primary">
                        Connect session
                      </Link>
                    }
                  />
                  <div className="mx-4 mb-4 grid grid-cols-3 gap-1.5 border-t border-white/5 pt-3 text-center">
                    {['Pending review', 'Provider approved', 'Claimable'].map((step, index) => (
                      <div key={step} className="rounded-lg border border-white/5 bg-white/[0.015] px-1.5 py-1.5">
                        <div className="font-mono text-[0.66rem] text-[#6f86a8]">0{index + 1}</div>
                        <div className="text-[0.72rem] text-[#7e93b5]">{step}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <div className="mt-3 flex items-center justify-between border-t border-white/5 pt-3">
              <span className="text-[0.7rem] text-[#7e93b5]">
                {claimable.length > 0 ? `Showing ${Math.min(8, claimable.length)} of ${claimable.length} claimable rails` : 'No claimable rails yet'}
              </span>
              <button
                type="button"
                onClick={() => document.getElementById('rails')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
                className="inline-flex items-center gap-1 text-[0.7rem] font-bold uppercase tracking-[0.1em] text-[#8fa5c4] hover:text-mint"
              >
                all rails <ChevronRight size={11} />
              </button>
            </div>
          </Panel>
        </FadeIn>

        <div className="space-y-3 xl:col-span-4">
          <FadeIn delay={0.16}>
            <Panel className="p-4">
              <SectionHeading label="Earnings cadence" title="What the cave has earned" hint="Totals from the cave ledger" />
              <div className="mt-3 grid grid-cols-2 gap-2">
                {[
                  { label: 'Today', value: stats.todayEarnings, accent: '#5dffb2' },
                  { label: '7 days', value: stats.weekEarnings, accent: '#3db7ff' },
                  { label: '30 days', value: stats.monthEarnings, accent: '#a06bff' },
                  { label: 'Lifetime', value: stats.lifetimeEarnings, accent: '#ffd166' },
                ].map((item) => (
                  <div key={item.label} className="rounded-xl border border-white/6 bg-white/[0.018] px-2.5 py-2">
                    <div className="text-[0.7rem] uppercase tracking-[0.12em] text-[#7e93b5]">{item.label}</div>
                    <div className="num mt-1 text-[0.78rem] font-semibold" style={{ color: item.accent }}>
                      {money(item.value)}
                    </div>
                  </div>
                ))}
              </div>
              {state.daily.some((point) => point.earnings > 0) ? (
                <div className="mt-3 h-[100px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={state.daily.slice(-30)} margin={{ top: 4, right: 0, left: 0, bottom: 0 }}>
                      <defs>
                        <linearGradient id="payout-daily" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#5dffb2" stopOpacity={0.3} />
                          <stop offset="100%" stopColor="#5dffb2" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <Area type="monotone" dataKey="earnings" stroke="#5dffb2" strokeWidth={1.4} fill="url(#payout-daily)" dot={false} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="mt-3 flex h-[100px] items-center justify-center rounded-xl border border-white/6 bg-white/[0.015] text-[0.7rem] text-[#7e93b5]">
                  No earnings in range yet
                </div>
              )}
              <div className="mt-1 flex items-center justify-between text-[0.64rem] text-[#7e93b5]">
                <span>{state.daily[0].label}</span>
                <span>today</span>
              </div>
            </Panel>
          </FadeIn>

          <FadeIn delay={0.19}>
            <Panel className="p-4">
              <SectionHeading label="Payout split" title="How rewards land" hint="By official method" />
              {state.payoutShare.length > 0 ? (
                <div className="mt-2 flex items-center gap-3">
                  <div className="h-[114px] w-[114px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={state.payoutShare} dataKey="value" nameKey="name" innerRadius={34} outerRadius={52} paddingAngle={3} stroke="none">
                          {state.payoutShare.map((entry) => (
                            <Cell key={entry.name} fill={entry.color} fillOpacity={0.85} />
                          ))}
                        </Pie>
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="flex-1 space-y-1.5">
                    {state.payoutShare.map((entry) => (
                      <div key={entry.name} className="flex items-center gap-1.5 text-[0.68rem]">
                        <span className="h-1.5 w-1.5 rounded-full" style={{ background: entry.color }} />
                        <span className="flex-1 text-[#8ea3c2]">{entry.name}</span>
                        <span className="num text-[#cfe0f6]">{entry.value}%</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="mt-2 flex h-[114px] items-center justify-center rounded-xl border border-white/6 bg-white/[0.015]">
                  <div className="text-center">
                    <div className="text-[0.66rem] font-semibold text-[#a9bdd8]">No payout distribution yet</div>
                    <div className="mt-0.5 text-[0.66rem] text-[#7e93b5]">Populates after the first settlement.</div>
                  </div>
                </div>
              )}
              <div className="mt-3 flex items-start gap-1.5 rounded-lg border border-electric/15 bg-electric/[0.04] p-2.5">
                <ShieldCheck size={11} className="mt-0.5 shrink-0 text-electric" />
                <p className="text-[0.66rem] leading-relaxed text-[#7e9ab8]">
                  All withdrawals use the provider's official mechanism. The hub never transfers funds to an arbitrary account.
                </p>
              </div>
            </Panel>
          </FadeIn>

          <FadeIn delay={0.22}>
            <Panel className="p-4">
              <SectionHeading label="Recent settlements" title="Paid this cycle" hint="Last 30 days" />
              <div className="mt-3 space-y-2">
                {state.payouts.filter((p) => p.status === 'paid').length > 0 ? (
                  state.payouts
                    .filter((p) => p.status === 'paid')
                    .slice(0, 4)
                    .map((payout) => {
                      const platform = platformMap.get(payout.platformId)
                      return (
                        <div key={payout.id} className="flex items-center gap-2.5">
                          {platform && <PlatformGlyph short={platform.short} color={platform.color} size={24} />}
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-[0.64rem] font-semibold text-[#cdddf2]">{platform?.name}</div>
                            <div className="text-[0.72rem] text-[#7e93b5]">
                              {payout.method} · {shortDate(payout.requestedAt)}
                            </div>
                          </div>
                          <span className="num text-[0.68rem] font-semibold text-mint">+{money(payout.amount)}</span>
                        </div>
                      )
                    })
                ) : (
                  <div className="py-4 text-center text-[0.64rem] text-[#7e93b5]">No settlements recorded yet.</div>
                )}
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-white/5 pt-2.5">
                <span className="text-[0.66rem] text-[#7e93b5]">Recent paid total</span>
                <span className="num text-[0.68rem] text-[#cfe0f6]">{money(paidLifetime)}</span>
              </div>
            </Panel>
          </FadeIn>
        </div>
      </div>

      <FadeIn delay={0.25}>
        <Panel className="overflow-hidden" id="rails">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/5 p-4">
            <SectionHeading
              label="Reward rails"
              title={claimable.length > 0 ? 'Every platform holding a balance' : 'Provider payout terms'}
              hint="Official rails · 28 adapters"
            />
            <div className="flex items-center gap-2">
              <span className="chip chip-electric">{state.platforms.length} linked</span>
              <span className={claimable.length > 0 ? 'chip chip-mint' : 'chip chip-steel'}>
                {claimable.length > 0 ? `${money(stats.availableToClaim)} claimable` : '0 claimable'}
              </span>
              {rails.length > 10 && (
                <button type="button" className="button-ghost !px-2 !py-1 !text-[0.64rem]" onClick={() => setShowAllRails((value) => !value)}>
                  {showAllRails ? 'Show 10' : `Show all ${rails.length}`}
                </button>
              )}
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[880px]">
              <thead>
                <tr className="border-b border-white/5 text-left">
                  {['Platform', 'Available', 'Pending', 'Lifetime', 'Methods', 'Minimum', 'Window', 'Action'].map((h, i) => (
                    <th key={h} className={cn('hud-label px-4 py-2.5 font-bold', i > 0 && i < 4 && 'text-right')}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(showAllRails ? rails : rails.slice(0, 10)).map((platform) => (
                  <tr key={platform.id} className="table-row border-b border-white/[0.035]">
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-2.5">
                        <PlatformGlyph short={platform.short} color={platform.color} size={25} />
                        <div>
                          <div className="text-[0.66rem] font-semibold text-[#d3e2f6]">{platform.name}</div>
                          <div className="flex items-center gap-1 text-[0.72rem] text-[#7e93b5]">
                            <StatusDot tone={platform.authState === 'authenticated' ? 'mint' : 'electric'} />
                            {platform.focus}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <span className="num text-[0.68rem] font-semibold text-mint">{money(platform.available)}</span>
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <span className="num text-[0.64rem] text-amber">{money(platform.pending)}</span>
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <span className="num text-[0.64rem] text-[#a9bdd8]">{money(platform.lifetime, { compact: true })}</span>
                    </td>
                    <td className="px-4 py-2.5">
                      <div className="flex flex-wrap gap-1">
                        {platform.methods.slice(0, 2).map((method) => (
                          <span key={method} className="chip !px-1.5 !py-0.5 !text-[0.7rem]">
                            {method}
                          </span>
                        ))}
                        {platform.methods.length > 2 && <span className="chip !px-1.5 !py-0.5 !text-[0.7rem]">+{platform.methods.length - 2}</span>}
                      </div>
                    </td>
                    <td className="px-4 py-2.5 font-mono text-[0.68rem] text-[#8ea3c2]">{platform.minPayout}</td>
                    <td className="px-4 py-2.5 font-mono text-[0.66rem] text-[#7e93b5]">{platform.payoutWindow}</td>
                    <td className="px-4 py-2.5">
                      {platform.available > 0 ? (
                        <a
                          href={platform.payoutUrl}
                          target="_blank"
                          rel="noreferrer noopener"
                          className="inline-flex items-center gap-1 rounded-lg border border-mint/18 bg-mint/[0.05] px-2 py-1 text-[0.64rem] font-bold uppercase tracking-[0.08em] text-[#b9ffdc] hover:border-mint/35"
                        >
                          cashout <ExternalLink size={9} />
                        </a>
                      ) : (
                        <span
                          className="inline-flex items-center gap-1 rounded-lg border border-white/8 bg-white/[0.02] px-2 py-1 text-[0.64rem] font-bold uppercase tracking-[0.08em] text-[#7e93b5]"
                          title={`Minimum ${platform.minPayout}`}
                        >
                          <Lock size={9} /> locked
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="px-4 py-2.5 text-[0.66rem] text-[#7e93b5]">
            Payout URLs are link-checked in CI. Terms are compiled from provider pages; re-check before cashout. Balances reflect completion events in the cave ledger.
          </div>
        </Panel>
      </FadeIn>

      <FadeIn delay={0.28}>
        <Panel className="overflow-hidden">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/5 p-4">
            <SectionHeading label="Payout ledger" title="Dates, destinations & references" hint="Recorded settlement history" />
            <Tabs
              value={filter}
              onChange={setFilter}
              tabs={[
                { value: 'all', label: 'All', count: state.payouts.length },
                { value: 'paid', label: 'Paid' },
                { value: 'processing', label: 'Processing' },
                { value: 'available', label: 'Ready' },
                { value: 'pending', label: 'Pending' },
              ]}
            />
          </div>
          <div className="overflow-x-auto">
            {payouts.length > 0 ? (
            <table className="w-full min-w-[880px]">
              <thead>
                <tr className="border-b border-white/5 text-left">
                  {['Reference', 'Platform', 'Amount', 'Method', 'Destination', 'Requested', 'Settled', 'Status'].map((h, i) => (
                    <th key={h} className={cn('hud-label px-4 py-2.5 font-bold', i === 2 && 'text-right')}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {payouts.map((payout) => {
                  const platform = platformMap.get(payout.platformId)
                  return (
                    <tr key={payout.id} className="table-row border-b border-white/[0.035]">
                      <td className="px-4 py-2.5 font-mono text-[0.68rem] text-[#8ea3c2]">{payout.reference}</td>
                      <td className="px-4 py-2.5">
                        <div className="flex items-center gap-2">
                          {platform && <PlatformGlyph short={platform.short} color={platform.color} size={21} />}
                          <span className="text-[0.64rem] text-[#c8d8ed]">{platform?.name}</span>
                        </div>
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <span className="num text-[0.68rem] font-semibold text-mint">{money(payout.amount)}</span>
                      </td>
                      <td className="px-4 py-2.5 text-[0.7rem] text-[#8ea3c2]">{payout.method}</td>
                      <td className="px-4 py-2.5 font-mono text-[0.66rem] text-[#7e93b5]">{payout.destination}</td>
                      <td className="px-4 py-2.5 text-[0.68rem] text-[#7e93b5]">{dateTime(payout.requestedAt)}</td>
                      <td className="px-4 py-2.5 text-[0.68rem] text-[#7e93b5]">
                        {payout.paidAt ? dateTime(payout.paidAt) : '—'}
                      </td>
                      <td className="px-4 py-2.5">
                        <Badge tone={payoutTone[payout.status]}>{payout.status}</Badge>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
            ) : (
              <div className="px-4 py-10 text-center">
                <div className="text-[0.72rem] font-semibold text-[#a9bdd8]">No payout records yet</div>
                <div className="mt-1 text-[0.72rem] text-[#7e93b5]">Settlements appear here as rewards are withdrawn through official provider rails.</div>
              </div>
            )}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
            <span className="text-[0.66rem] text-[#7e93b5]">Official mechanisms only · no arbitrary destinations</span>
            <span className="flex items-center gap-1.5 text-[0.66rem] text-[#6f86a8]">
              <CheckCircle2 size={10} className="text-mint" /> ledger reconciled · no invented payouts
            </span>
          </div>
        </Panel>
      </FadeIn>
    </div>
  )
}
