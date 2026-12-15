import {
  Briefcase,
  Car,
  CheckCircle2,
  Clock3,
  Fingerprint,
  Gift,
  GraduationCap,
  Heart,
  Home,
  Landmark,
  MapPin,
  MonitorSmartphone,
  Plane,
  Radar,
  ScanFace,
  ShieldCheck,
  Sparkles,
  UserRound,
  Wallet,
  Zap,
} from 'lucide-react'
import { useState } from 'react'
import { useToast } from '../components/Toast'
import { useLocalSetting } from '../lib/useLocalSetting'
import {
  Badge,
  FadeIn,
  Panel,
  Ring,
  SectionHeading,
  StatusDot,
} from '../components/ui'
import { cn, num, pct } from '../lib/format'
import { useData } from '../lib/store'

const directiveSeed = [
  {
    id: 'discovery',
    title: 'Continuous discovery',
    detail: 'Run the 30-minute cycle across all 28 adapters; never let the queue go dry.',
    icon: Radar,
    tone: '#5dffb2',
  },
  {
    id: 'guard',
    title: 'Attention / trap guard',
    detail: 'Parse every question for instruction traps, honeypots and consistency checks.',
    icon: ShieldCheck,
    tone: '#3db7ff',
  },
  {
    id: 'cadence',
    title: 'Human cadence engine',
    detail: 'Mouse curves, reading dwell, typing rhythm and scroll entropy per session.',
    icon: ScanFace,
    tone: '#a06bff',
  },
  {
    id: 'payout',
    title: 'Payout watch',
    detail: 'Flag every balance that clears its provider minimum and surface the official rail.',
    icon: Wallet,
    tone: '#ffd166',
  },
  {
    id: 'dispatch',
    title: 'Autonomous dispatch',
    detail: 'Claim the highest-fit mission without waiting for approval.',
    icon: Zap,
    tone: '#5ce1e6',
  },
  {
    id: 'rotate',
    title: 'Session rotation',
    detail: 'Rotate fingerprint and use configured proxy egress per session; no repeat patterns.',
    icon: Fingerprint,
    tone: '#ff9f5a',
  },
]

const openTextSamples = [
  {
    question: 'What keeps you with your current bank?',
    answer:
      'Mostly inertia if I am honest. The app works, transfers are instant, and re-linking all my autopay would be a weekend project. I would switch for a meaningfully better savings rate, but not for a small bonus.',
  },
  {
    question: 'Describe your typical grocery run.',
    answer:
      'I do a bigger Costco trip every other weekend and fill in with H-E-B or pickup during the week. I plan around dinners, so the list is usually six or seven meals plus the staples — eggs, coffee, dog food, produce.',
  },
  {
    question: 'How do you decide on a new streaming service?',
    answer:
      'I try it when a specific show pulls me in, usually through a free trial, then decide after a month. Price matters less than whether I am actually using it. We cancelled one last year because it was just sitting there.',
  },
]

export function Profile() {
  const { state } = useData()
  const { push } = useToast()
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set())
  const [directives, setDirectives] = useLocalSetting<Record<string, boolean>>(
    'moreigga.directives',
    Object.fromEntries(directiveSeed.map((d) => [d.id, true])),
  )
  if (!state) return null

  const { profile } = state
  const demographicRows = [
    { label: 'Age', value: `${profile.age}`, icon: UserRound },
    { label: 'Location', value: profile.location, icon: MapPin },
    { label: 'Employment', value: profile.employment, icon: Briefcase },
    { label: 'Role', value: profile.role, icon: Briefcase },
    { label: 'Education', value: profile.education, icon: GraduationCap },
    { label: 'Household income', value: profile.income, icon: Wallet },
    { label: 'Home', value: profile.home, icon: Home },
    { label: 'Vehicle', value: profile.vehicle, icon: Car },
    { label: 'Pets', value: profile.pets, icon: Heart },
    { label: 'Travel', value: profile.travel, icon: Plane },
    { label: 'Tech', value: profile.tech, icon: MonitorSmartphone },
    { label: 'Media', value: profile.media, icon: Heart },
  ]

  return (
    <div className="space-y-5">
      <FadeIn>
        <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="live-dot" />
              <span className="hud-label hud-label-mint">Respondent identity</span>
            </div>
            <h1 className="display mt-2 text-[2rem] font-semibold leading-[1.02] text-[#eef6ff] sm:text-[2.35rem]">
              One believable human. Every survey.
            </h1>
            <p className="mt-2 max-w-2xl text-[0.8rem] leading-relaxed text-[#8ea3c2]">
              The cave answers through a single, stable respondent identity. Demographics, habits and
              written answers stay consistent across providers, so screeners and quality checks see the same
              person each time.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-2 rounded-xl border border-mint/20 bg-mint/[0.05] px-3 py-2">
              <ScanFace size={13} className="text-mint" />
              <div>
                <div className="num text-[0.7rem] font-semibold text-[#c9ffe4]">100% complete</div>
                <div className="text-[0.7rem] uppercase tracking-[0.13em] text-[#6e8da4]">universal profile</div>
              </div>
            </div>
            <button
              type="button"
              className="button-primary"
              onClick={() => {
                const birth = new Date(profile.birthDate)
                const now = new Date()
                let age = now.getFullYear() - birth.getFullYear()
                if (now.getMonth() < birth.getMonth() || (now.getMonth() === birth.getMonth() && now.getDate() < birth.getDate())) age--
                const incomeValues = profile.income.match(/[\d,]+/g)?.map((value) => Number(value.replace(/,/g, ''))) ?? []
                const checks = [
                  { name: 'age', pass: age === profile.age },
                  { name: 'income bracket', pass: incomeValues.length >= 2 && incomeValues[0] < incomeValues[1] },
                  { name: 'session count', pass: profile.surveysAnswered === state.stats.completedLifetime },
                ]
                const failed = checks.filter((check) => !check.pass)
                push(
                  failed.length === 0 ? 'Profile consistency passed' : 'Profile consistency issue',
                  failed.length === 0 ? 'Age, income bracket, and session count agree with the ledger.' : failed.map((check) => check.name).join(', '),
                  failed.length === 0 ? 'ok' : 'warn',
                )
              }}
            >
              <ShieldCheck size={13} /> Verify consistency
            </button>
          </div>
        </div>
      </FadeIn>

      <div className="grid grid-cols-1 gap-3 xl:grid-cols-12">
        <FadeIn delay={0.08} className="xl:col-span-7">
          <div className="space-y-3">
            <Panel className="relative overflow-hidden p-5">
              <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-electric/[0.06] blur-3xl" />
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                <div className="relative">
                  <div className="glass-avatar h-20 w-20 text-[1.1rem]">JE</div>
                  <span className="absolute -bottom-1 -right-1 grid h-6 w-6 place-items-center rounded-full border border-[#071018] bg-mint text-[#06231a]">
                    <CheckCircle2 size={13} />
                  </span>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="display text-[1.35rem] font-semibold text-[#f0f7ff]">{profile.fullName}</h2>
                    <Badge tone="mint">stable identity</Badge>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.64rem] text-[#7e93b5]">
                    <span className="flex items-center gap-1">
                      <MapPin size={10} /> {profile.location}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock3 size={10} /> {profile.birthDate}
                    </span>
                    <span className="flex items-center gap-1">
                      <UserRound size={10} /> {profile.gender} · {profile.maritalStatus}
                    </span>
                  </div>
                  <p className="mt-2 max-w-lg text-[0.66rem] leading-relaxed text-[#7186a6]">
                    {profile.employment} in {profile.industry}. {profile.householdSize}-person household,{' '}
                    {profile.children.toLowerCase() === 'none' ? 'no children' : profile.children.toLowerCase()}. Owns a home in
                    Austin and works a hybrid schedule.
                  </p>
                </div>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-1">
                  {[
                    { label: 'Surveys', value: num(profile.surveysAnswered) },
                    { label: 'Open text', value: num(profile.openTextBank) },
                    { label: 'Trust', value: profile.completionTrust > 0 ? pct(profile.completionTrust) : '—' },
                  ].map((m) => (
                    <div key={m.label} className="rounded-lg border border-white/6 bg-white/[0.02] px-2.5 py-1.5 text-center sm:text-right">
                      <div className="num text-[0.66rem] font-semibold text-[#d3e2f6]">{m.value}</div>
                      <div className="text-[0.64rem] uppercase tracking-[0.12em] text-[#6f86a8]">{m.label}</div>
                    </div>
                  ))}
                </div>
              </div>
            </Panel>

            <Panel className="p-4">
              <SectionHeading label="Demographic dossier" title="The stable answers" hint="Locked across every provider" />
              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {demographicRows.map((row) => (
                  <div key={row.label} className="rounded-lg border border-white/6 bg-white/[0.018] px-2.5 py-2">
                    <div className="flex items-center gap-1.5 text-[0.66rem] uppercase tracking-[0.12em] text-[#6f86a8]">
                      <row.icon size={9} /> {row.label}
                    </div>
                    <div className="mt-0.5 line-clamp-2 text-[0.72rem] font-semibold leading-snug text-[#cfe0f6]" title={row.value}>
                      {row.value}
                    </div>
                  </div>
                ))}
              </div>
            </Panel>

            <Panel className="p-4">
              <SectionHeading label="Answer behavior" title="Personality & habits" hint="Consistent, non-synthetic response profile" />
              <div className="mt-3 space-y-3">
                {profile.groups.map((group) => {
                  const expanded = expandedGroups.has(group.label)
                  const visible = expanded ? group.values : group.values.slice(0, 4)
                  const hidden = group.values.length - visible.length
                  return (
                    <div key={group.label}>
                      <div className="hud-label mb-1.5">{group.label}</div>
                      <div className="flex flex-wrap gap-1.5">
                        {visible.map((value) => (
                          <span key={value} className="chip">
                            {value}
                          </span>
                        ))}
                        {group.values.length > 4 && (
                          <button
                            type="button"
                            className="chip chip-mint"
                            onClick={() =>
                              setExpandedGroups((current) => {
                                const next = new Set(current)
                                if (next.has(group.label)) next.delete(group.label)
                                else next.add(group.label)
                                return next
                              })
                            }
                          >
                            {expanded ? 'show less' : `+${hidden} more`}
                          </button>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </Panel>
          </div>
        </FadeIn>

        <div className="space-y-3 xl:col-span-5">
          <FadeIn delay={0.11}>
            <Panel className="p-4">
              <SectionHeading label="Quality profile" title="Why it passes review" hint="Session-level integrity" />
              <div className="mt-3 grid grid-cols-3 gap-3">
                {[
                  { label: 'Consistency', value: profile.consistency, color: '#5dffb2' },
                  { label: 'Attention', value: profile.attentionAccuracy, color: '#3db7ff' },
                  { label: 'Trust', value: profile.completionTrust, color: '#a06bff' },
                ].map((item) => (
                  <div key={item.label} className="flex flex-col items-center">
                    <Ring value={item.value} size={78} stroke={5} color={item.color}>
                      <div className="text-center">
                        <div className="num text-[0.78rem] font-semibold text-[#f0fff9]">{item.value > 0 ? item.value.toFixed(1) : '—'}</div>
                        <div className="text-[0.4rem] uppercase tracking-[0.12em] text-[#6f8f88]">pct</div>
                      </div>
                    </Ring>
                    <div className="mt-1.5 text-[0.64rem] text-[#7e93b5]">{item.label}</div>
                  </div>
                ))}
              </div>
              {profile.surveysAnswered === 0 && (
                <div className="mt-2 text-center text-[0.64rem] text-[#7e93b5]">
                  No sessions yet — quality values populate after the first live completion.
                </div>
              )}
              <div className="mt-3 space-y-2 border-t border-white/5 pt-3">
                {[
                  'No straight-lining across 12-question batteries',
                  'Opposite-pair answers reconciled before submit',
                  'Trap and honeypot fields ignored exactly as instructed',
                  'Reading dwell matches question length and complexity',
                ].map((line) => (
                  <div key={line} className="flex items-start gap-1.5 text-[0.68rem] text-[#7e93b5]">
                    <CheckCircle2 size={10} className="mt-0.5 shrink-0 text-mint" />
                    {line}
                  </div>
                ))}
              </div>
            </Panel>
          </FadeIn>

          <FadeIn delay={0.14}>
            <Panel className="p-4">
              <SectionHeading label="Automation directives" title="What the cave may do" hint="Saved locally · engine policy in workflow" />
              <div className="mt-3 space-y-2">
                {directiveSeed.map((directive) => {
                  const on = directives[directive.id]
                  return (
                    <button
                      key={directive.id}
                      type="button"
                      aria-pressed={on}
                      onClick={() => {
                        setDirectives({ ...directives, [directive.id]: !on })
                        push(
                          `${directive.title} ${on ? 'off' : 'on'}`,
                          `${directive.detail} Saved locally; engine policy lives in the bot workflow.`,
                          on ? 'warn' : 'ok',
                        )
                      }}
                      className={cn(
                        'flex w-full items-start gap-2.5 rounded-xl border p-2.5 text-left transition-colors',
                        on ? 'border-mint/15 bg-mint/[0.03]' : 'border-white/6 bg-white/[0.015] opacity-70',
                      )}
                    >
                      <span
                        className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg border"
                        style={{ color: directive.tone, borderColor: `${directive.tone}30`, background: `${directive.tone}0d` }}
                      >
                        <directive.icon size={13} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center justify-between gap-2">
                          <span className="text-[0.64rem] font-semibold text-[#cfe0f6]">{directive.title}</span>
                          <span
                            className={cn(
                              'relative h-4 w-7 shrink-0 rounded-full border transition-colors',
                              on ? 'border-mint/40 bg-mint/25' : 'border-white/10 bg-white/5',
                            )}
                          >
                            <span
                              className={cn(
                                'absolute top-0.5 h-2.5 w-2.5 rounded-full transition-all',
                                on ? 'left-3.5 bg-mint shadow-[0_0_6px_rgba(93,255,178,0.8)]' : 'left-0.5 bg-[#7e93b5]',
                              )}
                            />
                          </span>
                        </span>
                        <span className="mt-0.5 block text-[0.64rem] leading-relaxed text-[#7e93b5]">{directive.detail}</span>
                      </span>
                    </button>
                  )
                })}
              </div>
            </Panel>
          </FadeIn>

          <FadeIn delay={0.17}>
            <Panel className="p-4">
              <SectionHeading label="Operating envelope" title="Schedule & limits" hint="No manual administration" />
              <div className="mt-3 grid grid-cols-2 gap-2">
                {[
                  { label: 'Coverage', value: '24 / 7' },
                  { label: 'Agents', value: `${state.stats.workersConfigured} configured` },
                  { label: 'Concurrency', value: '4 adapters' },
                  { label: 'Cycle', value: '30 min' },
                  { label: 'Daily cap', value: 'None' },
                  { label: 'Interventions', value: '0' },
                ].map((item) => (
                  <div key={item.label} className="rounded-lg border border-white/6 bg-white/[0.018] px-2.5 py-2">
                    <div className="text-[0.64rem] uppercase tracking-[0.12em] text-[#6f86a8]">{item.label}</div>
                    <div className="num mt-0.5 text-[0.64rem] font-semibold text-[#cfe0f6]">{item.value}</div>
                  </div>
                ))}
              </div>
              <div className="mt-3 flex items-center gap-1.5 rounded-lg border border-mint/15 bg-mint/[0.04] p-2.5">
                <Sparkles size={11} className="shrink-0 text-mint" />
                <span className="text-[0.64rem] leading-relaxed text-[#7f9a92]">
                  These are browser previews. The bot workflow reads sessions and environment policy, not localStorage.
                </span>
              </div>
            </Panel>
          </FadeIn>

          <FadeIn delay={0.2}>
            <Panel className="p-4">
              <SectionHeading label="Payout destinations" title="Where rewards land" hint="Official rails only" />
              <div className="mt-3 space-y-2">
                {[
                  { icon: Wallet, label: 'PayPal', value: 'j•••@proton.me', tone: '#5dffb2' },
                  { icon: Landmark, label: 'Bank', value: 'Chase ·•• 4421', tone: '#3db7ff' },
                  { icon: Gift, label: 'Gift cards', value: 'Amazon · default', tone: '#a06bff' },
                ].map((row) => (
                  <div key={row.label} className="flex items-center gap-2.5 rounded-lg border border-white/6 bg-white/[0.018] px-2.5 py-2">
                    <span
                      className="grid h-7 w-7 place-items-center rounded-lg border"
                      style={{ color: row.tone, borderColor: `${row.tone}30`, background: `${row.tone}0d` }}
                    >
                      <row.icon size={12} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-[0.7rem] font-semibold text-[#cfe0f6]">{row.label}</div>
                      <div className="font-mono text-[0.64rem] text-[#7e93b5]">{row.value}</div>
                    </div>
                    <StatusDot tone="mint" />
                  </div>
                ))}
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-white/5 pt-2.5 text-[0.64rem]">
                <span className="text-[#7e93b5]">Withdrawals</span>
                <span className="text-[#8ea3c2]">opened by you on the provider rail</span>
              </div>
            </Panel>
          </FadeIn>
        </div>
      </div>

      <FadeIn delay={0.24}>
        <Panel className="p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <SectionHeading
              label="Open-text bank"
              title="Answers that sound like a person"
              hint={`${profile.openTextBank} vetted response templates · tone-matched to the profile`}
            />
            <Badge tone="electric">human cadence</Badge>
          </div>
          <div className="mt-3 grid grid-cols-1 gap-2 lg:grid-cols-3">
            {openTextSamples.map((sample) => (
              <div key={sample.question} className="rounded-xl border border-white/6 bg-white/[0.018] p-3">
                <div className="hud-label">{sample.question}</div>
                <p className="mt-1.5 text-[0.64rem] leading-relaxed text-[#9db0cc]">{sample.answer}</p>
              </div>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/5 pt-2.5">
            <span className="text-[0.66rem] text-[#7e93b5]">
              Answers are selected by question intent, then varied for cadence — never copy-pasted.
            </span>
            <span className="num text-[0.66rem] text-mint">consistency mesh · armed</span>
          </div>
        </Panel>
      </FadeIn>
    </div>
  )
}
