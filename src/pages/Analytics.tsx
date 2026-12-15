import {
  BarChart3,
  CheckCircle2,
  CircleDollarSign,
  Download,
  Gauge,
  ShieldCheck,
} from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { EmptyState } from '../components/EmptyState'
import {
  FadeIn,
  PageHeader,
  Panel,
  PlatformGlyph,
  Progress,
  SectionHeading,
  Tabs,
} from '../components/ui'
import { cn, money, num, pct } from '../lib/format'
import { useData } from '../lib/store'

type Timeframe = '24h' | '7d' | '30d'

function AnalyticsTip({
  active,
  payload,
  label,
}: {
  active?: boolean
  payload?: Array<{ payload?: { completed?: number; earnings?: number; name?: string; value?: number } }>
  label?: string
}) {
  if (!active || !payload?.length) return null
  const point = payload[0]?.payload
  return (
    <div className="rounded-lg border border-white/10 bg-[#070c15] px-3 py-2">
      <div className="font-mono text-[0.62rem] text-[#7e93b5]">{label ?? point?.name}</div>
      {point?.earnings !== undefined && (
        <div className="num mt-1 text-[0.74rem] font-semibold text-mint">{money(point.earnings)}</div>
      )}
      {point?.completed !== undefined && (
        <div className="text-[0.62rem] text-[#7e93b5]">{num(point.completed)} surveys</div>
      )}
      {point?.value !== undefined && (
        <div className="num mt-1 text-[0.72rem] text-[#cfe0f6]">{point.value}%</div>
      )}
    </div>
  )
}

function Kpi({ label, value, hint, icon: Icon }: { label: string; value: string; hint: string; icon: typeof Gauge }) {
  return (
    <Panel className="flex h-full flex-col p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="text-[0.68rem] font-medium text-[#7e93b5]">{label}</div>
        <Icon size={15} className="text-[#6f86a8]" />
      </div>
      <div className="num mt-2 text-[1.45rem] font-semibold tracking-tight text-[#f0f7ff]">{value}</div>
      <div className="mt-auto pt-2 text-[0.64rem] text-[#7e93b5]">{hint}</div>
    </Panel>
  )
}

export function Analytics() {
  const { state } = useData()
  const [timeframe, setTimeframe] = useState<Timeframe>('24h')
  if (!state) return null

  const { stats } = state
  const hasData = stats.completedLifetime > 0
  const series = timeframe === '24h' ? state.hourly : state.daily.slice(timeframe === '7d' ? -7 : -30)
  const totalEarnings = series.reduce((sum, point) => sum + point.earnings, 0)
  const totalCompleted = series.reduce((sum, point) => sum + point.completed, 0)
  const topPlatforms = [...state.platforms].sort((a, b) => b.month - a.month).slice(0, 8)
  const maxPlatform = topPlatforms[0]?.month ?? 0

  const exportCsv = () => {
    const rows = [
      ['label', 'completed', 'earnings', 'target', 'passRate'],
      ...series.map((point) => [point.label, point.completed, point.earnings, point.target, point.passRate]),
    ]
    const blob = new Blob([rows.map((row) => row.join(',')).join('\n')], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `moreigga-cave-${timeframe}.csv`
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  const header = (
    <FadeIn>
      <PageHeader
        eyebrow="Analytics"
        title="Analytics"
        description={
          hasData
            ? 'Yield, volume, and quality from the live ledger.'
            : 'No telemetry yet. Metrics appear after the first completed mission.'
        }
        actions={
          hasData ? (
            <>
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
                <Download size={13} /> Export
              </button>
            </>
          ) : undefined
        }
      />
    </FadeIn>
  )

  if (!hasData) {
    return (
      <div className="space-y-5">
        {header}
        <FadeIn delay={0.04}>
          <Panel className="p-4">
            <EmptyState
              icon={BarChart3}
              title="No telemetry yet"
              body="Set up a session and run a live cycle. Yield, volume, and platform performance will appear here."
              action={<Link to="/setup" className="button-primary">Set up session</Link>}
            />
            <div className="mt-2 grid grid-cols-1 gap-2 border-t border-white/[0.06] pt-4 sm:grid-cols-3">
              {[
                ['1', 'Live cycle', 'Completes real missions from authenticated platforms.'],
                ['2', 'Approval', 'The provider confirms each reward.'],
                ['3', 'Telemetry', 'Yield, volume, approval, and attention metrics appear.'],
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
      </div>
    )
  }

  return (
    <div className="space-y-5">
      {header}

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <FadeIn delay={0.03}>
          <Kpi label="Yield in range" value={money(totalEarnings)} hint={`${num(totalCompleted)} surveys`} icon={CircleDollarSign} />
        </FadeIn>
        <FadeIn delay={0.05}>
          <Kpi label="Avg reward" value={money(stats.avgReward)} hint={`${stats.avgMinutes}m avg session`} icon={Gauge} />
        </FadeIn>
        <FadeIn delay={0.07}>
          <Kpi label="Approval rate" value={pct(stats.approvalRate)} hint="Provider confirmed" icon={CheckCircle2} />
        </FadeIn>
        <FadeIn delay={0.09}>
          <Kpi label="Attention pass" value={pct(stats.attentionPassRate)} hint="Trap-free completion" icon={ShieldCheck} />
        </FadeIn>
      </div>

      <FadeIn delay={0.12}>
        <Panel className="p-4 sm:p-5">
          <SectionHeading
            label="Volume"
            title={`${timeframe === '24h' ? 'Hourly' : 'Daily'} yield & completions`}
            hint={`${num(totalCompleted)} completed · ${money(totalEarnings)}`}
          />
          <div className="mt-4 h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={series} margin={{ top: 8, right: 4, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="an-bar" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#3db7ff" stopOpacity={0.55} />
                    <stop offset="100%" stopColor="#3db7ff" stopOpacity={0.06} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 10, fill: '#8ea3c2', fontFamily: 'JetBrains Mono' }}
                  interval={timeframe === '24h' ? 3 : Math.floor(series.length / 6)}
                  dy={6}
                />
                <YAxis yAxisId="left" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#8ea3c2', fontFamily: 'JetBrains Mono' }} dx={-4} />
                <YAxis yAxisId="right" orientation="right" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#8ea3c2' }} dx={4} />
                <Tooltip content={<AnalyticsTip />} cursor={{ fill: 'rgba(61,183,255,0.05)' }} />
                <Bar yAxisId="left" dataKey="earnings" fill="url(#an-bar)" radius={[3, 3, 0, 0]} maxBarSize={22} />
                <Line yAxisId="right" type="monotone" dataKey="completed" stroke="#5dffb2" strokeWidth={1.8} dot={false} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      </FadeIn>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
        <FadeIn delay={0.15} className="lg:col-span-7">
          <Panel className="h-full p-4">
            <SectionHeading label="Platforms" title="Yield by provider" hint="Last 30 days" />
            <div className="mt-4 space-y-3">
              {topPlatforms.map((platform) => (
                <div key={platform.id}>
                  <div className="flex items-center gap-2">
                    <PlatformGlyph short={platform.short} color={platform.color} size={22} />
                    <span className="flex-1 text-[0.7rem] text-[#c8d8ed]">{platform.name}</span>
                    <span className="num text-[0.68rem] font-semibold text-[#e6f1ff]">{money(platform.month)}</span>
                  </div>
                  <div className="mt-1.5 pl-7">
                    <Progress value={maxPlatform === 0 ? 0 : (platform.month / maxPlatform) * 100} height={3} color={platform.color} />
                  </div>
                </div>
              ))}
            </div>
          </Panel>
        </FadeIn>

        <FadeIn delay={0.18} className="lg:col-span-5">
          <Panel className="h-full p-4">
            <SectionHeading label="Mix" title="Category share" hint="Last 30 days" />
            {state.categoryShare.length > 0 ? (
              <div className="mt-3 flex items-center gap-4">
                <div className="h-[160px] w-[160px] shrink-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={state.categoryShare} dataKey="value" nameKey="name" innerRadius={46} outerRadius={72} paddingAngle={2} stroke="none">
                        {state.categoryShare.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} fillOpacity={0.82} />
                        ))}
                      </Pie>
                      <Tooltip content={<AnalyticsTip />} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="min-w-0 flex-1 space-y-1.5">
                  {state.categoryShare.slice(0, 7).map((entry) => (
                    <div key={entry.name} className="flex items-center gap-2 text-[0.66rem]">
                      <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: entry.color }} />
                      <span className="flex-1 truncate text-[#a9bdd8]">{entry.name}</span>
                      <span className="num text-[#cfe0f6]">{entry.value}%</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="mt-4 text-[0.68rem] text-[#7e93b5]">No category data yet.</div>
            )}
          </Panel>
        </FadeIn>
      </div>

      <FadeIn delay={0.21}>
        <Panel className="overflow-hidden">
          <div className="border-b border-white/[0.06] p-4">
            <SectionHeading label="Scorecard" title="Provider performance" hint="All 28 rails · 30-day actuals" />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px]">
              <thead>
                <tr className="border-b border-white/[0.06] text-left">
                  {['Platform', '30-day yield', 'Surveys', 'Approval', 'Available', 'Trust', 'Status'].map((header, index) => (
                    <th
                      key={header}
                      className={cn(
                        'px-4 py-2.5 text-[0.62rem] font-semibold uppercase tracking-[0.1em] text-[#7e93b5]',
                        index > 0 && index < 5 && 'text-right',
                      )}
                    >
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[...state.platforms].sort((a, b) => b.month - a.month).map((platform) => (
                  <tr key={platform.id} className="table-row border-b border-white/[0.04]">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <PlatformGlyph short={platform.short} color={platform.color} size={24} />
                        <div>
                          <div className="text-[0.7rem] font-medium text-[#d8e7fb]">{platform.name}</div>
                          <div className="mt-0.5 text-[0.6rem] text-[#7e93b5]">{platform.focus}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right num text-[0.7rem] text-mint">{money(platform.month)}</td>
                    <td className="px-4 py-3 text-right num text-[0.68rem] text-[#a9bdd8]">{num(platform.surveysToday)}</td>
                    <td className="px-4 py-3 text-right num text-[0.68rem] text-[#a9bdd8]">
                      {platform.surveysToday > 0 ? pct(platform.approvalRate) : '—'}
                    </td>
                    <td className="px-4 py-3 text-right num text-[0.68rem] text-[#cfe0f6]">{money(platform.available)}</td>
                    <td className="px-4 py-3 text-right num text-[0.64rem] text-[#7e93b5]">{platform.trust}</td>
                    <td className="px-4 py-3 text-[0.64rem] text-[#8ea3c2]">{platform.authState}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      </FadeIn>
    </div>
  )
}
