import {
  ArrowUpRight,
  CheckCircle2,
  ChevronRight,
  CircleDollarSign,
  Clock3,
  Gauge,
  Radar,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  Wallet,
  Zap,
} from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { cycleLabel, money, num, pct, timeAgo } from '../lib/format'
import { useData, useNow } from '../lib/store'
import type { LedgerEvent, Mission, Opportunity, Platform } from '../lib/types'
import { ActivationBanner } from '../components/ActivationBanner'
import {
  AnimatedNumber,
  Badge,
  Delta,
  FadeIn,
  MiniBars,
  Panel,
  PlatformGlyph,
  Progress,
  Ring,
  SectionHeading,
  Sparkline,
  Tabs,
} from '../components/ui'

const eventColor: Record<LedgerEvent['type'], string> = {
  discovery: '#3db7ff',
  assignment: '#a06bff',
  completion: '#5dffb2',
  attention: '#5dffb2',
  approval: '#5dffb2',
  payout: '#ffd166',
  system: '#8ea3c2',
}

function KpiCard({
  label,
  value,
  prefix,
  suffix,
  decimals = 0,
  icon: Icon,
  accent,
  footer,
  spark,
  bars,
  children,
}: {
  label: string
  value: number
  prefix?: string
  suffix?: string
  decimals?: number
  icon: typeof Wallet
  accent: string
  footer: React.ReactNode
  spark?: number[]
  bars?: number[]
  children?: React.ReactNode
}) {
  return (
    <Panel className="relative flex h-full flex-col overflow-hidden p-4" interactive>
      <div
        className="pointer-events-none absolute -right-8 -top-10 h-28 w-28 rounded-full blur-3xl"
        style={{ background: `${accent}1f` }}
      />
      <div className="flex items-start justify-between">
        <div>
          <div className="hud-label">{label}</div>
          <div className="mt-2 flex items-baseline gap-1">
            <AnimatedNumber
              value={value}
              prefix={prefix}
              suffix={suffix}
              decimals={decimals}
              className="num text-[1.55rem] font-semibold tracking-tight text-[#f0f7ff]"
            />
          </div>
        </div>
        <span
          className="grid h-8 w-8 place-items-center rounded-xl border"
          style={{ color: accent, borderColor: `${accent}33`, background: `${accent}0f` }}
        >
          <Icon size={15} strokeWidth={1.8} />
        </span>
      </div>
      <div className="mt-auto flex items-end justify-between gap-3 pt-3">
        <div className="min-w-0 text-[0.68rem] text-[#7e93b5]">{footer}</div>
        {spark && <Sparkline data={spark} color={accent} width={104} height={30} />}
        {bars && <MiniBars data={bars} color={accent} />}
      </div>
      {children}
    </Panel>
  )
}

function ChartTip({
  active,
  payload,
  label,
  metric = 'completed',
}: {
  active?: boolean
  payload?: Array<{ value?: number; payload?: { earnings?: number; completed?: number } }>
  label?: string
  metric?: 'completed' | 'earnings'
}) {
  if (!active || !payload?.length) return null
  const point = payload[0]?.payload
  return (
    <div className="panel-flat min-w-[150px] px-3 py-2.5">
      <div className="font-mono text-[0.7rem] uppercase tracking-[0.12em] text-[#7e93b5]">{label}</div>
      <div className="mt-1.5 flex items-center justify-between gap-4">
        <span className="text-[0.66rem] text-[#8ea3c2]">{metric === 'completed' ? 'Surveys' : 'Yield'}</span>
        <span className="num text-[0.78rem] font-semibold text-mint">
          {metric === 'completed' ? num(point?.completed ?? 0) : money(point?.earnings ?? 0)}
        </span>
      </div>
      {metric === 'completed' && (
        <div className="mt-1 flex items-center justify-between gap-4">
          <span className="text-[0.66rem] text-[#8ea3c2]">Yield</span>
          <span className="num text-[0.72rem] text-[#cfe0f6]">{money(point?.earnings ?? 0)}</span>
        </div>
      )}
    </div>
  )
}

function CaveCore({ throughput, goal, peak, agents, configured }: { throughput: number; goal: number; peak: number; agents: number; configured: number }) {
  const ratio = Math.min(100, (throughput / goal) * 100)
  return (
    <Panel className="relative overflow-hidden p-4">
      <SectionHeading
        label="Autonomy core"
        title="Cave reactor"
        hint={throughput > 0 ? 'Self-directed survey execution' : 'Dry-run — awaiting sessions'}
        actions={<Badge tone={throughput > 0 ? 'mint' : 'amber'}>{throughput > 0 ? 'live' : 'standby'}</Badge>}
      />
      <div className="relative mx-auto mt-3 max-w-[230px]">
        <div className="orbit-wrap">
          <div className="orbit-ring inset-[2%]" />
          <div className="orbit-ring-dashed orbit-ring inset-[11%]" />
          <div className="orbit-ring-dashed-rev orbit-ring inset-[22%]" />
          <div className="orbit-ring inset-[32%] border-electric/20" />
          <span className="orbit-node left-[8%] top-[46%]" />
          <span className="orbit-node-blue orbit-node right-[15%] top-[20%]" />
          <span className="orbit-node-purple orbit-node bottom-[15%] left-[24%]" />
          <div className="core-orb h-[42%] w-[42%]">
            <div className="text-center">
              <div className="num text-[1.15rem] font-semibold leading-none text-[#f2fffb] text-glow-mint">
                {throughput.toFixed(1)}
              </div>
              <div className="mt-1 text-[0.64rem] font-bold uppercase tracking-[0.18em] text-[#0d3d32]">per hour</div>
            </div>
          </div>
          <div className="absolute bottom-0 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-full border border-white/8 bg-[#070d16]/80 px-2 py-0.5">
            <span className={throughput > 0 ? 'live-dot' : 'h-1.5 w-1.5 rounded-full bg-amber'} />
            <span className="font-mono text-[0.72rem] text-[#8fa5c4]">{agents} active / {configured} configured</span>
          </div>
        </div>
      </div>
      <div className="mt-2">
        <div className="flex items-center justify-between text-[0.72rem]">
          <span className="text-[#7e93b5]">Throughput vs 60/hr objective</span>
          <span className="num font-semibold text-mint">{pct(ratio)}</span>
        </div>
        <Progress value={ratio} className="mt-1.5" />
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2">
        {[
          { label: 'Peak', value: `${peak.toFixed(0)}/hr` },
          { label: 'Active', value: String(agents) },
          { label: 'Configured', value: String(configured) },
        ].map((item) => (
          <div key={item.label} className="rounded-lg border border-white/6 bg-white/[0.02] px-2 py-1.5">
            <div className="text-[0.72rem] uppercase tracking-[0.12em] text-[#7e93b5]">{item.label}</div>
            <div className="num mt-0.5 text-[0.72rem] text-[#d7e6f9]">{item.value}</div>
          </div>
        ))}
      </div>
    </Panel>
  )
}

function SignalRow({ event, now }: { event: LedgerEvent; now: number }) {
  const color = eventColor[event.type] ?? '#8ea3c2'
  return (
    <div className="flex items-start gap-2.5 py-2">
      <span
        className="mt-1 grid h-5 w-5 shrink-0 place-items-center rounded-md border"
        style={{ color, borderColor: `${color}2e`, background: `${color}10` }}
      >
        {event.type === 'payout' ? (
          <CircleDollarSign size={10} />
        ) : event.type === 'attention' ? (
          <ShieldCheck size={10} />
        ) : event.type === 'completion' || event.type === 'approval' ? (
          <CheckCircle2 size={10} />
        ) : event.type === 'discovery' ? (
          <Radar size={10} />
        ) : (
          <Zap size={10} />
        )}
      </span>
      <div className="min-w-0 flex-1">
        <div className="text-[0.68rem] leading-snug text-[#c2d4ea]">{event.message}</div>
        <div className="mt-0.5 flex items-center gap-2 text-[0.66rem] text-[#6f86a8]">
          <span className="font-mono uppercase">{event.type}</span>
          <span>·</span>
          <span>{timeAgo(event.ts, now)}</span>
        </div>
      </div>
      {event.amount !== null && (
        <span className="num shrink-0 text-[0.66rem] font-medium text-mint">+{money(event.amount)}</span>
      )}
    </div>
  )
}

function PayoutRail({ platform }: { platform: Platform }) {
  return (
    <div className="flex items-center gap-2.5 py-2">
      <PlatformGlyph short={platform.short} color={platform.color} size={27} />
      <div className="min-w-0 flex-1">
        <div className="truncate text-[0.7rem] font-semibold text-[#ccdcf1]">{platform.name}</div>
        <div className="text-[0.66rem] text-[#7e93b5]">
          {platform.minPayout} min · {platform.payoutWindow}
        </div>
      </div>
      <div className="text-right">
        <div className="num text-[0.72rem] font-semibold text-mint">{money(platform.available)}</div>
        <a
          href={platform.payoutUrl}
          target="_blank"
          rel="noreferrer noopener"
          className="inline-flex items-center gap-0.5 text-[0.64rem] font-bold uppercase tracking-[0.08em] text-[#6f86a8] hover:text-mint"
        >
          claim <ArrowUpRight size={9} />
        </a>
      </div>
    </div>
  )
}

function MissionRow({ mission, platform }: { mission: Mission; platform?: Platform }) {
  const progress = mission.status === 'completing' ? 92 : (mission.step / 7) * 100
  return (
    <div className="flex items-center gap-3 py-2.5">
      {platform && <PlatformGlyph short={platform.short} color={platform.color} size={28} />}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="truncate text-[0.7rem] font-semibold text-[#cdddf2]">{mission.title}</span>
          <Badge tone={mission.status === 'completing' ? 'electric' : 'mint'}>{mission.status}</Badge>
        </div>
        <div className="mt-1 flex items-center gap-2">
          <Progress value={progress} color={mission.status === 'completing' ? '#3db7ff' : '#5dffb2'} height={3} />
          <span className="shrink-0 font-mono text-[0.64rem] text-[#627b9d]">{Math.round(progress)}%</span>
        </div>
      </div>
      <div className="hidden text-right sm:block">
        <div className="num text-[0.68rem] text-mint">{money(mission.reward)}</div>
        <div className="font-mono text-[0.72rem] text-[#7e93b5]">{mission.workerId}</div>
      </div>
    </div>
  )
}

function OpportunityRow({ opportunity, platform }: { opportunity: Opportunity; platform?: Platform }) {
  return (
    <Link to="/opportunities" className="group flex items-center gap-2.5 rounded-lg py-2 transition-colors hover:bg-white/[0.02]">
      {platform && <PlatformGlyph short={platform.short} color={platform.color} size={27} />}
      <div className="min-w-0 flex-1">
        <div className="truncate text-[0.68rem] font-semibold text-[#c9d9ef] group-hover:text-mint">{opportunity.title}</div>
        <div className="text-[0.64rem] text-[#7e93b5]">
          {platform?.name} · {opportunity.category} · {opportunity.minutes} min
        </div>
      </div>
      <div className="text-right">
        <div className="num text-[0.68rem] text-mint">{money(opportunity.reward)}</div>
        <div className="font-mono text-[0.72rem] text-[#6f86a8]">fit {opportunity.fit}</div>
      </div>
      <ChevronRight size={12} className="text-[#6f86a8] transition-transform group-hover:translate-x-0.5 group-hover:text-mint" />
    </Link>
  )
}

export function Command() {
  const { state } = useData()
  const now = useNow(30_000)
  const [range, setRange] = useState<'24h' | '7d' | '30d'>('24h')
  if (!state) return null

  const { stats } = state
  const platformMap = new Map(state.platforms.map((p) => [p.id, p]))
  const chartData = range === '24h' ? state.hourly : state.daily.slice(range === '7d' ? -7 : -30)
  const goal = range === '24h' ? 50 : 1200
  const topPayouts = [...state.platforms].sort((a, b) => b.available - a.available).slice(0, 5)
  const topOpportunities = state.opportunities.filter((o) => o.status === 'queued').slice(0, 4)
  const activeMissions = state.missions.filter((m) => m.status === 'running' || m.status === 'completing').slice(0, 4)
  const sparkEarnings = state.hourly.map((p) => p.earnings)
  const sparkCompleted = state.hourly.map((p) => p.completed)
  const nextCycle = cycleLabel(state.system.nextSweep, state.system.cycle.authenticated, now)

  return (
    <div className="space-y-5">
      <FadeIn>
        <PageHeaderInline
          title={stats.completedToday > 0 ? 'The cave is working.' : 'The cave is armed.'}
          description={
            stats.completedToday > 0
              ? `Twenty-eight adapters linked and ${state.system.cycle.authenticated} authenticated. The fleet is executing the current cycle ledger.`
              : 'Twenty-eight adapters linked. The engine is in dry-run until a session is authenticated.'
          }
          nextCycle={nextCycle}
          throughput={stats.throughputHour}
          completedToday={stats.completedToday}
          mode={state.system.cycle.mode}
        />
      </FadeIn>

      <FadeIn delay={0.02} className="h-full min-w-[82%] snap-start sm:min-w-0">
        <ActivationBanner railsLinked={state.platforms.length} authenticated={state.system.cycle.authenticated} />
      </FadeIn>

      <div className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 xl:grid-cols-4">
        <FadeIn delay={0.02}>
          <KpiCard
            label="Today's yield"
            value={stats.todayEarnings}
            prefix="$"
            decimals={2}
            icon={CircleDollarSign}
            accent="#5dffb2"
            spark={sparkEarnings}
            footer={
              <span className="flex items-center gap-1.5 whitespace-nowrap">
                <Delta value={stats.todayTrendPct} />
                vs. yesterday
              </span>
            }
          />
        </FadeIn>
        <FadeIn delay={0.05} className="h-full min-w-[82%] snap-start sm:min-w-0">
          <KpiCard
            label="Surveys completed"
            value={stats.completedToday}
            icon={CheckCircle2}
            accent="#3db7ff"
            bars={sparkCompleted.slice(-14)}
            footer={
              <span className="flex items-center gap-2">
                <span className="chip chip-electric">{num(stats.completedWeek)} this week</span>
              </span>
            }
          />
        </FadeIn>
        <FadeIn delay={0.08} className="h-full min-w-[82%] snap-start sm:min-w-0">
          <KpiCard
            label="Live throughput"
            value={stats.throughputHour}
            suffix="/hr"
            decimals={1}
            icon={Gauge}
            accent="#a06bff"
            footer={
              <span className="flex items-center gap-1.5">
                <Target size={11} className="text-plasma" />
                {pct(stats.hourlyGoalPct)} of 60/hr objective
              </span>
            }
          >
            <div className="mt-3">
              <Progress value={stats.hourlyGoalPct} color="#a06bff" height={3} />
            </div>
          </KpiCard>
        </FadeIn>
        <FadeIn delay={0.11} className="h-full min-w-[82%] snap-start sm:min-w-0">
          <KpiCard
            label="Ready to claim"
            value={stats.availableToClaim}
            prefix="$"
            decimals={2}
            icon={Wallet}
            accent="#ffd166"
            footer={
              <span className="flex items-center gap-1.5">
                <span className="live-dot" style={{ background: '#ffd166', boxShadow: '0 0 10px rgba(255,209,102,.8)' }} />
                {state.platforms.filter((p) => p.available > 0).length} rails with balances
              </span>
            }
          >
            <Link
              to="/payouts"
              className="mt-3 inline-flex items-center gap-1 text-[0.7rem] font-bold uppercase tracking-[0.1em] text-[#ffe7ad] hover:text-amber"
            >
              open payout vault <ArrowUpRight size={10} />
            </Link>
          </KpiCard>
        </FadeIn>
      </div>

      <div className="grid grid-cols-1 gap-3 xl:grid-cols-12">
        <FadeIn delay={0.14} className="xl:col-span-8">
          <Panel className="relative overflow-hidden p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <SectionHeading
                label="Live operations"
                title="Throughput & yield"
                hint={`Last ${range === '24h' ? '24 hours' : range === '7d' ? '7 days' : '30 days'} · ${num(stats.completedToday)} completed today`}
              />
              <div className="flex items-center gap-2">
                <span className="hidden items-center gap-1.5 text-[0.68rem] font-bold uppercase tracking-[0.12em] text-[#7e93b5] sm:flex">
                  <span className="live-dot" /> ledger feed
                </span>
                <Tabs
                  value={range}
                  onChange={setRange}
                  tabs={[
                    { value: '24h', label: '24H' },
                    { value: '7d', label: '7D' },
                    { value: '30d', label: '30D' },
                  ]}
                />
              </div>
            </div>
            <div className="mt-4 h-[190px] w-full sm:mt-5 sm:h-[232px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 8, right: 6, left: -18, bottom: 0 }}>
                  <defs>
                    <linearGradient id="cmd-area" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#5dffb2" stopOpacity={0.28} />
                      <stop offset="65%" stopColor="#3db7ff" stopOpacity={0.07} />
                      <stop offset="100%" stopColor="#3db7ff" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="rgba(112,145,196,0.09)" vertical={false} />
                  <XAxis
                    dataKey="label"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 10, fill: '#8ea3c2', fontFamily: 'JetBrains Mono' }}
                    interval={range === '24h' ? 3 : Math.floor(chartData.length / 7)}
                    dy={6}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 10, fill: '#8ea3c2', fontFamily: 'JetBrains Mono' }}
                    dx={-4}
                    allowDecimals={false}
                    domain={[0, Math.max(goal, ...chartData.map((point) => point.completed), 1)]}
                  />
                  <Tooltip content={<ChartTip />} cursor={{ stroke: 'rgba(93,255,178,0.25)', strokeDasharray: '4 4' }} />
                  <ReferenceLine
                    y={goal}
                    stroke="rgba(160,107,255,0.4)"
                    strokeDasharray="4 5"
                    label={{
                      value: range === '24h' ? '50/hr floor' : '1,200/day floor',
                      position: 'insideTopRight',
                      fill: '#a995e6',
                      fontSize: 10,
                      fontFamily: 'JetBrains Mono',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="completed"
                    stroke="#5dffb2"
                    strokeWidth={1.8}
                    fill="url(#cmd-area)"
                    dot={false}
                    activeDot={{ r: 3, fill: '#5dffb2', stroke: '#04130e', strokeWidth: 2 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="earnings"
                    stroke="rgba(61,183,255,0.55)"
                    strokeWidth={1.1}
                    dot={false}
                    yAxisId={0}
                    hide
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-white/5 pt-3">
              <div className="flex items-center gap-1.5 text-[0.7rem] text-[#7e93b5]">
                <span className="h-1.5 w-3 rounded-full bg-mint" /> surveys completed
              </div>
              <div className="flex items-center gap-1.5 text-[0.7rem] text-[#7e93b5]">
                <span className="h-px w-3 border-t border-dashed border-plasma" /> hourly objective
              </div>
              <div className="ml-auto flex items-center gap-4">
                <span className="text-[0.7rem] text-[#7e93b5]">
                  avg reward <span className="num text-[#cfe0f6]">{money(stats.avgReward)}</span>
                </span>
                <span className="text-[0.7rem] text-[#7e93b5]">
                  peak <span className="num text-[#cfe0f6]">{stats.throughputPeak.toFixed(0)}/hr</span>
                </span>
              </div>
            </div>
          </Panel>
        </FadeIn>

        <FadeIn delay={0.17} className="xl:col-span-4">
          <CaveCore
            throughput={stats.throughputHour}
            goal={stats.goalPerHour}
            peak={stats.throughputPeak}
            agents={state.stats.workersOnline}
            configured={state.stats.workersConfigured}
          />
        </FadeIn>
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
        <FadeIn delay={0.2} className="lg:col-span-5">
          <Panel className="flex h-full flex-col p-4">
            <SectionHeading
              label="Cycle stream"
              title="What the cycle did"
              hint={`Showing ${Math.min(9, state.events.length)} of ${state.events.length} cycle events`}
              actions={<Badge tone={state.system.cycle.mode === 'live' ? 'mint' : 'amber'}>{state.system.cycle.mode}</Badge>}
            />
            <div className="mt-2 max-h-[310px] flex-1 divide-y divide-white/5 overflow-y-auto pr-1">
              {state.events.slice(0, 9).map((event) => (
                <SignalRow key={event.id} event={event} now={now} />
              ))}
            </div>
            <Link
              to="/missions"
              className="mt-auto flex items-center justify-between border-t border-white/5 pt-2.5 text-[0.72rem] font-semibold text-[#7e93b5] hover:text-mint"
            >
              Open full mission feed <ChevronRight size={12} />
            </Link>
          </Panel>
        </FadeIn>

        <FadeIn delay={0.23} className="lg:col-span-4">
          <Panel className="flex h-full flex-col p-4">
            <SectionHeading
              label="Payout readiness"
              title="Claimable balances"
              hint="Official provider payout rails"
              actions={
                <Link to="/payouts" className="text-[0.68rem] font-bold uppercase tracking-[0.1em] text-[#8fa5c4] hover:text-mint">
                  vault
                </Link>
              }
            />
            <div className="mt-2 flex-1 divide-y divide-white/5">
              {topPayouts.some((p) => p.available > 0) ? (
                topPayouts.map((platform) => (
                  <PayoutRail key={platform.id} platform={platform} />
                ))
              ) : (
                <div className="py-6 text-center text-[0.68rem] text-[#7e93b5]">
                  No claimable balances yet. Rewards appear here as surveys are approved.
                </div>
              )}
            </div>
            <div className="mt-2 flex items-center justify-between border-t border-white/5 pt-2.5">
              <span className="text-[0.7rem] text-[#6f86a8]">Total available</span>
              <span className="num text-[0.8rem] font-semibold text-mint">{money(stats.availableToClaim)}</span>
            </div>
          </Panel>
        </FadeIn>

        <FadeIn delay={0.26} className="lg:col-span-3">
          <Panel className="flex h-full flex-col p-4">
            <SectionHeading label="Autonomy health" title={stats.completedToday > 0 ? 'No interventions' : 'Awaiting first completion'} hint="Scheduler + self-checks" />
            <div className="mt-3 flex items-center justify-center">
              <Ring value={stats.attentionPassRate} size={104} stroke={6}>
                <div className="text-center">
                  <div className="num text-[0.98rem] font-semibold text-[#f0fff9]">
                    {stats.attentionPassRate > 0 ? `${stats.attentionPassRate.toFixed(1)}%` : '—'}
                  </div>
                  <div className="text-[0.64rem] uppercase tracking-[0.14em] text-[#6f8f88]">attention</div>
                </div>
              </Ring>
            </div>
            <div className="mt-4 space-y-2.5">
              {[
                { label: 'Approval rate', value: stats.approvalRate > 0 ? pct(stats.approvalRate) : '—' },
                { label: 'Disqualification', value: stats.completedToday > 0 ? pct(stats.disqualificationRate) : '—' },
                { label: 'Avg latency', value: stats.avgLatency > 0 ? `${stats.avgLatency}ms` : '—' },
                { label: 'Scheduler', value: pct(stats.uptime, 2) },
              ].map((row) => (
                <div key={row.label} className="flex items-center justify-between text-[0.72rem]">
                  <span className="text-[#7e93b5]">{row.label}</span>
                  <span className="num text-[#cfe0f6]">{row.value}</span>
                </div>
              ))}
            </div>
            <div className="mt-auto flex items-center gap-1.5 border-t border-white/5 pt-2.5">
              <ShieldCheck size={11} className="text-mint" />
              <span className="text-[0.68rem] text-[#7f9a92]">Trap guard, cadence shield, consistency mesh armed</span>
            </div>
          </Panel>
        </FadeIn>
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
        <FadeIn delay={0.29} className="lg:col-span-7">
          <Panel className="flex h-full flex-col p-4">
            <SectionHeading
              label="Mission control"
              title="In-flight completions"
              hint="Human-grade survey execution"
              actions={
                <Link
                  to="/missions"
                  className="inline-flex items-center gap-1 text-[0.68rem] font-bold uppercase tracking-[0.1em] text-[#8fa5c4] hover:text-mint"
                >
                  all missions <ChevronRight size={11} />
                </Link>
              }
            />
            <div className="mt-2 divide-y divide-white/5">
              {activeMissions.length > 0 ? (
                activeMissions.map((mission) => (
                  <MissionRow key={mission.id} mission={mission} platform={platformMap.get(mission.platformId)} />
                ))
              ) : (
                <div className="py-6 text-center text-[0.68rem] text-[#7e93b5]">
                  No missions in flight. The fleet is configured; add an authenticated session to claim the first opportunity.
                </div>
              )}
            </div>
          </Panel>
        </FadeIn>

        <FadeIn delay={0.32} className="lg:col-span-5">
          <Panel className="p-4">
            <SectionHeading
              label="Opportunity radar"
              title="Next best missions"
              hint="Ranked by fit, reward and expiry"
              actions={<Badge tone="electric">{stats.queuedOpportunities} queued</Badge>}
            />
            <div className="mt-2 divide-y divide-white/5">
              {topOpportunities.length > 0 ? (
                topOpportunities.map((opportunity) => (
                  <OpportunityRow key={opportunity.id} opportunity={opportunity} platform={platformMap.get(opportunity.platformId)} />
                ))
              ) : (
                <div className="py-6 text-center text-[0.68rem] text-[#7e93b5]">
                  No opportunities indexed yet. The live cycle will index them once a session is authenticated.
                </div>
              )}
            </div>
            <Link
              to="/opportunities"
              className="mt-auto flex items-center justify-between border-t border-white/5 pt-2.5 text-[0.72rem] font-semibold text-[#7e93b5] hover:text-mint"
            >
              Open opportunity radar <ChevronRight size={12} />
            </Link>
          </Panel>
        </FadeIn>
      </div>
    </div>
  )
}

function PageHeaderInline({
  title,
  description,
  nextCycle,
  throughput,
  completedToday,
  mode,
}: {
  title: string
  description: string
  nextCycle: string
  throughput: number
  completedToday: number
  mode: 'dry' | 'live'
}) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <div className="flex items-center gap-2">
          <span className="live-dot" />
          <span className="hud-label hud-label-mint">Operations command</span>
        </div>
        <h1 className="display mt-2 text-[2rem] font-semibold leading-[1.02] text-[#eef6ff] sm:text-[2.45rem]">
          {title}
        </h1>
        <p className="mt-2 max-w-2xl text-[0.8rem] leading-relaxed text-[#8ea3c2]">{description}</p>
      </div>
      <div className="flex w-full shrink-0 flex-wrap items-center gap-2 xl:w-auto">
        <div className="flex items-center gap-2 rounded-xl border border-mint/20 bg-mint/[0.05] px-3 py-2">
          <Sparkles size={13} className="text-mint" />
          <div>
            <div className="num text-[0.7rem] font-semibold text-[#c9ffe4]">{throughput.toFixed(1)}/hr</div>
            <div className="text-[0.7rem] uppercase tracking-[0.13em] text-[#6e8da4]">{mode === 'live' ? 'live cycle' : 'dry-run'}</div>
          </div>
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-white/8 bg-white/[0.02] px-3 py-2">
          <Clock3 size={13} className="text-electric" />
          <div>
            <div className="num text-[0.7rem] font-semibold text-[#cfe0f6]">{nextCycle}</div>
            <div className="text-[0.7rem] uppercase tracking-[0.13em] text-[#6e8da4]">28 adapters linked</div>
          </div>
        </div>
        <div className="hidden h-[34px] items-center gap-1.5 rounded-xl border border-white/8 bg-white/[0.02] px-3 sm:flex">
          <TrendingUp size={13} className="text-mint" />
          <span className="font-mono text-[0.64rem] text-[#b9cbe5]">{num(completedToday)} today</span>
        </div>
      </div>
    </div>
  )
}
