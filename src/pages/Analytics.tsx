import {
  ArrowUpRight,
  CheckCircle2,
  CircleDollarSign,
  Clock3,
  Download,
  Gauge,
  Percent,
  ShieldCheck,
  Target,
  TrendingUp,
} from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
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
import { EmptyState } from '../components/EmptyState'
import { cn, money, num, pct } from '../lib/format'
import { useData } from '../lib/store'

type Timeframe = '24h' | '7d' | '30d'

function ChartAwait({ title, body, height = 'h-[260px]' }: { title: string; body: string; height?: string }) {
  return (
    <div className={`flex ${height} w-full flex-col items-center justify-center rounded-xl border border-white/6 bg-white/[0.012] text-center`}>
      <span className="grid h-9 w-9 place-items-center rounded-lg border border-white/8 bg-white/[0.025] text-[#8fa5c4]">
        <Target size={16} />
      </span>
      <div className="mt-2 text-[0.72rem] font-semibold text-[#cfe0f6]">{title}</div>
      <p className="mt-1 max-w-xs text-[0.68rem] leading-relaxed text-[#7e93b5]">{body}</p>
      <Link to="/setup" className="mt-2 text-[0.68rem] font-bold uppercase tracking-[0.1em] text-mint hover:text-[#b6ffdd]">
        Connect session →
      </Link>
    </div>
  )
}

function AnalyticsTip({
  active,
  payload,
  label,
  mode,
}: {
  active?: boolean
  payload?: Array<{ payload?: { earnings?: number; completed?: number; checks?: number; passRate?: number; name?: string; value?: number } }>
  label?: string
  mode: 'money' | 'count'
}) {
  if (!active || !payload?.length) return null
  const point = payload[0]?.payload
  return (
    <div className="panel-flat min-w-[150px] px-3 py-2.5">
      <div className="font-mono text-[0.7rem] uppercase tracking-[0.1em] text-[#7e93b5]">{label ?? point?.name}</div>
      {point?.earnings !== undefined && (
        <div className="mt-1.5 flex items-center justify-between gap-4">
          <span className="text-[0.72rem] text-[#8ea3c2]">Yield</span>
          <span className="num text-[0.72rem] font-semibold text-mint">{money(point.earnings)}</span>
        </div>
      )}
      {point?.completed !== undefined && (
        <div className="mt-1 flex items-center justify-between gap-4">
          <span className="text-[0.72rem] text-[#8ea3c2]">Surveys</span>
          <span className="num text-[0.72rem] text-[#cfe0f6]">{num(point.completed)}</span>
        </div>
      )}
      {point?.checks !== undefined && (
        <div className="mt-1 flex items-center justify-between gap-4">
          <span className="text-[0.72rem] text-[#8ea3c2]">Checks</span>
          <span className="num text-[0.72rem] text-[#cfe0f6]">{num(point.checks)}</span>
        </div>
      )}
      {point?.passRate !== undefined && point.passRate <= 100 && (
        <div className="mt-1 flex items-center justify-between gap-4">
          <span className="text-[0.72rem] text-[#8ea3c2]">Pass rate</span>
          <span className="num text-[0.72rem] text-mint">{point.passRate}%</span>
        </div>
      )}
      {mode === 'count' && point?.value !== undefined && (
        <div className="mt-1 flex items-center justify-between gap-4">
          <span className="text-[0.72rem] text-[#8ea3c2]">Share</span>
          <span className="num text-[0.72rem] text-[#cfe0f6]">{point.value}%</span>
        </div>
      )}
    </div>
  )
}

export function Analytics() {
  const { state } = useData()
  const [timeframe, setTimeframe] = useState<Timeframe>('24h')
  const [showScorecard, setShowScorecard] = useState(false)
  if (!state) return null

  const { stats } = state
  const series = timeframe === '24h' ? state.hourly : state.daily.slice(timeframe === '7d' ? -7 : -30)
  const totalEarnings = series.reduce((s, p) => s + p.earnings, 0)
  const totalCompleted = series.reduce((s, p) => s + p.completed, 0)
  const avgPass = series.reduce((s, p) => s + p.passRate, 0) / Math.max(1, series.length)
  const topPlatforms = [...state.platforms].sort((a, b) => b.month - a.month).slice(0, 9)
  const maxPlatform = topPlatforms[0]?.month ?? 1
  const goal = timeframe === '24h' ? 50 : timeframe === '7d' ? 7000 : 30000
  const actual = timeframe === '24h' ? totalCompleted : totalCompleted
  const gap = Math.max(0, stats.goalPerHour - stats.throughputHour)
  const topCategory = [...state.categoryShare].sort((a, b) => b.value - a.value)[0]

  const exportCsv = () => {
    const rows = [
      ['label', 'completed', 'earnings', 'target', 'passRate'],
      ...series.map((p) => [p.label, p.completed, p.earnings, p.target, p.passRate]),
    ]
    const blob = new Blob([rows.map((r) => r.join(',')).join('\n')], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `moreigga-cave-${timeframe}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-5">
      <FadeIn>
        <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="live-dot" />
              <span className="hud-label hud-label-mint">Signal analytics</span>
            </div>
            <h1 className="display mt-2 text-[2rem] font-semibold leading-[1.02] text-[#eef6ff] sm:text-[2.35rem]">
              {stats.completedLifetime > 0 ? 'The numbers behind the noise.' : 'Analytics, from real events.'}
            </h1>
            <p className="mt-2 max-w-2xl text-[0.8rem] leading-relaxed text-[#8ea3c2]">
              Every metric below is derived from the cave ledger: discovered opportunities, completed
              missions, approved rewards, and recorded payouts. No estimates, no invented activity.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Tabs
              value={timeframe}
              onChange={setTimeframe}
              tabs={[
                { value: '24h', label: '24H' },
                { value: '7d', label: '7D' },
                { value: '30d', label: '30D' },
              ]}
            />
            <button type="button" className="button-ghost" onClick={exportCsv}>
              <Download size={13} /> Export CSV
            </button>
          </div>
        </div>
      </FadeIn>

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {[
          { label: 'Yield in range', value: money(totalEarnings), hint: `${num(totalCompleted)} surveys`, icon: CircleDollarSign, accent: '#5dffb2' },
          { label: 'Avg reward', value: money(stats.avgReward), hint: `${stats.avgMinutes}m avg session`, icon: Gauge, accent: '#3db7ff' },
          { label: 'Approval rate', value: stats.approvalRate > 0 ? pct(stats.approvalRate) : '—', hint: 'provider confirmed', icon: CheckCircle2, accent: '#a06bff' },
          { label: 'Attention pass', value: stats.attentionPassRate > 0 ? pct(stats.attentionPassRate) : '—', hint: 'trap-free completion', icon: ShieldCheck, accent: '#ffd166' },
        ].map((item, i) => (
          <FadeIn key={item.label} delay={i * 0.03}>
            <Panel className="p-4" interactive>
              <div className="flex items-start justify-between">
                <div>
                  <div className="hud-label">{item.label}</div>
                  <div className="num mt-1.5 text-[1.3rem] font-semibold text-[#f0f7ff]">{item.value}</div>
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
        <FadeIn delay={0.12} className="xl:col-span-8">
          <Panel className="p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <SectionHeading
                label="Performance curve"
                title="Yield & volume"
                hint={`${timeframe === '24h' ? 'Hourly' : timeframe === '7d' ? 'Daily · 7 days' : 'Daily · 30 days'} · ${pct((actual / Math.max(1, goal)) * 100, 0)} of objective`}
              />
              <div className="flex items-center gap-4 text-[0.7rem] text-[#7e93b5]">
                <span className="flex items-center gap-1.5">
                  <span className="h-1.5 w-3 rounded-full bg-electric" /> yield
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-1.5 w-3 rounded-full bg-mint" /> surveys
                </span>
              </div>
            </div>
            {totalCompleted === 0 ? (
              <div className="mt-4">
                <ChartAwait
                  title="No yield curve yet"
                  body="The curve fills from real missions once an authenticated session runs a live cycle."
                />
              </div>
            ) : (
            <div className="mt-4 h-[260px]">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={series} margin={{ top: 8, right: 4, left: -16, bottom: 0 }}>
                  <defs>
                    <linearGradient id="an-bar" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#3db7ff" stopOpacity={0.7} />
                      <stop offset="100%" stopColor="#3db7ff" stopOpacity={0.08} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="rgba(112,145,196,0.08)" vertical={false} />
                  <XAxis
                    dataKey="label"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 10, fill: '#8ea3c2', fontFamily: 'JetBrains Mono' }}
                    interval={timeframe === '24h' ? 3 : Math.floor(series.length / 8)}
                    dy={6}
                  />
                  <YAxis
                    yAxisId="left"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 10, fill: '#8ea3c2', fontFamily: 'JetBrains Mono' }}
                    dx={-4}
                  />
                  <YAxis yAxisId="right" orientation="right" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#8ea3c2' }} dx={4} />
                  <Tooltip content={<AnalyticsTip mode="money" />} cursor={{ fill: 'rgba(61,183,255,0.05)' }} />
                  <Bar yAxisId="left" dataKey="earnings" fill="url(#an-bar)" radius={[3, 3, 0, 0]} maxBarSize={22} />
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="completed"
                    stroke="#5dffb2"
                    strokeWidth={1.8}
                    dot={false}
                    activeDot={{ r: 3, fill: '#5dffb2', stroke: '#04130e', strokeWidth: 2 }}
                  />
                  <ReferenceLine
                    yAxisId="left"
                    y={timeframe === '24h' ? 120 : 2500}
                    stroke="rgba(160,107,255,0.32)"
                    strokeDasharray="4 5"
                    label={{ value: 'yield objective', position: 'insideTopRight', fill: '#a995e6', fontSize: 10, fontFamily: 'JetBrains Mono' }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
            )}
          </Panel>
        </FadeIn>

        <FadeIn delay={0.15} className="xl:col-span-4">
          <Panel className="flex h-full flex-col p-4">
            <SectionHeading label="Objective" title="60 surveys / hour" hint="Fleet stretch target" />
            <div className="mt-4 flex items-center justify-center">
              <Ring value={stats.hourlyGoalPct} size={152} stroke={8}>
                <div className="text-center">
                  <div className="num text-[1.65rem] font-semibold leading-none text-[#f1fff9] text-glow-mint">
                    {stats.throughputHour.toFixed(1)}
                  </div>
                  <div className="mt-1 text-[0.72rem] uppercase tracking-[0.16em] text-[#6f8f88]">live / hour</div>
                  <div className="mt-1 font-mono text-[0.66rem] text-mint">{pct(stats.hourlyGoalPct)} of goal</div>
                </div>
              </Ring>
            </div>
            <div className="mt-5 space-y-2.5">
              {[
                { label: 'Gap to objective', value: `${gap.toFixed(1)}/hr`, tone: '#ffd166' },
                { label: 'Peak observed', value: `${stats.throughputPeak.toFixed(0)}/hr`, tone: '#5dffb2' },
                { label: 'Surveys today', value: num(stats.completedToday), tone: '#3db7ff' },
                { label: 'Queued now', value: num(stats.queuedOpportunities), tone: '#a06bff' },
              ].map((row) => (
                <div key={row.label} className="flex items-center justify-between">
                  <span className="text-[0.72rem] text-[#8ea3c2]">{row.label}</span>
                  <span className="num text-[0.66rem] font-semibold" style={{ color: row.tone }}>
                    {row.value}
                  </span>
                </div>
              ))}
            </div>
            <div className="mt-auto rounded-xl border border-mint/15 bg-mint/[0.04] p-3">
              <div className="flex items-center gap-1.5 text-[0.72rem] font-semibold text-[#c9ffe4]">
                <Target size={12} /> {stats.throughputHour >= 30 ? 'Fleet is above the 30–50/hr floor' : stats.throughputHour > 0 ? 'Fleet is warming toward the floor' : 'Awaiting first completion'}
              </div>
              <p className="mt-1 text-[0.66rem] leading-relaxed text-[#7f9a92]">
                {stats.completedLifetime > 0
                  ? 'Throughput is sustained by rotation, not by idling. Each agent move lands on a fresh rail.'
                  : 'Twenty-eight adapters are linked. Add a storage-state session to begin live completions.'}
              </p>
              {stats.completedLifetime === 0 && (
                <Link to="/setup" className="mt-2 inline-flex items-center gap-1 text-[0.68rem] font-bold uppercase tracking-[0.1em] text-[#c9ffe4] hover:text-mint">
                  Connect session <ArrowUpRight size={10} />
                </Link>
              )}
            </div>
          </Panel>
        </FadeIn>
      </div>

      <div className="grid grid-cols-1 gap-3 xl:grid-cols-12">
        <FadeIn delay={0.18} className="xl:col-span-5">
          <Panel className="p-4">
            <SectionHeading label="Platform contribution" title="Where yield comes from" hint="Last 30 days · fixed" />
            {topPlatforms.some((platform) => platform.month > 0) ? (
            <div className="mt-4 space-y-3">
              {topPlatforms.map((platform) => (
                <div key={platform.id}>
                  <div className="flex items-center gap-2">
                    <PlatformGlyph short={platform.short} color={platform.color} size={22} />
                    <span className="flex-1 text-[0.64rem] text-[#a9bdd8]">{platform.name}</span>
                    <span className="num text-[0.72rem] font-semibold text-[#d3e2f6]">{money(platform.month)}</span>
                    <span className="w-9 text-right font-mono text-[0.72rem] text-[#7e93b5]">
                      {pct((platform.month / Math.max(1, maxPlatform)) * 100, 0)}
                    </span>
                  </div>
                  <div className="mt-1 pl-7">
                    <Progress value={(platform.month / Math.max(1, maxPlatform)) * 100} height={3} color={platform.color} />
                  </div>
                </div>
              ))}
            </div>
            ) : (
              <EmptyState
                icon={Gauge}
                title="No platform yield yet"
                body="Every adapter is linked. Revenue appears here after the first approved mission."
                compact
              />
            )}
          </Panel>
        </FadeIn>

        <FadeIn delay={0.21} className="xl:col-span-3">
          <Panel className="p-4">
            <SectionHeading label="Category mix" title="Survey gravity" hint="Share of completed volume" />
            {state.categoryShare.length > 0 ? (
              <>
                <div className="mt-2 h-[168px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={state.categoryShare}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={48}
                        outerRadius={72}
                        paddingAngle={2}
                        stroke="none"
                      >
                        {state.categoryShare.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} fillOpacity={0.86} />
                        ))}
                      </Pie>
                      <Tooltip content={<AnalyticsTip mode="count" />} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="mt-1 flex items-center justify-between rounded-lg border border-white/6 bg-white/[0.02] px-2.5 py-2">
                  <span className="text-[0.66rem] text-[#7e93b5]">Leading category</span>
                  <span className="text-[0.72rem] font-semibold" style={{ color: topCategory?.color }}>
                    {topCategory?.name}
                  </span>
                </div>
                <div className="mt-2 grid grid-cols-2 gap-1.5">
                  {state.categoryShare.slice(0, 6).map((entry) => (
                    <div key={entry.name} className="flex items-center gap-1.5 text-[0.64rem]">
                      <span className="h-1.5 w-1.5 rounded-full" style={{ background: entry.color }} />
                      <span className="flex-1 truncate text-[#7e93b5]">{entry.name}</span>
                      <span className="num text-[#b9cae3]">{entry.value}%</span>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="mt-2 flex h-[236px] items-center justify-center rounded-xl border border-white/6 bg-white/[0.015] text-center">
                <div>
                  <div className="text-[0.66rem] font-semibold text-[#a9bdd8]">No category data yet</div>
                  <div className="mt-0.5 text-[0.66rem] text-[#7e93b5]">Populates from completed surveys.</div>
                </div>
              </div>
            )}
          </Panel>
        </FadeIn>

        <FadeIn delay={0.24} className="xl:col-span-4">
          <Panel className="flex h-full flex-col p-4">
            <SectionHeading label="Quality mesh" title="Pass rates" hint="Provider-facing integrity" />
            <div className="mt-3 grid grid-cols-2 gap-2">
              {[
                { label: 'Attention', value: stats.attentionPassRate, color: '#5dffb2' },
                { label: 'Approval', value: stats.approvalRate, color: '#3db7ff' },
                { label: 'Completion trust', value: state.profile.completionTrust, color: '#a06bff' },
                { label: 'Avg pass (range)', value: stats.completedLifetime > 0 ? avgPass : 0, color: '#ffd166' },
              ].map((item) => (
                <div key={item.label} className="rounded-xl border border-white/6 bg-white/[0.018] p-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[0.72rem] uppercase tracking-[0.1em] text-[#7e93b5]">{item.label}</span>
                    <span className="num text-[0.64rem] font-semibold" style={{ color: item.color }}>
                      {item.value > 0 ? `${item.value.toFixed(1)}%` : '—'}
                    </span>
                  </div>
                  <Progress value={item.value} color={item.color} height={3} className="mt-2" />
                </div>
              ))}
            </div>
            <div className="mt-3 space-y-2 border-t border-white/5 pt-3">
              {[
                { label: 'Disqualification', value: stats.completedToday > 0 ? pct(stats.disqualificationRate) : '—', icon: Percent },
                { label: 'Avg latency', value: stats.avgLatency > 0 ? `${stats.avgLatency}ms` : '—', icon: Clock3 },
                { label: 'Scheduler uptime', value: pct(stats.uptime, 2), icon: ShieldCheck },
                { label: 'Surveys / active agent', value: stats.workersOnline > 0 ? num(Math.round(stats.completedToday / stats.workersOnline)) : '—', icon: TrendingUp },
              ].map((row) => (
                <div key={row.label} className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-[0.7rem] text-[#7e93b5]">
                    <row.icon size={10} /> {row.label}
                  </span>
                  <span className="num text-[0.72rem] text-[#cfe0f6]">{row.value}</span>
                </div>
              ))}
            </div>
          </Panel>
        </FadeIn>
      </div>

      <div className="grid grid-cols-1 gap-3 xl:grid-cols-12">
        <FadeIn delay={0.27} className="xl:col-span-8">
          <Panel className="p-4">
            <SectionHeading
              label="Attention cadence"
              title="Trap checks by hour"
              hint="Populated by real attention checks"
              actions={
                <Badge tone={stats.completedToday > 0 ? 'mint' : 'amber'}>
                  {stats.completedToday > 0 ? `${stats.attentionPassRate.toFixed(1)}% pass` : 'awaiting checks'}
                </Badge>
              }
            />
            {state.hourly.every((point) => point.checks === 0) ? (
              <div className="mt-3">
                <ChartAwait
                  height="h-[160px]"
                  title="No attention checks yet"
                  body="Trap checks populate from live missions, not from the dry-run self-test."
                />
              </div>
            ) : (
            <div className="mt-3 h-[160px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={state.hourly} margin={{ top: 4, right: 0, left: -24, bottom: 0 }}>
                  <CartesianGrid stroke="rgba(112,145,196,0.08)" vertical={false} />
                  <XAxis
                    dataKey="label"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 10, fill: '#8ea3c2', fontFamily: 'JetBrains Mono' }}
                    interval={3}
                    dy={5}
                  />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#8ea3c2' }} />
                  <Tooltip content={<AnalyticsTip mode="money" />} cursor={{ fill: 'rgba(93,255,178,0.04)' }} />
                  <Bar dataKey="checks" fill="rgba(93,255,178,0.28)" radius={[2, 2, 0, 0]} maxBarSize={18} />
                  <Bar dataKey="passRate" fill="rgba(61,183,255,0.5)" radius={[2, 2, 0, 0]} maxBarSize={18} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            )}
          </Panel>
        </FadeIn>

        <FadeIn delay={0.3} className="xl:col-span-4">
          <Panel className="flex h-full flex-col p-4">
            <SectionHeading label="Range summary" title={`${timeframe.toUpperCase()} ledger`} hint="Actual events only" />
            {totalCompleted === 0 ? (
              <EmptyState
                icon={Gauge}
                title="No range telemetry yet"
                body="Yield, survey count, and attention pass rates populate from actual missions."
                compact
              />
            ) : (
              <div className="mt-4 space-y-3">
                {[
                  { label: 'Yield in range', value: money(totalEarnings), icon: CircleDollarSign, accent: '#5dffb2' },
                  { label: 'Surveys in range', value: num(totalCompleted), icon: CheckCircle2, accent: '#3db7ff' },
                  { label: 'Avg reward', value: money(totalEarnings / Math.max(1, totalCompleted)), icon: Gauge, accent: '#a06bff' },
                  { label: 'Avg attention pass', value: stats.completedLifetime > 0 ? pct(avgPass) : '—', icon: ShieldCheck, accent: '#ffd166' },
                ].map((row) => (
                  <div key={row.label} className="flex items-center gap-3 rounded-xl border border-white/6 bg-white/[0.018] p-3">
                    <span
                      className="grid h-8 w-8 place-items-center rounded-lg border"
                      style={{ color: row.accent, borderColor: `${row.accent}30`, background: `${row.accent}0d` }}
                    >
                      <row.icon size={14} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-[0.66rem] text-[#7e93b5]">{row.label}</div>
                      <div className="num mt-0.5 text-[0.8rem] font-semibold text-[#e6f1ff]">{row.value}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <a
              href={state.platforms[0]?.url ?? '#'}
              target="_blank"
              rel="noreferrer noopener"
              className="mt-auto flex items-center justify-between border-t border-white/5 pt-2.5 text-[0.7rem] font-semibold text-[#8fa5c4] hover:text-mint"
            >
              Open provider reporting <ArrowUpRight size={11} />
            </a>
          </Panel>
        </FadeIn>
      </div>

      <FadeIn delay={0.33}>
        <Panel className="overflow-hidden">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/5 p-4">
            <SectionHeading label="Platform scorecard" title="Provider-level performance" hint="Last 30 days · fixed" />
            <div className="flex items-center gap-2">
              <span className="chip chip-electric">{state.platforms.length} linked</span>
              <span className="chip chip-mint">{num(stats.completedMonth)} completed</span>
              {stats.completedLifetime === 0 && (
                <button type="button" className="button-ghost !px-2 !py-1 !text-[0.64rem]" onClick={() => setShowScorecard((value) => !value)}>
                  {showScorecard ? 'Hide scorecard' : 'Show scorecard'}
                </button>
              )}
            </div>
          </div>
          {stats.completedLifetime === 0 && !showScorecard ? (
            <EmptyState
              icon={Gauge}
              title="No provider actuals yet"
              body="The 28-row scorecard appears after the first completed mission. Expand it anyway to inspect the rail registry."
              compact
            />
          ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px]">
              <thead>
                <tr className="border-b border-white/5 text-left">
                  {['Platform', '30-day yield', 'Surveys', 'Approval', 'Available', 'Trust', 'Status'].map((h, i) => (
                    <th key={h} className={cn('hud-label px-4 py-2.5 font-bold', i > 0 && i < 5 && 'text-right')}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[...state.platforms].sort((a, b) => b.month - a.month).map((platform) => (
                  <tr key={platform.id} className="table-row border-b border-white/[0.035]">
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-2.5">
                        <PlatformGlyph short={platform.short} color={platform.color} size={24} />
                        <div>
                          <div className="text-[0.64rem] font-semibold text-[#d3e2f6]">{platform.name}</div>
                          <div className="text-[0.72rem] text-[#7e93b5]">{platform.focus}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-2.5 text-right num text-[0.66rem] text-mint">{money(platform.month)}</td>
                    <td className="px-4 py-2.5 text-right num text-[0.72rem] text-[#a9bdd8]">{num(platform.surveysToday)}</td>
                    <td className="px-4 py-2.5 text-right">
                      <span className={cn('num text-[0.72rem]', platform.surveysToday === 0 ? 'text-[#7e93b5]' : platform.approvalRate > 92 ? 'text-mint' : 'text-amber')}>
                        {platform.surveysToday > 0 ? pct(platform.approvalRate) : '—'}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-right num text-[0.72rem] text-[#cfe0f6]">{money(platform.available)}</td>
                    <td className="px-4 py-2.5 text-right">
                      <div className="ml-auto flex w-[52px] items-center gap-1.5">
                        <div className="flex-1">
                          <Progress value={platform.trust} height={3} />
                        </div>
                        <span className="num text-[0.72rem] text-[#7e93b5]">{platform.trust}</span>
                      </div>
                    </td>
                    <td className="px-4 py-2.5">
                      <span className="flex items-center gap-1.5 text-[0.68rem] text-[#8ea3c2]">
                        <StatusDot tone={platform.authState === 'authenticated' ? 'mint' : 'electric'} />
                        {platform.authState}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          )}
        </Panel>
      </FadeIn>
    </div>
  )
}
