import {
  Activity,
  Bot,
  CheckCircle2,
  ChevronDown,
  Clock3,
  ExternalLink,
  Gauge,
  Rocket,
  ScanFace,
  ShieldCheck,
  Timer,
  Zap,
} from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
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
import { BOT_WORKFLOW_URL } from '../lib/config'
import { cn, cycleLabel, money, num, pct, statusTone, timeAgo } from '../lib/format'
import { useData, useNow } from '../lib/store'
import type { Mission, Platform } from '../lib/types'

type Tab = 'active' | 'history'

function stepColor(index: number, step: number, status: Mission['status']) {
  if (status === 'completing') return index <= 5 ? '#5dffb2' : '#3db7ff'
  if (index < step) return '#5dffb2'
  if (index === step) return '#3db7ff'
  return 'rgba(99,126,166,0.25)'
}

function MissionCard({
  mission,
  platform,
  expanded,
  onToggle,
}: {
  mission: Mission
  platform?: Platform
  expanded: boolean
  onToggle: () => void
}) {
  const progress = mission.status === 'completing' ? 92 : (mission.step / 7) * 100
  const activeStep = mission.steps[Math.min(mission.step, 6)]
  return (
    <Panel className="overflow-hidden" interactive>
      <button type="button" className="w-full p-4 text-left" onClick={onToggle}>
        <div className="flex items-start gap-3">
          {platform && <PlatformGlyph short={platform.short} color={platform.color} size={34} />}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge tone={mission.status === 'completing' ? 'electric' : 'mint'}>{mission.status}</Badge>
              <span className="font-mono text-[0.66rem] text-[#7e93b5]">{mission.id}</span>
            </div>
            <div className="mt-1.5 truncate text-[0.78rem] font-semibold text-[#d8e7fb]">{mission.title}</div>
            <div className="mt-0.5 text-[0.68rem] text-[#7e93b5]">
              {platform?.name} · {mission.category} · {mission.minutes}m elapsed
            </div>
          </div>
          <div className="text-right">
            <div className="num text-[0.82rem] font-semibold text-mint">{money(mission.reward)}</div>
            <div className="mt-0.5 flex items-center justify-end gap-1 font-mono text-[0.64rem] text-[#6f86a8]">
              <Bot size={9} /> {mission.workerId}
            </div>
          </div>
        </div>

        <div className="mt-3 flex items-center gap-2">
          <div className="flex flex-1 items-center gap-1">
            {mission.steps.map((_, i) => (
              <span
                key={i}
                className="h-1 flex-1 rounded-full transition-colors"
                style={{
                  background: stepColor(i, mission.step, mission.status),
                  boxShadow: i === mission.step ? '0 0 10px rgba(61,183,255,0.5)' : undefined,
                }}
              />
            ))}
          </div>
          <span className="num shrink-0 text-[0.66rem] text-[#7e93b5]">{Math.round(progress)}%</span>
        </div>

        <div className="mt-2.5 flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-[0.7rem] text-[#8ea3c2]">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-electric opacity-60" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-electric" />
            </span>
            {activeStep?.label ?? 'Reward confirmation'}
          </span>
          <span className="flex items-center gap-1 text-[0.68rem] text-[#7e93b5]">
            <ShieldCheck size={10} className="text-mint" /> {mission.attentionPassed}/{mission.attentionTotal} checks
            <ChevronDown size={11} className={cn('ml-1 transition-transform', expanded && 'rotate-180')} />
          </span>
        </div>
      </button>

      {expanded && (
        <div className="border-t border-white/5 bg-[rgba(5,9,16,0.45)] px-4 py-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              {mission.steps.map((step, i) => (
                <div key={step.label} className="flex items-start gap-2">
                  <span
                    className="mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full border"
                    style={{
                      borderColor: stepColor(i, mission.step, mission.status),
                      color: stepColor(i, mission.step, mission.status),
                      background: i <= mission.step ? 'rgba(93,255,178,0.08)' : 'transparent',
                    }}
                  >
                    {i < mission.step || mission.status === 'completing' ? (
                      <CheckCircle2 size={9} />
                    ) : (
                      <span className="h-1 w-1 rounded-full bg-current" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <div
                      className={cn(
                        'text-[0.72rem] font-semibold',
                        i <= mission.step ? 'text-[#cfe0f6]' : 'text-[#7e93b5]',
                      )}
                    >
                      {step.label}
                    </div>
                    <div className="text-[0.64rem] text-[#5c7394]">{step.detail}</div>
                  </div>
                </div>
              ))}
            </div>
            <div className="space-y-2.5">
              <div className="panel-flat p-3">
                <div className="hud-label">Session quality</div>
                <div className="mt-2 flex items-center gap-3">
                  <Ring value={mission.confidence} size={68} stroke={4} color="#5dffb2">
                    <span className="num text-[0.72rem] font-semibold text-[#effff9]">{mission.confidence.toFixed(1)}</span>
                  </Ring>
                  <div className="space-y-1.5 text-[0.68rem]">
                    <div className="flex items-center gap-1.5 text-[#8ea3c2]">
                      <ScanFace size={10} className="text-mint" /> Cadence entropy locked
                    </div>
                    <div className="flex items-center gap-1.5 text-[#8ea3c2]">
                      <ShieldCheck size={10} className="text-mint" /> Trap questions resolved
                    </div>
                    <div className="flex items-center gap-1.5 text-[#8ea3c2]">
                      <Zap size={10} className="text-electric" /> Consistency mesh active
                    </div>
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="panel-flat px-2.5 py-2">
                  <div className="text-[0.7rem] uppercase tracking-[0.12em] text-[#7e93b5]">Started</div>
                  <div className="num mt-0.5 text-[0.72rem] text-[#cfe0f6]">{timeAgo(mission.startedAt)}</div>
                </div>
                <div className="panel-flat px-2.5 py-2">
                  <div className="text-[0.7rem] uppercase tracking-[0.12em] text-[#7e93b5]">Thread</div>
                  <div className="num mt-0.5 text-[0.72rem] text-[#cfe0f6]">T-{mission.workerId.slice(-2)}·04</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </Panel>
  )
}

export function Missions() {
  const { state } = useData()
  const now = useNow(30_000)
  const [tab, setTab] = useState<Tab>('active')
  const [expanded, setExpanded] = useState<string | null>(null)
  if (!state) return null

  const platformMap = new Map(state.platforms.map((p) => [p.id, p]))
  const active = state.missions.filter((m) => m.status === 'running' || m.status === 'completing')
  const history = state.missions.filter((m) => !['running', 'completing'].includes(m.status))
  const avgConfidence = active.reduce((s, m) => s + m.confidence, 0) / Math.max(1, active.length)
  const checks = active.reduce((s, m) => s + m.attentionPassed, 0)
  const checksTotal = active.reduce((s, m) => s + m.attentionTotal, 0)
  const completed24 = state.hourly.reduce((s, p) => s + p.completed, 0)
  const trapFails = state.missions.reduce((s, m) => s + Math.max(0, m.attentionTotal - m.attentionPassed), 0)
  const captchaBlocks = state.events.filter((event) => /captcha/i.test(event.message)).length
  const manualReviews = state.events.filter((event) => /manual review|manual-review|reviewed manually/i.test(event.message)).length
  const sessionRetries = state.events.filter((event) => /retry|retries|retrying/i.test(event.message)).length
  const nextCycle = cycleLabel(state.system.nextSweep, state.system.cycle.authenticated, now)

  return (
    <div className="space-y-5">
      <FadeIn>
        <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="live-dot" />
              <span className="hud-label hud-label-mint">Mission control</span>
            </div>
            <h1 className="display mt-2 text-[2rem] font-semibold leading-[1.02] text-[#eef6ff] sm:text-[2.35rem]">
              {active.length > 0 ? `${active.length} surveys in motion.` : state.system.cycle.authenticated > 0 ? 'The fleet is ready.' : 'The fleet is standing by.'}
            </h1>
            <p className="mt-2 max-w-2xl text-[0.8rem] leading-relaxed text-[#8ea3c2]">
              Each mission will run the full protocol: fingerprint handshake, screener logic, consent,
              trap resolution, adaptive answers, consistency scan, then reward confirmation. Connect
              platform credentials to begin live execution.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-2 rounded-xl border border-mint/20 bg-mint/[0.05] px-3 py-2">
              <Rocket size={13} className="text-mint" />
              <div>
                <div className="num text-[0.7rem] font-semibold text-[#c9ffe4]">{active.length} in flight</div>
                <div className="text-[0.7rem] uppercase tracking-[0.13em] text-[#6e8da4]">0 waiting</div>
              </div>
            </div>
            <a href={BOT_WORKFLOW_URL} target="_blank" rel="noreferrer noopener" className="button-ghost">
              <ExternalLink size={13} /> Bot workflow
            </a>
            <a href={BOT_WORKFLOW_URL} target="_blank" rel="noreferrer noopener" className="button-primary">
              <Activity size={13} /> Run bot cycle
            </a>
          </div>
        </div>
      </FadeIn>

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {[
          { label: 'Active missions', value: num(active.length), hint: 'all autonomous', icon: Rocket, accent: '#5dffb2' },
          { label: 'Session trust', value: active.length > 0 ? pct(avgConfidence) : '—', hint: 'avg confidence', icon: ScanFace, accent: '#3db7ff' },
          { label: 'Attention checks', value: checksTotal > 0 ? `${checks}/${checksTotal}` : '—', hint: 'trap clear', icon: ShieldCheck, accent: '#a06bff' },
          { label: 'Completed 24h', value: num(completed24), hint: 'cycle ledger', icon: CheckCircle2, accent: '#ffd166' },
        ].map((item, i) => (
          <FadeIn key={item.label} delay={i * 0.03}>
            <Panel className="p-4">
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
        <FadeIn delay={0.13} className="xl:col-span-8">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Tabs
                value={tab}
                onChange={(v) => {
                  setTab(v)
                  setExpanded(null)
                }}
                tabs={[
                  { value: 'active', label: 'Active', count: active.length },
                  { value: 'history', label: 'History', count: history.length },
                ]}
              />
              <div className="flex items-center gap-2 text-[0.68rem] text-[#6f86a8]">
                <span className="live-dot" /> {nextCycle}
              </div>
            </div>

            {tab === 'active' ? (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {active.slice(0, 10).map((mission) => (
                  <MissionCard
                    key={mission.id}
                    mission={mission}
                    platform={platformMap.get(mission.platformId)}
                    expanded={expanded === mission.id}
                    onToggle={() => setExpanded(expanded === mission.id ? null : mission.id)}
                  />
                ))}
              </div>
            ) : (
              <Panel className="overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[700px]">
                    <thead>
                      <tr className="border-b border-white/5 text-left">
                        {['Mission', 'Platform', 'Agent', 'Reward', 'Quality', 'Completed', 'Status'].map((h) => (
                          <th key={h} className="hud-label px-4 py-2.5 font-bold">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {history.map((mission) => {
                        const platform = platformMap.get(mission.platformId)
                        return (
                          <tr key={mission.id} className="table-row border-b border-white/[0.035]">
                            <td className="px-4 py-3">
                              <div className="max-w-[230px] truncate text-[0.7rem] font-semibold text-[#d3e2f6]">
                                {mission.title}
                              </div>
                              <div className="mt-0.5 font-mono text-[0.64rem] text-[#7e93b5]">{mission.id}</div>
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-2">
                                {platform && <PlatformGlyph short={platform.short} color={platform.color} size={22} />}
                                <span className="text-[0.64rem] text-[#a9bdd8]">{platform?.name}</span>
                              </div>
                            </td>
                            <td className="px-4 py-3 font-mono text-[0.7rem] text-[#8ea3c2]">{mission.workerId}</td>
                            <td className="px-4 py-3 num text-[0.7rem] font-semibold text-mint">{money(mission.reward)}</td>
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-1.5">
                                <span className="num text-[0.7rem] text-[#cfe0f6]">{mission.confidence.toFixed(1)}</span>
                                <div className="w-10">
                                  <Progress value={mission.confidence} height={3} />
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-3 text-[0.68rem] text-[#7e93b5]">
                              {mission.completedAt ? timeAgo(mission.completedAt, now) : '—'}
                            </td>
                            <td className="px-4 py-3">
                              <Badge tone={statusTone(mission.status)}>
                                {mission.status}
                              </Badge>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
                <div className="px-4 py-2.5 text-[0.68rem] text-[#7e93b5]">
                  {history.length} completed missions · all entries sourced from the live event ledger
                </div>
              </Panel>
            )}
            {tab === 'active' && active.length === 0 && (
              <Panel className="p-4">
                <EmptyState
                  icon={Rocket}
                  title="No missions in flight."
                  body="Add an authenticated storage state and the next live cycle will claim the highest-fit work."
                  action={
                    <Link to="/setup" className="button-primary">
                      Connect session
                    </Link>
                  }
                />
              </Panel>
            )}
          </div>
        </FadeIn>

        <div className="space-y-3 xl:col-span-4">
          <FadeIn delay={0.16}>
            <Panel className="p-4">
              <SectionHeading label="Protocol" title="Seven-stage completion" hint="Applied to every mission" />
              <div className="mt-3 space-y-2.5">
                {[
                  ['01', 'Session handshake', 'Storage state · fingerprint/viewport rotation'],
                  ['02', 'Eligibility screening', 'Profile logic answers screeners consistently'],
                  ['03', 'Consent & permissions', 'Timers and required fields respected'],
                  ['04', 'Attention verification', 'Trap questions detected and resolved'],
                  ['05', 'Main questionnaire', 'Adaptive, non-straight-line responses'],
                  ['06', 'Quality & consistency', 'Contradiction scan before submit'],
                  ['07', 'Reward confirmation', 'Posted to the platform ledger'],
                ].map(([n, label, detail]) => (
                  <div key={n} className="flex gap-2.5">
                    <span className="num mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md border border-mint/20 bg-mint/[0.06] text-[0.72rem] text-mint">
                      {n}
                    </span>
                    <div>
                      <div className="text-[0.64rem] font-semibold text-[#cdddf2]">{label}</div>
                      <div className="text-[0.64rem] leading-relaxed text-[#7e93b5]">{detail}</div>
                    </div>
                  </div>
                ))}
              </div>
            </Panel>
          </FadeIn>

          <FadeIn delay={0.19}>
            <Panel className="p-4">
              <SectionHeading label="Quality mesh" title="Anti-flag posture" hint="Armed across all threads" />
              <div className="mt-3 space-y-3">
                {[
                  { label: 'Answer consistency', value: state.profile.consistency, color: '#5dffb2' },
                  { label: 'Attention accuracy', value: state.profile.attentionAccuracy, color: '#3db7ff' },
                  { label: 'Completion trust', value: state.profile.completionTrust, color: '#a06bff' },
                ].map((row) => (
                  <div key={row.label}>
                    <div className="flex items-center justify-between text-[0.72rem]">
                      <span className="text-[#8ea3c2]">{row.label}</span>
                      <span className="num text-[#d3e2f6]">{row.value > 0 ? pct(row.value) : '—'}</span>
                    </div>
                    <Progress value={row.value} color={row.color} className="mt-1.5" />
                  </div>
                ))}
                {state.stats.completedLifetime === 0 && (
                  <div className="text-[0.66rem] text-[#7e93b5]">
                    No sessions yet — quality values populate from real completions.
                  </div>
                )}
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2">
                {[
                  { label: 'Trap fails', value: num(trapFails) },
                  { label: 'Captcha blocks', value: num(captchaBlocks) },
                  { label: 'Manual reviews', value: num(manualReviews) },
                  { label: 'Session retries', value: num(sessionRetries) },
                ].map((item) => (
                  <div key={item.label} className="rounded-lg border border-white/6 bg-white/[0.02] px-2.5 py-2">
                    <div className="text-[0.7rem] uppercase tracking-[0.12em] text-[#7e93b5]">{item.label}</div>
                    <div className="num mt-0.5 text-[0.72rem] text-[#d3e2f6]">{item.value}</div>
                  </div>
                ))}
              </div>
            </Panel>
          </FadeIn>

          <FadeIn delay={0.22}>
            <Panel className="p-4">
              <SectionHeading label="Runtime" title="Fleet cadence" hint="Authenticated sessions only" />
              <div className="mt-3 space-y-2.5">
                {[
                  { icon: Bot, label: 'Active agents', value: `${state.stats.workersOnline}/${state.stats.workersConfigured}` },
                  { icon: Timer, label: 'Avg mission time', value: `${state.stats.avgMinutes}m` },
                  { icon: Gauge, label: 'Throughput', value: `${state.stats.throughputHour.toFixed(1)}/hr` },
                  { icon: Clock3, label: 'Next cycle', value: nextCycle },
                ].map((row) => (
                  <div key={row.label} className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-[0.72rem] text-[#8ea3c2]">
                      <row.icon size={11} className="text-[#6f86a8]" /> {row.label}
                    </span>
                    <span className="num text-[0.64rem] text-[#d3e2f6]">{row.value}</span>
                  </div>
                ))}
              </div>
              <div className="mt-3 flex items-center gap-1.5 border-t border-white/5 pt-2.5">
                <StatusDot tone="mint" pulse />
                <span className="text-[0.68rem] text-[#7f9a92]">
                  {state.system.status.toUpperCase()} · {state.system.cycle.authenticated} authenticated · {state.system.cycle.mode}
                </span>
              </div>
            </Panel>
          </FadeIn>
        </div>
      </div>
    </div>
  )
}
