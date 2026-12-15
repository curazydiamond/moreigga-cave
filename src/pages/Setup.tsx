import {
  CheckCircle2,
  Copy,
  ExternalLink,
  KeyRound,
  Rocket,
  Search,
  ShieldCheck,
  Terminal,
  Workflow,
  Zap,
} from 'lucide-react'
import { useState } from 'react'
import { useToast } from '../components/Toast'
import {
  Badge,
  FadeIn,
  Panel,
  PlatformGlyph,
  SectionHeading,
  StatusDot,
} from '../components/ui'
import { BOT_WORKFLOW_URL, REPO_URL } from '../lib/config'
import { cycleLabel, money } from '../lib/format'
import { useData } from '../lib/store'
import type { Platform } from '../lib/types'

function envKey(id: string) {
  return `MOREIGGA_SESSION_${id.toUpperCase().replace(/[^A-Z0-9]/g, '_')}`
}

function CodeBlock({ value, onCopy }: { value: string; onCopy: () => void }) {
  return (
    <div className="flex items-center gap-2 rounded-lg border border-white/8 bg-[#050a12] px-2.5 py-2">
      <code title={value} className="min-w-0 flex-1 truncate font-mono text-[0.72rem] text-[#cfe0f6]">{value}</code>
      <button type="button" className="icon-button h-6 w-6 shrink-0" onClick={onCopy} aria-label={`Copy ${value}`}>
        <Copy size={11} />
      </button>
    </div>
  )
}

function PlatformRow({ platform, onCopy }: { platform: Platform; onCopy: (value: string, label: string) => void }) {
  return (
    <div className="flex items-center gap-2.5 border-b border-white/[0.045] px-3 py-2.5 last:border-0">
      <PlatformGlyph short={platform.short} color={platform.color} size={26} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="truncate text-[0.7rem] font-semibold text-[#d3e2f6]">{platform.name}</span>
          <span className="hidden font-mono text-[0.7rem] text-[#7e93b5] sm:inline">{platform.id}</span>
        </div>
        <button
          type="button"
          onClick={() => onCopy(envKey(platform.id), `Secret name for ${platform.name}`)}
          className="mt-0.5 flex max-w-full items-center gap-1 font-mono text-[0.7rem] text-[#7e93b5] hover:text-mint"
          title={`Copy ${envKey(platform.id)}`}
        >
          <KeyRound size={9} className="shrink-0" />
          <span className="truncate">{envKey(platform.id)}</span>
        </button>
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        <Badge tone={platform.authState === 'authenticated' ? 'mint' : 'steel'}>
          {platform.authState === 'authenticated' ? 'authenticated' : 'linked · no session'}
        </Badge>
        <button
          type="button"
          className="icon-button h-6 w-6 shrink-0"
          onClick={() => onCopy(envKey(platform.id), `Secret name for ${platform.name}`)}
          aria-label={`Copy secret name for ${platform.name}`}
        >
          <Copy size={10} />
        </button>
      </div>
    </div>
  )
}

export function Setup() {
  const { state } = useData()
  const { push } = useToast()
  const [query, setQuery] = useState('')
  const [showAll, setShowAll] = useState(false)
  if (!state) return null

  const authenticated = state.system.cycle.authenticated
  const copy = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value)
      push('Copied', label, 'info')
    } catch {
      push('Clipboard unavailable', value, 'warn')
    }
  }

  const filtered = state.platforms.filter((platform) => {
    const haystack = `${platform.name} ${platform.id} ${envKey(platform.id)}`.toLowerCase()
    return haystack.includes(query.toLowerCase())
  })
  const visible = showAll ? filtered : filtered.slice(0, 10)
  const nextCycle = cycleLabel(state.system.nextSweep, authenticated)
  const totalAvailable = state.platforms.reduce((sum, platform) => sum + platform.available, 0)

  return (
    <div className="space-y-5">
      <FadeIn>
        <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="live-dot" />
              <span className="hud-label hud-label-mint">Ignition sequence</span>
            </div>
            <h1 className="display mt-2 text-[2rem] font-semibold leading-[1.02] text-[#eef6ff] sm:text-[2.35rem]">
              Connect a rail. Start the cave.
            </h1>
            <p className="mt-2 max-w-2xl text-[0.8rem] leading-relaxed text-[#8ea3c2]">
              A session is a Playwright storage state with at least one valid cookie. Add one, store it as a secret,
              and the next 30-minute cycle switches from dry-run to live.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <a href={BOT_WORKFLOW_URL} target="_blank" rel="noreferrer noopener" className="button-ghost">
              <Workflow size={13} /> Bot workflow
            </a>
            <a
              href={`${REPO_URL}/settings/secrets/actions/new`}
              target="_blank"
              rel="noreferrer noopener"
              className="button-primary"
            >
              <KeyRound size={13} /> Add a secret
            </a>
          </div>
        </div>
      </FadeIn>

      <div className="grid grid-cols-1 gap-3 xl:grid-cols-12">
        <div className="space-y-3 xl:col-span-8">
          <FadeIn delay={0.04}>
            <Panel className="p-4 sm:p-5">
              <SectionHeading
                label="Three steps"
                title="From linked to live"
                hint="The engine does the rest on its next cycle"
                actions={<Badge tone={authenticated > 0 ? 'mint' : 'amber'}>{authenticated > 0 ? 'live' : 'dry-run'}</Badge>}
              />
              <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
                <div className="flex h-full flex-col rounded-xl border border-white/7 bg-white/[0.018] p-3.5">
                  <div className="flex items-center gap-2">
                    <span className="grid h-6 w-6 place-items-center rounded-lg border border-electric/25 bg-electric/[0.07] font-mono text-[0.7rem] text-electric">01</span>
                    <span className="text-[0.66rem] font-semibold text-[#d3e2f6]">Capture a session</span>
                  </div>
                  <p className="mb-2 mt-2 min-h-[3.2rem] text-[0.68rem] leading-relaxed text-[#7e93b5]">
                    Opens a headed browser. Log in, then press Enter. Saves <code className="text-[#a9bdd8]">.sessions/&lt;id&gt;.json</code>.
                  </p>
                  <div className="mt-auto">
                    <CodeBlock value="npm run session -- prolific" onCopy={() => copy('npm run session -- prolific', 'Session capture command')} />
                  </div>
                </div>
                <div className="flex h-full flex-col rounded-xl border border-white/7 bg-white/[0.018] p-3.5">
                  <div className="flex items-center gap-2">
                    <span className="grid h-6 w-6 place-items-center rounded-lg border border-plasma/25 bg-plasma/[0.07] font-mono text-[0.7rem] text-plasma">02</span>
                    <span className="text-[0.66rem] font-semibold text-[#d3e2f6]">Add the secret</span>
                  </div>
                  <p className="mb-2 mt-2 min-h-[3.2rem] text-[0.68rem] leading-relaxed text-[#7e93b5]">
                    Paste the JSON into a repository secret. Use the exact key for the platform.
                  </p>
                  <div className="mt-auto">
                    <CodeBlock value="MOREIGGA_SESSION_PROLIFIC" onCopy={() => copy('MOREIGGA_SESSION_PROLIFIC', 'Example secret name')} />
                  </div>
                </div>
                <div className="flex h-full flex-col rounded-xl border border-white/7 bg-white/[0.018] p-3.5">
                  <div className="flex items-center gap-2">
                    <span className="grid h-6 w-6 place-items-center rounded-lg border border-mint/25 bg-mint/[0.07] font-mono text-[0.7rem] text-mint">03</span>
                    <span className="text-[0.66rem] font-semibold text-[#d3e2f6]">Enable live mode</span>
                  </div>
                  <p className="mb-2 mt-2 min-h-[3.2rem] text-[0.68rem] leading-relaxed text-[#7e93b5]">
                    Set the repository variable, then run the bot workflow once. Chromium installs on the runner.
                  </p>
                  <div className="mt-auto">
                    <CodeBlock value="MOREIGGA_LIVE=true" onCopy={() => copy('MOREIGGA_LIVE=true', 'Live mode variable')} />
                  </div>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <a href={`${REPO_URL}/settings/variables/actions`} target="_blank" rel="noreferrer noopener" className="button-ghost">
                  <Zap size={12} /> Open repository variables <ExternalLink size={10} />
                </a>
                {authenticated > 0 ? (
                  <a href={BOT_WORKFLOW_URL} target="_blank" rel="noreferrer noopener" className="button-primary">
                    <Rocket size={12} /> Run the first live cycle
                  </a>
                ) : (
                  <button type="button" disabled className="button-primary cursor-not-allowed opacity-45" title="Add a session secret first">
                    <Rocket size={12} /> Waiting for a session
                  </button>
                )}
                <span className="text-[0.64rem] text-[#7e93b5]">
                  {authenticated > 0 ? `${authenticated} authenticated · ${nextCycle}` : 'waiting for a session'}
                </span>
              </div>
            </Panel>
          </FadeIn>

          <FadeIn delay={0.07}>
            <Panel className="overflow-hidden">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/5 p-4">
                <SectionHeading
                  label="Session registry"
                  title="Platform keys"
                  hint={`${state.platforms.length} adapters linked · ${authenticated} authenticated`}
                />
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-2 rounded-xl border border-white/8 bg-[#070d16]/70 px-2.5 py-1.5">
                    <Search size={12} className="text-[#6f86a8]" />
                    <input
                      value={query}
                      onChange={(event) => setQuery(event.target.value)}
                      aria-label="Search platform session keys"
                      placeholder="Search platforms…"
                      className="w-[140px] bg-transparent text-[0.66rem] text-[#d8e7fb] outline-none placeholder:text-[#6f86a8]"
                    />
                  </div>
                  <Badge tone="electric">28 keys</Badge>
                </div>
              </div>
              <div>
                {visible.map((platform) => (
                  <PlatformRow key={platform.id} platform={platform} onCopy={copy} />
                ))}
                {filtered.length === 0 && (
                  <div className="px-4 py-8 text-center text-[0.66rem] text-[#7e93b5]">No platforms match that search.</div>
                )}
              </div>
              {filtered.length > 10 && (
                <div className="border-t border-white/5 p-3 text-center">
                  <button type="button" className="button-ghost" onClick={() => setShowAll((value) => !value)}>
                    {showAll ? 'Show fewer' : `Show all ${filtered.length} platforms`}
                  </button>
                </div>
              )}
            </Panel>
          </FadeIn>
        </div>

        <div className="space-y-3 xl:sticky xl:top-[78px] xl:col-span-4 xl:self-start">
          <FadeIn delay={0.05}>
            <Panel className="p-4">
              <SectionHeading label="Engine status" title="What the cave sees" hint="Derived from the cycle ledger" />
              <div className="mt-3 space-y-2.5">
                {[
                  { label: 'Engine', value: state.system.status, tone: state.system.status === 'operational' ? 'mint' : state.system.status === 'degraded' ? 'coral' : 'amber' },
                  { label: 'Cycle', value: state.system.cycle.mode, tone: state.system.cycle.mode === 'live' ? 'mint' : 'amber' },
                  { label: 'Authenticated', value: `${authenticated}`, tone: authenticated > 0 ? 'mint' : 'electric' },
                  { label: 'Adapters linked', value: `${state.platforms.length}/${state.platforms.length}`, tone: 'electric' },
                  { label: 'Next cycle', value: nextCycle, tone: authenticated > 0 ? 'mint' : 'amber' },
                ].map((row) => (
                  <div key={row.label} className="flex items-center justify-between gap-3">
                    <span className="flex items-center gap-1.5 text-[0.72rem] text-[#8ea3c2]">
                      <StatusDot tone={row.tone} /> {row.label}
                    </span>
                    <span className="num text-[0.64rem] text-[#d3e2f6]">{row.value}</span>
                  </div>
                ))}
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-white/5 pt-2.5">
                <span className="text-[0.66rem] text-[#7e93b5]">Claimable</span>
                <span className="num text-[0.68rem] font-semibold text-mint">{money(totalAvailable)}</span>
              </div>
            </Panel>
          </FadeIn>

          <FadeIn delay={0.08}>
            <Panel className="p-4">
              <SectionHeading label="Session contract" title="What counts as valid" hint="Strict, so the engine stays honest" />
              <div className="mt-3 space-y-2">
                {[
                  'At least one cookie with name, value, domain, and path',
                  'origins optional; localStorage entries are kept when valid',
                  'One valid session switches the next cycle to live',
                  'Never commit .sessions or paste cookies into the repo',
                  'Provider selectors may need tuning per rail',
                ].map((line) => (
                  <div key={line} className="flex items-start gap-1.5 text-[0.7rem] leading-relaxed text-[#8ea3c2]">
                    <CheckCircle2 size={10} className="mt-0.5 shrink-0 text-mint" />
                    {line}
                  </div>
                ))}
              </div>
              <div className="mt-3 rounded-lg border border-electric/15 bg-electric/[0.04] p-2.5">
                <div className="flex items-center gap-1.5 text-[0.7rem] font-semibold text-[#bfe7ff]">
                  <ShieldCheck size={11} /> Read-only setup
                </div>
                <p className="mt-1 text-[0.66rem] leading-relaxed text-[#7e9ab8]">
                  This page only copies names and commands. It never touches a provider account.
                </p>
              </div>
            </Panel>
          </FadeIn>

          <FadeIn delay={0.11}>
            <Panel className="p-4">
              <SectionHeading label="Capture helper" title="Open a browser" hint="Local, headed, no credentials stored here" />
              <div className="mt-2">
                <CodeBlock value="npm run session -- survey-junkie" onCopy={() => copy('npm run session -- survey-junkie', 'Capture helper command')} />
              </div>
              <p className="mt-2 flex items-center gap-1.5 text-[0.66rem] leading-relaxed text-[#7e93b5]">
                <Terminal size={10} /> The helper waits for Enter, then writes .sessions/&lt;id&gt;.json.
              </p>
              <a
                href={`${REPO_URL}#add-sessions`}
                target="_blank"
                rel="noreferrer noopener"
                className="mt-2 flex items-center justify-between border-t border-white/5 pt-2.5 text-[0.7rem] font-semibold text-[#8fa5c4] hover:text-mint"
              >
                Read session docs <ExternalLink size={10} />
              </a>
            </Panel>
          </FadeIn>
        </div>
      </div>
    </div>
  )
}
