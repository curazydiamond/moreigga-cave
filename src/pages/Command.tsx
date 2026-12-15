import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  CircleDollarSign,
  Gauge,
  Wallet,
} from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { ActivationBanner } from '../components/ActivationBanner'
import { EmptyState } from '../components/EmptyState'
import {
  FadeIn,
  PageHeader,
  Panel,
  SectionHeading,
  Tabs,
} from '../components/ui'
import { money, num, pct, timeAgo } from '../lib/format'
import { useData, useNow } from '../lib/store'
import type { LedgerEvent } from '../lib/types'

const eventColor: Record<LedgerEvent['type'], string> = {
  discovery: '#3db7ff',
  assignment: '#a06bff',
  completion: '#5dffb2',
  attention: '#5dffb2',
  approval: '#5dffb2',
  payout: '#ffd166',
  system: '#8ea3c2',
}

function Kpi({ label, value, hint, icon: Icon }: { label: string; value: string; hint: string; icon: typeof Wallet }) {
  return (
    <Panel className="flex h-full flex-col p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="text-[0.68rem] font-medium text-[#7e93b5]">{label}</div>
        <Icon size={15} className="text-[#6f86a8]" />
      </div>
      <div className="num mt-2 text-[1.55rem] font-semibold tracking-tight text-[#f0f7ff]">{value}</div>
      <div className="mt-auto pt-2 text-[0.64rem] text-[#7e93b5]">{hint}</div>
    </Panel>
  )
}

function ChartTip({
  active,
  payload,
  label,
}: {
  active?: boolean
  payload?: Array<{ payload?: { completed?: number; earnings?: number } }>
  label?: string
}) {
  if (!active || !payload?.length) return null
  const point = payload[0]?.payload
  return (
    <div className="rounded-lg border border-white/10 bg-[#070c15] px-3 py-2">
      <div className="font-mono text-[0.62rem] text-[#7e93b5]">{label}</div>
      <div className="num mt-1 text-[0.76rem] font-semibold text-mint">{num(point?.completed ?? 0)} surveys</div>
      <div className="text-[0.6rem] text-[#7e93b5]">{money(point?.earnings ?? 0)}</div>
    </div>
  )
}

export function Command() {
  const { state } = useData()
  const now = useNow(30_000)
  const [range, setRange] = useState<'24h' | '7d' | '30d'>('24h')
  if (!state) return null

  const { stats } = state
  const authenticated = state.system.cycle.authenticated
  const chartData = range === '24h' ? state.hourly : state.daily.slice(range === '7d' ? -7 : -30)
  const totalInRange = chartData.reduce((sum, point) => sum + point.completed, 0)
  const goal = range === '24h' ? 50 : 1200
  const mode = state.system.cycle.mode
  const selfChecks = state.system.cycle.selfChecks
  const passedChecks = selfChecks.filter((check) => check.pass).length
  const outcomes = state.events.filter((event) => !event.message.startsWith('Self-check'))

  return (
    <div className="space-y-5">
      <FadeIn>
        <PageHeader
          eyebrow="Overview"
          title="Command"
          description={`${state.platforms.length} adapters linked · ${authenticated} authenticated · ${mode}-run.`}
          actions={
            authenticated === 0 ? undefined : (
              <Link to="/fleet" className="button-ghost">
                View fleet <ArrowRight size={13} />
              </Link>
            )
          }
        />
      </FadeIn>

      {authenticated === 0 && (
        <FadeIn delay={0.02}>
          <ActivationBanner />
        </FadeIn>
      )}

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <FadeIn delay={0.04}>
          <Kpi label="Today's earnings" value={money(stats.todayEarnings)} hint="Confirmed rewards" icon={CircleDollarSign} />
        </FadeIn>
        <FadeIn delay={0.06}>
          <Kpi label="Completed today" value={num(stats.completedToday)} hint={`${num(stats.completedWeek)} this week`} icon={CheckCircle2} />
        </FadeIn>
        <FadeIn delay={0.08}>
          <Kpi label="Throughput" value={`${stats.throughputHour.toFixed(1)}/hr`} hint={`${pct(stats.hourlyGoalPct)} of 60/hr goal`} icon={Gauge} />
        </FadeIn>
        <FadeIn delay={0.1}>
          <Kpi label="Available to claim" value={money(stats.availableToClaim)} hint={`${money(stats.pendingApproval)} pending`} icon={Wallet} />
        </FadeIn>
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
        <FadeIn delay={0.14} className="lg:col-span-8">
          <Panel className="flex h-full flex-col p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <SectionHeading
                label="Completions"
                title={range === '24h' ? 'Last 24 hours' : range === '7d' ? 'Last 7 days' : 'Last 30 days'}
                hint={`${num(totalInRange)} completed in range`}
              />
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
            {totalInRange === 0 ? (
              <EmptyState
                icon={BarChart3}
                title="No completions yet"
                body="Set up a session and the next live cycle will start filling this chart."
              />
            ) : (
              <div className="mt-4 h-[240px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 8, right: 4, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="cmd-area" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#5dffb2" stopOpacity={0.22} />
                        <stop offset="100%" stopColor="#5dffb2" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                    <XAxis
                      dataKey="label"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 10, fill: '#8ea3c2', fontFamily: 'JetBrains Mono' }}
                      interval={range === '24h' ? 3 : Math.floor(chartData.length / 6)}
                      dy={6}
                    />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 10, fill: '#8ea3c2', fontFamily: 'JetBrains Mono' }}
                      allowDecimals={false}
                      domain={[0, Math.max(goal, ...chartData.map((point) => point.completed), 1)]}
                    />
                    <Tooltip content={<ChartTip />} cursor={{ stroke: 'rgba(93,255,178,0.2)', strokeDasharray: '3 3' }} />
                    <ReferenceLine
                      y={goal}
                      stroke="rgba(160,107,255,0.35)"
                      strokeDasharray="4 5"
                      label={{ value: range === '24h' ? '50/hr floor' : '1,200/day floor', position: 'insideTopRight', fill: '#a995e6', fontSize: 10, fontFamily: 'JetBrains Mono' }}
                    />
                    <Area
                      type="monotone"
                      dataKey="completed"
                      stroke="#5dffb2"
                      strokeWidth={1.8}
                      fill="url(#cmd-area)"
                      dot={false}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </Panel>
        </FadeIn>

        <FadeIn delay={0.17} className="lg:col-span-4">
          <Panel className="flex h-full flex-col p-4">
            <SectionHeading label="Ledger" title="Recent activity" hint="Latest cycle output" />
            <div className="mt-3 flex items-center gap-2 rounded-lg border border-white/[0.06] bg-white/[0.015] px-2.5 py-2">
              <CheckCircle2 size={13} className="text-mint" />
              <span className="text-[0.68rem] text-[#a9bdd8]">Self-checks passed</span>
              <span className="num ml-auto text-[0.66rem] font-semibold text-mint">{passedChecks}/{selfChecks.length}</span>
            </div>
            <div className="mt-1 flex-1 divide-y divide-white/[0.06]">
              {outcomes.slice(0, 5).map((event) => (
                <div key={event.id} className="flex gap-2.5 py-2.5">
                  <span
                    className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full"
                    style={{ background: eventColor[event.type] ?? '#8ea3c2' }}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-[0.7rem] leading-snug text-[#c8d8ed]">{event.message}</div>
                    <div className="mt-0.5 text-[0.6rem] text-[#7e93b5]">{timeAgo(event.ts, now)}</div>
                  </div>
                </div>
              ))}
            </div>
          </Panel>
        </FadeIn>
      </div>
    </div>
  )
}
