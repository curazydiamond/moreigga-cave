import { Bot, ExternalLink, Rocket } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { EmptyState } from '../components/EmptyState'
import {
  Badge,
  FadeIn,
  PageHeader,
  Panel,
  PlatformGlyph,
  Progress,
  Tabs,
} from '../components/ui'
import { BOT_WORKFLOW_URL } from '../lib/config'
import { cycleLabel, money, num, pct, statusTone, timeAgo } from '../lib/format'
import { useData, useNow } from '../lib/store'
import type { Mission, Platform } from '../lib/types'

type Tab = 'active' | 'history'

function MissionCard({ mission, platform }: { mission: Mission; platform?: Platform }) {
  const progress = mission.status === 'completing' ? 92 : (mission.step / 7) * 100
  const current = mission.steps[Math.min(mission.step, 6)]?.label ?? 'Reward confirmation'
  const active = mission.status === 'running' || mission.status === 'completing'
  return (
    <Panel className="p-4">
      <div className="flex items-start gap-3">
        {platform && <PlatformGlyph short={platform.short} color={platform.color} size={32} />}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={statusTone(mission.status)}>{mission.status}</Badge>
            <span className="font-mono text-[0.6rem] text-[#7e93b5]">{mission.id}</span>
          </div>
          <div className="mt-1.5 truncate text-[0.76rem] font-medium text-[#d8e7fb]">{mission.title}</div>
          <div className="mt-0.5 text-[0.62rem] text-[#7e93b5]">
            {platform?.name} · {mission.category} · {mission.minutes}m
          </div>
        </div>
        <div className="text-right">
          <div className="num text-[0.8rem] font-semibold text-mint">{money(mission.reward)}</div>
          <div className="mt-0.5 flex items-center justify-end gap-1 font-mono text-[0.58rem] text-[#7e93b5]">
            <Bot size={9} /> {mission.workerId}
          </div>
        </div>
      </div>
      <div className="mt-3 flex items-center gap-2">
        <div className="flex-1">
          <Progress value={progress} color={mission.status === 'completing' ? '#3db7ff' : '#5dffb2'} />
        </div>
        <span className="num text-[0.6rem] text-[#7e93b5]">{Math.round(progress)}%</span>
      </div>
      <div className="mt-2 flex items-center justify-between gap-2 text-[0.62rem] text-[#7e93b5]">
        <span>{active ? current : mission.completedAt ? timeAgo(mission.completedAt) : current}</span>
        <span>{mission.attentionPassed}/{mission.attentionTotal} checks</span>
      </div>
    </Panel>
  )
}

export function Missions() {
  const { state } = useData()
  const now = useNow(30_000)
  const [tab, setTab] = useState<Tab>('active')
  if (!state) return null

  const platformMap = new Map(state.platforms.map((platform) => [platform.id, platform]))
  const active = state.missions.filter((mission) => mission.status === 'running' || mission.status === 'completing')
  const history = state.missions.filter((mission) => !['running', 'completing'].includes(mission.status))
  const completed24 = state.hourly.reduce((sum, point) => sum + point.completed, 0)
  const avgConfidence = active.length === 0 ? null : active.reduce((sum, mission) => sum + mission.confidence, 0) / active.length
  const hasMissions = state.missions.length > 0

  return (
    <div className="space-y-5">
      <FadeIn>
        <PageHeader
          eyebrow="Execution"
          title="Missions"
          description={
            hasMissions
              ? `${active.length} in flight · ${history.length} completed missions in the ledger.`
              : 'No missions yet. The next live cycle claims work once a session is authenticated.'
          }
          actions={
            <>
              <a href={BOT_WORKFLOW_URL} target="_blank" rel="noreferrer noopener" className="button-ghost">
                <ExternalLink size={13} /> Bot workflow
              </a>
              <a href={BOT_WORKFLOW_URL} target="_blank" rel="noreferrer noopener" className="button-primary">
                <Rocket size={13} /> Run cycle
              </a>
            </>
          }
        />
      </FadeIn>

      {!hasMissions ? (
        <FadeIn delay={0.04}>
          <Panel className="p-4">
            <EmptyState
              icon={Rocket}
              title="No missions yet"
              body="Set up a session and the next 30-minute cycle will claim the highest-fit surveys."
              action={<Link to="/setup" className="button-primary">Set up session</Link>}
            />
          </Panel>
        </FadeIn>
      ) : (
        <>
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: 'Active', value: num(active.length) },
              { label: 'Completed 24h', value: num(completed24) },
              { label: 'Session trust', value: avgConfidence === null ? '—' : pct(avgConfidence) },
            ].map((item, index) => (
              <FadeIn key={item.label} delay={0.03 * index}>
                <Panel className="p-4">
                  <div className="text-[0.66rem] font-medium text-[#7e93b5]">{item.label}</div>
                  <div className="num mt-1.5 text-[1.3rem] font-semibold text-[#f0f7ff]">{item.value}</div>
                </Panel>
              </FadeIn>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <Tabs
              value={tab}
              onChange={setTab}
              tabs={[
                { value: 'active', label: 'Active', count: active.length },
                { value: 'history', label: 'History', count: history.length },
              ]}
            />
            <span className="text-[0.62rem] text-[#7e93b5]">{cycleLabel(state.system.nextSweep, state.system.cycle.authenticated, now)}</span>
          </div>

          {tab === 'active' ? (
            active.length === 0 ? (
              <Panel className="p-4">
                <EmptyState icon={Rocket} title="No active missions" body="The next live cycle will claim work from the queue." compact />
              </Panel>
            ) : (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {active.map((mission) => (
                  <MissionCard key={mission.id} mission={mission} platform={platformMap.get(mission.platformId)} />
                ))}
              </div>
            )
          ) : (
            <Panel className="overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px]">
                  <thead>
                    <tr className="border-b border-white/[0.06] text-left">
                      {['Mission', 'Platform', 'Agent', 'Reward', 'Attention', 'Completed', 'Status'].map((header) => (
                        <th key={header} className="px-4 py-2.5 text-[0.62rem] font-semibold uppercase tracking-[0.1em] text-[#7e93b5]">
                          {header}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {history.map((mission) => {
                      const platform = platformMap.get(mission.platformId)
                      return (
                        <tr key={mission.id} className="table-row border-b border-white/[0.04]">
                          <td className="px-4 py-3">
                            <div className="max-w-[260px] truncate text-[0.72rem] font-medium text-[#d8e7fb]">{mission.title}</div>
                            <div className="mt-0.5 font-mono text-[0.58rem] text-[#7e93b5]">{mission.id}</div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              {platform && <PlatformGlyph short={platform.short} color={platform.color} size={22} />}
                              <span className="text-[0.68rem] text-[#a9bdd8]">{platform?.name}</span>
                            </div>
                          </td>
                          <td className="px-4 py-3 font-mono text-[0.64rem] text-[#8ea3c2]">{mission.workerId}</td>
                          <td className="px-4 py-3 num text-[0.72rem] font-semibold text-mint">{money(mission.reward)}</td>
                          <td className="px-4 py-3 num text-[0.66rem] text-[#cfe0f6]">{mission.attentionPassed}/{mission.attentionTotal}</td>
                          <td className="px-4 py-3 text-[0.64rem] text-[#7e93b5]">{mission.completedAt ? timeAgo(mission.completedAt, now) : '—'}</td>
                          <td className="px-4 py-3"><Badge tone={statusTone(mission.status)}>{mission.status}</Badge></td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </Panel>
          )}
        </>
      )}
    </div>
  )
}
