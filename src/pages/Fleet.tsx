import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Badge,
  FadeIn,
  PageHeader,
  Panel,
  PlatformGlyph,
  SectionHeading,
} from '../components/ui'
import { useData } from '../lib/store'

const workerTone = (status: string) =>
  status === 'running' ? 'mint' : status === 'syncing' ? 'electric' : status === 'cooldown' ? 'amber' : 'steel'

export function Fleet() {
  const { state } = useData()
  const [showAllRails, setShowAllRails] = useState(false)
  if (!state) return null

  const authenticated = state.system.cycle.authenticated
  const rails = [...state.platforms].sort(
    (a, b) => Number(b.authState === 'authenticated') - Number(a.authState === 'authenticated') || a.name.localeCompare(b.name),
  )
  const visibleRails = showAllRails ? rails : rails.slice(0, 10)

  return (
    <div className="space-y-5">
      <FadeIn>
        <PageHeader
          eyebrow="System"
          title="Fleet"
          description={`${state.stats.workersOnline}/${state.stats.workersConfigured} workers active · ${authenticated} authenticated · ${state.platforms.length} adapters linked.`}
          actions={
            authenticated === 0 ? (
              <Link to="/setup" className="button-primary">
                Set up session
              </Link>
            ) : undefined
          }
        />
      </FadeIn>

      <FadeIn delay={0.04}>
        <Panel className="overflow-hidden">
          <div className="border-b border-white/[0.06] p-4">
            <SectionHeading
              label="Workers"
              title="Configured roster"
              hint={`${state.stats.workersOnline} active · ${state.stats.workersConfigured} configured`}
            />
          </div>
          {state.workers.map((worker) => (
            <div key={worker.id} className="flex items-center gap-3 border-b border-white/[0.04] px-4 py-2.5 last:border-0">
              <span className="w-[72px] font-mono text-[0.68rem] font-semibold tracking-wide text-[#d8e7fb]">{worker.callsign}</span>
              <span className="hidden w-[90px] font-mono text-[0.6rem] text-[#7e93b5] sm:block">
                {worker.id} · T{worker.thread}
              </span>
              <span className="w-[104px] text-[0.66rem] text-[#a9bdd8]">{worker.region}</span>
              {worker.status !== 'standby' && (
                <span className="hidden flex-1 truncate text-[0.64rem] text-[#7e93b5] md:block">{worker.currentStep}</span>
              )}
              {worker.status !== 'standby' && <Badge tone={workerTone(worker.status)}>{worker.status}</Badge>}
            </div>
          ))}
        </Panel>
      </FadeIn>

      <FadeIn delay={0.07}>
        <Panel className="overflow-hidden">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/[0.06] p-4">
            <SectionHeading
              label="Adapters"
              title="Platform rails"
              hint={`${state.platforms.length} linked · ${authenticated} authenticated`}
            />
            {rails.length > 10 && (
              <button type="button" className="button-ghost !px-2.5 !py-1 !text-[0.62rem]" onClick={() => setShowAllRails((value) => !value)}>
                {showAllRails ? 'Show 10' : `Show all ${rails.length}`}
              </button>
            )}
          </div>
          {visibleRails.map((platform) => (
            <div key={platform.id} className="flex items-center gap-3 border-b border-white/[0.04] px-4 py-2.5 last:border-0">
              <PlatformGlyph short={platform.short} color={platform.color} size={24} />
              <div className="min-w-0 flex-1">
                <div className="text-[0.7rem] font-medium text-[#d8e7fb]">{platform.name}</div>
                <div className="mt-0.5 truncate text-[0.6rem] text-[#7e93b5]">{platform.focus}</div>
              </div>
              <span className="hidden font-mono text-[0.62rem] text-[#7e93b5] sm:block">trust {platform.trust}</span>
              {platform.authState === 'authenticated' && <Badge tone="mint">authenticated</Badge>}
            </div>
          ))}
        </Panel>
      </FadeIn>
    </div>
  )
}
