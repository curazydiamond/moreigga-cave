import {
  Copy,
  ExternalLink,
  KeyRound,
  Rocket,
  Search,
  ShieldCheck,
} from 'lucide-react'
import { useState } from 'react'
import { useToast } from '../components/Toast'
import {
  Badge,
  FadeIn,
  PageHeader,
  Panel,
  PlatformGlyph,
  SectionHeading,
} from '../components/ui'
import { BOT_WORKFLOW_URL, REPO_URL } from '../lib/config'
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
        {platform.authState === 'authenticated' && <Badge tone="mint">authenticated</Badge>}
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

  return (
    <div className="space-y-5">
      <FadeIn>
        <PageHeader
          eyebrow="System"
          title="Setup"
          description="Capture a Playwright storage state, add it as a repository secret, and let the next cycle run live."
        />
      </FadeIn>

      <div className="space-y-3">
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
                  <div className="mt-auto space-y-2">
                    <CodeBlock value="npm run session -- prolific" onCopy={() => copy('npm run session -- prolific', 'Session capture command')} />
                    <button
                      type="button"
                      className="button-primary w-full"
                      onClick={() => copy('npm run session -- prolific', 'Session capture command')}
                    >
                      <Copy size={12} /> Copy capture command
                    </button>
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
                  <div className="mt-auto space-y-2">
                    <CodeBlock value="MOREIGGA_SESSION_PROLIFIC" onCopy={() => copy('MOREIGGA_SESSION_PROLIFIC', 'Example secret name')} />
                    <a
                      href={`${REPO_URL}/settings/secrets/actions/new`}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="button-ghost w-full"
                    >
                      <KeyRound size={12} /> Open GitHub secrets
                    </a>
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
                  <div className="mt-auto space-y-2">
                    <CodeBlock value="MOREIGGA_LIVE=true" onCopy={() => copy('MOREIGGA_LIVE=true', 'Live mode variable')} />
                    <a
                      href={`${REPO_URL}/settings/variables/actions`}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="button-ghost w-full"
                    >
                      Open repository variables <ExternalLink size={10} />
                    </a>
                    {authenticated > 0 && (
                      <a href={BOT_WORKFLOW_URL} target="_blank" rel="noreferrer noopener" className="button-primary w-full">
                        <Rocket size={12} /> Run first live cycle
                      </a>
                    )}
                  </div>
                </div>
              </div>
              <div className="mt-3 flex items-start gap-2 rounded-lg border border-amber/15 bg-amber/[0.035] px-3 py-2.5 text-[0.68rem] leading-relaxed text-[#e4d5a8]">
                <ShieldCheck size={12} className="mt-0.5 shrink-0 text-amber" />
                At least one valid cookie is required. origins is optional. Never commit .sessions or paste cookies into the repo.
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
    </div>
  )
}
