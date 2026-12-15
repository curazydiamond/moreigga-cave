import {
  Activity,
  Bot,
  Cpu,
  Fingerprint,
  Gauge,
  ExternalLink,
  Globe2,
  Keyboard,
  Layers,
  MapPin,
  MousePointer2,
  Network,
  Radar,
  Server,
  ShieldCheck,
  Timer,
  Wifi,
  Zap,
} from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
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
} from '../components/ui'
import { BOT_WORKFLOW_URL } from '../lib/config'
import { cn, cycleLabel, num, pct } from '../lib/format'
import { useData, useNow } from '../lib/store'
import type { Platform, Worker } from '../lib/types'

const workerTone = (status: Worker['status']) =>
  status === 'running' ? 'mint' : status === 'syncing' ? 'electric' : status === 'cooldown' ? 'amber' : 'steel'

const regionAccent: Record<string, string> = {
  'Austin edge': '#5dffb2',
  'Dallas edge': '#3db7ff',
  Ashburn: '#a06bff',
  Columbus: '#ffd166',
  'Des Moines': '#ff9f5a',
  Phoenix: '#5ce1e6',
}

function AgentCard({
  worker,
  missionTitle,
  platform,
}: {
  worker: Worker
  missionTitle?: string
  platform?: Platform
}) {
  if (worker.status === 'standby') {
    return (
      <div className="flex items-center gap-2.5 rounded-xl border border-white/6 bg-white/[0.015] px-3 py-2.5">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-white/8 bg-white/[0.025] text-[#7e93b5]">
          <Bot size={13} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="font-mono text-[0.66rem] font-semibold tracking-wide text-[#cfe0f6]">{worker.callsign}</span>
            <span className="font-mono text-[0.7rem] text-[#6f86a8]">{worker.id} · T{worker.thread}</span>
          </div>
          <div className="mt-0.5 flex items-center gap-1.5 text-[0.64rem] text-[#7e93b5]">
            <MapPin size={8} /> {worker.region}
            <span>·</span>
            <span>{worker.currentStep}</span>
          </div>
        </div>
        <Badge tone="steel">standby</Badge>
      </div>
    )
  }
  return (
    <div className="group rounded-xl border border-white/6 bg-white/[0.018] p-3 transition-colors hover:border-mint/20 hover:bg-mint/[0.022]">
      <div className="flex items-start gap-2.5">
        <span
          className={cn(
            'relative grid h-9 w-9 shrink-0 place-items-center rounded-xl border',
            worker.status === 'running'
              ? 'border-mint/25 bg-mint/[0.07] text-mint'
              : 'border-electric/25 bg-electric/[0.07] text-electric',
          )}
        >
          <Bot size={15} />
          {worker.status === 'running' && (
            <span className="absolute -right-0.5 -top-0.5 h-1.5 w-1.5 rounded-full bg-mint shadow-[0_0_8px_rgba(93,255,178,0.9)]" />
          )}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[0.7rem] font-semibold tracking-wide text-[#d9e8fb]">{worker.callsign}</span>
            <Badge tone={workerTone(worker.status)}>{worker.status}</Badge>
          </div>
          <div className="mt-0.5 flex items-center gap-1.5 text-[0.72rem] text-[#7e93b5]">
            <span className="font-mono">{worker.id}</span>
            <span>·</span>
            <span>thread {worker.thread}</span>
            <span>·</span>
            <span className="flex items-center gap-0.5">
              <MapPin size={8} /> {worker.region}
            </span>
          </div>
        </div>
      </div>

      <div className="mt-3 rounded-lg border border-white/5 bg-[#060b13]/60 px-2.5 py-2">
        <div className="flex items-center gap-1.5 text-[0.7rem] uppercase tracking-[0.12em] text-[#7e93b5]">
          {worker.status === 'running' ? (
            <Zap size={9} className="text-mint" />
          ) : worker.status === 'syncing' ? (
            <Radar size={9} className="text-electric" />
          ) : (
            <Bot size={9} className="text-[#7e93b5]" />
          )}
          {worker.status === 'running' ? 'Executing' : worker.status === 'syncing' ? 'Session armed' : 'Standby'}
        </div>
        <div className="mt-0.5 truncate text-[0.72rem] font-semibold text-[#cfe0f6]">
          {missionTitle ?? worker.currentStep}
        </div>
        <div className="mt-0.5 truncate text-[0.72rem] text-[#7e93b5]">
          {worker.status === 'running'
            ? worker.currentStep
            : worker.status === 'syncing'
              ? 'Syncing session state'
              : 'Awaiting authenticated session'}
        </div>
      </div>

      <div className="mt-2.5 grid grid-cols-3 gap-1.5">
        {[
          { label: 'Today', value: num(worker.completedToday) },
          { label: 'Accuracy', value: worker.accuracy > 0 ? pct(worker.accuracy) : '—' },
          { label: 'Latency', value: worker.latencyMs > 0 ? `${worker.latencyMs}ms` : '—' },
        ].map((m) => (
          <div key={m.label} className="rounded-md border border-white/5 bg-white/[0.015] px-1.5 py-1">
            <div className="text-[0.72rem] uppercase tracking-[0.1em] text-[#6f86a8]">{m.label}</div>
            <div className="num mt-0.5 text-[0.68rem] text-[#b9cae3]">{m.value}</div>
          </div>
        ))}
      </div>
      <div className="mt-2 flex items-center gap-2">
        <span className="flex items-center gap-1 font-mono text-[0.66rem] text-[#6f86a8]">
          <Wifi size={8} /> {worker.uptime.toFixed(2)}%
        </span>
        {platform && (
          <span className="ml-auto flex items-center gap-1 text-[0.72rem] text-[#7e93b5]">
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: platform.color }} />
            {platform.name}
          </span>
        )}
      </div>
      <div className="mt-1.5">
        <Progress value={worker.accuracy} height={2} color={worker.status === 'running' ? '#5dffb2' : '#3db7ff'} />
      </div>
      <div className="mt-1 text-right font-mono text-[0.72rem] text-[#6f86a8]">{worker.currentStep}</div>
    </div>
  )
}

export function Fleet() {
  const { state } = useData()
  const { push } = useToast()
  const now = useNow(30_000)
  const [showAllRails, setShowAllRails] = useState(false)
  if (!state) return null

  const platformMap = new Map(state.platforms.map((p) => [p.id, p]))
  const missionMap = new Map(state.missions.map((m) => [m.id, m]))
  const active = state.stats.workersOnline
  const nextCycle = cycleLabel(state.system.nextSweep, state.system.cycle.authenticated, now)
  const regions = Array.from(new Set(state.workers.map((w) => w.region))).map((region) => {
    const group = state.workers.filter((w) => w.region === region)
    return {
      region,
      count: group.length,
      latency: Math.round(group.reduce((s, w) => s + w.latencyMs, 0) / group.length),
      accent: regionAccent[region] ?? '#5dffb2',
    }
  })
  const railsBySupply = [...state.platforms].sort((a, b) => a.name.localeCompare(b.name))

  return (
    <div className="space-y-5">
      <FadeIn>
        <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="live-dot" />
              <span className="hud-label hud-label-mint">Agent fleet</span>
            </div>
            <h1 className="display mt-2 text-[2rem] font-semibold leading-[1.02] text-[#eef6ff] sm:text-[2.35rem]">
              {state.stats.workersOnline} active. {state.stats.workersConfigured} configured.
            </h1>
            <p className="mt-2 max-w-2xl text-[0.8rem] leading-relaxed text-[#8ea3c2]">
              Each configured worker maps to an authenticated rail in live mode. In dry-run no browser runs.
              The cycle launches up to 4 adapters concurrently across the 14 worker slots.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-2 rounded-xl border border-mint/20 bg-mint/[0.05] px-3 py-2">
              <Cpu size={13} className="text-mint" />
              <div>
                <div className="num text-[0.7rem] font-semibold text-[#c9ffe4]">
                  {active} active · {state.stats.workersConfigured} configured
                </div>
                <div className="text-[0.7rem] uppercase tracking-[0.13em] text-[#6e8da4]">
                  {state.system.cycle.authenticated} authenticated · {state.system.cycle.mode}
                </div>
              </div>
            </div>
            <a href={BOT_WORKFLOW_URL} target="_blank" rel="noreferrer noopener" className="button-ghost">
              <ExternalLink size={13} /> Bot workflow
            </a>
            <button
              type="button"
              className="button-primary"
              onClick={() => {
                const checks = [
                  { name: 'ledger freshness', pass: Date.now() - new Date(state.system.lastSync).getTime() < 45 * 60_000 },
                  { name: 'adapter alignment', pass: state.system.cycle.adaptersAligned === state.system.cycle.adaptersLoaded },
                  { name: 'cycle self-checks', pass: state.system.cycle.selfChecks.every((check) => check.pass) },
                  { name: 'payout URL contract', pass: state.platforms.every((platform) => platform.payoutUrl.startsWith('https://')) },
                ]
                const failed = checks.filter((check) => !check.pass)
                if (failed.length === 0) {
                  push('Health check passed', `${checks.length}/${checks.length} checks green across ${state.platforms.length} rails.`, 'ok')
                } else {
                  push('Health check found issues', failed.map((check) => check.name).join(', '), 'warn')
                }
              }}
            >
              <Activity size={13} /> Run health check
            </button>
          </div>
        </div>
      </FadeIn>

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {[
          { label: 'Active agents', value: `${state.stats.workersOnline}/${state.stats.workersConfigured}`, hint: 'authenticated sessions', icon: Bot, accent: '#5dffb2' },
          { label: 'Fleet utilization', value: pct((state.stats.workersOnline / Math.max(1, state.stats.workersConfigured)) * 100, 0), hint: 'active / configured', icon: Gauge, accent: '#3db7ff' },
          { label: 'Avg response', value: state.stats.avgLatency > 0 ? `${state.stats.avgLatency}ms` : '—', hint: 'not measured yet', icon: Timer, accent: '#a06bff' },
          { label: 'Scheduler uptime', value: pct(state.stats.uptime, 2), hint: 'self-check gate', icon: ShieldCheck, accent: '#ffd166' },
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
          <Panel className="p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <SectionHeading
                label="Fleet matrix"
                title="Agent telemetry"
                hint="Current assignments · session state"
                actions={<Badge tone={state.system.status === 'operational' ? 'mint' : state.system.status === 'degraded' ? 'coral' : 'amber'}>{state.system.status}</Badge>}
              />
              <div className="flex items-center gap-3 text-[0.66rem] text-[#7e93b5]">
                <span className="flex items-center gap-1">
                  <StatusDot tone="mint" /> active
                </span>
                <span className="flex items-center gap-1">
                  <StatusDot tone="steel" /> standby
                </span>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/6 bg-white/[0.018] px-3 py-2.5">
              <span className="text-[0.72rem] text-[#8ea3c2]">
                {active} active · {state.stats.workersConfigured} configured · {state.system.cycle.authenticated} authenticated
              </span>
              {state.system.cycle.authenticated === 0 ? (
                <Link to="/setup" className="button-ghost !px-2 !py-1 !text-[0.68rem]">
                  Connect session
                </Link>
              ) : (
                <span className="text-[0.66rem] text-[#7e93b5]">{nextCycle}</span>
              )}
            </div>
            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {state.workers.map((worker) => (
                <AgentCard
                  key={worker.id}
                  worker={worker}
                  missionTitle={worker.missionId ? missionMap.get(worker.missionId)?.title : undefined}
                  platform={worker.platformId ? platformMap.get(worker.platformId) : undefined}
                />
              ))}
            </div>
          </Panel>
        </FadeIn>

        <div className="space-y-3 xl:col-span-4">
          <FadeIn delay={0.15}>
            <Panel className="p-4">
              <SectionHeading label="Anti-detection mesh" title="Human-grade posture" hint="Applied to every session" />
              <div className="mt-4 flex items-center justify-center">
                <Ring value={state.stats.attentionPassRate} size={124} stroke={6} color="#5dffb2">
                  <div className="text-center">
                    <div className="num text-[1.2rem] font-semibold text-[#f0fff9] text-glow-mint">
                      {state.stats.attentionPassRate > 0 ? pct(state.stats.attentionPassRate) : '—'}
                    </div>
                    <div className="text-[0.66rem] uppercase tracking-[0.14em] text-[#6f8f88]">measured pass</div>
                  </div>
                </Ring>
              </div>
              <div className="mt-3 space-y-2">
                {[
                  { label: 'Fingerprint rotation', icon: Fingerprint, ready: true },
                  { label: 'Mouse entropy', icon: MousePointer2, ready: true },
                  { label: 'Typing cadence', icon: Keyboard, ready: true },
                  { label: 'Answer consistency', icon: Network, ready: state.profile.consistency > 0 },
                  { label: 'Trap resolution', icon: ShieldCheck, ready: state.profile.attentionAccuracy > 0 },
                ].map((row) => (
                  <div key={row.label} className="flex items-center justify-between text-[0.7rem]">
                    <span className="flex items-center gap-1.5 text-[#8ea3c2]">
                      <row.icon size={10} className="text-[#6f86a8]" /> {row.label}
                    </span>
                    {row.ready ? (
                      <span className="flex items-center gap-1 text-[0.64rem] font-semibold text-mint">
                        <span className="h-1.5 w-1.5 rounded-full bg-mint shadow-[0_0_6px_rgba(93,255,178,0.8)]" /> armed
                      </span>
                    ) : (
                      <span className="num text-[0.68rem] text-[#7e93b5]">—</span>
                    )}
                  </div>
                ))}
              </div>
              <div className="mt-3 border-t border-white/5 pt-2.5 text-center text-[0.64rem] text-[#7e93b5]">
                {state.stats.completedToday > 0
                  ? 'Measured from live sessions'
                  : 'Modules armed · measured values appear after first session'}
              </div>
            </Panel>
          </FadeIn>

          <FadeIn delay={0.18}>
            <Panel className="p-4">
              <SectionHeading label="Edge regions" title="Egress distribution" hint="Configured egress labels" />
              <div className="mt-3 space-y-2.5">
                {regions.map((region) => (
                  <div key={region.region}>
                    <div className="flex items-center gap-2 text-[0.7rem]">
                      <span className="h-1.5 w-1.5 rounded-full" style={{ background: region.accent }} />
                      <span className="flex-1 text-[#8ea3c2]">{region.region}</span>
                      <span className="font-mono text-[0.64rem] text-[#7e93b5]">{region.count} workers</span>
                      <span className="num text-[0.66rem] text-[#cfe0f6]">{region.latency > 0 ? `${region.latency}ms` : '—'}</span>
                    </div>
                    <Progress value={region.latency > 0 ? 100 - Math.min(70, region.latency / 6) : 0} height={2} color={region.accent} className="mt-1" />
                  </div>
                ))}
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-white/5 pt-2.5 text-[0.66rem]">
                <span className="text-[#7e93b5]">Proxy egress</span>
                <span className="num text-mint">MOREIGGA_PROXY optional</span>
              </div>
            </Panel>
          </FadeIn>

          <FadeIn delay={0.21}>
            <Panel className="p-4">
              <SectionHeading label="Runtime" title="Concurrency & cadence" hint="All threads accounted for" />
              <div className="mt-3 space-y-2.5">
                {[
                  { icon: Layers, label: 'Concurrent adapters', value: '4' },
                  { icon: Bot, label: 'Active agents', value: `${state.stats.workersOnline}` },
                  { icon: Radar, label: 'Cycle interval', value: '30 min' },
                  { icon: Timer, label: 'Next cycle', value: nextCycle },
                  { icon: Server, label: 'Runtime region', value: 'us-east-1' },
                ].map((row) => (
                  <div key={row.label} className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-[0.7rem] text-[#8ea3c2]">
                      <row.icon size={10} className="text-[#6f86a8]" /> {row.label}
                    </span>
                    <span className="num text-[0.7rem] text-[#cfe0f6]">{row.value}</span>
                  </div>
                ))}
              </div>
              <div className="mt-3 flex items-center gap-1.5 rounded-lg border border-electric/15 bg-electric/[0.04] p-2.5">
                <Globe2 size={11} className="shrink-0 text-electric" />
                <span className="text-[0.66rem] leading-relaxed text-[#7e9ab8]">
                  Proxy egress is used when MOREIGGA_PROXY is set. User agent and viewport rotate per adapter context.
                </span>
              </div>
            </Panel>
          </FadeIn>
        </div>
      </div>

      <FadeIn delay={0.24}>
        <Panel className="p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <SectionHeading
              label="Platform rails"
              title="28 provider adapters"
              hint="Discovery, completion and payout integrations"
              actions={<Badge tone="electric">28/28 linked</Badge>}
            />
            <div className="flex items-center gap-2 text-[0.66rem] text-[#7e93b5]">
              <span className="live-dot" /> adapter registry
            </div>
          </div>
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {(showAllRails ? railsBySupply : railsBySupply.slice(0, 12)).map((platform) => (
              <div
                key={platform.id}
                className="flex items-center gap-2.5 rounded-xl border border-white/6 bg-white/[0.018] px-2.5 py-2 transition-colors hover:border-white/12"
              >
                <PlatformGlyph short={platform.short} color={platform.color} size={25} />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[0.72rem] font-semibold text-[#cfe0f6]">{platform.name}</div>
                  <div className="flex items-center gap-1 text-[0.7rem] text-[#7e93b5]">
                    <StatusDot tone={platform.authState === 'authenticated' ? 'mint' : platform.status === 'throttled' ? 'amber' : 'electric'} />
                    {platform.authState} · {platform.supply} supply
                  </div>
                </div>
                <div className="text-right">
                  <div className="num text-[0.66rem] text-[#a9bdd8]">{platform.trust}</div>
                  <div className="text-[0.72rem] uppercase tracking-[0.1em] text-[#6f86a8]">trust</div>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/5 pt-2.5">
            <span className="text-[0.66rem] text-[#7e93b5]">
              Linked means the adapter is configured. Authenticated means a Playwright storage state exists. Integrations stay extensible.
            </span>
            {railsBySupply.length > 12 && (
              <button type="button" className="button-ghost !px-2 !py-1 !text-[0.66rem]" onClick={() => setShowAllRails((value) => !value)}>
                {showAllRails ? 'Show 12' : `Show all ${railsBySupply.length}`}
              </button>
            )}
            <span className="flex items-center gap-1.5 text-[0.66rem] text-[#6f86a8]">
              <Cpu size={10} /> runtime {state.system.version}
            </span>
          </div>
        </Panel>
      </FadeIn>
    </div>
  )
}
