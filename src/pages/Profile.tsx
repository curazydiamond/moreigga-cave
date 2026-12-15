import { CheckCircle2, MapPin, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { useToast } from '../components/Toast'
import {
  Badge,
  FadeIn,
  PageHeader,
  Panel,
  Progress,
  SectionHeading,
} from '../components/ui'
import { num, pct } from '../lib/format'
import { useData } from '../lib/store'

export function Profile() {
  const { state } = useData()
  const { push } = useToast()
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set())
  if (!state) return null

  const { profile } = state
  const demographics = [
    ['Age', String(profile.age)],
    ['Employment', profile.employment],
    ['Education', profile.education],
    ['Household income', profile.income],
    ['Home', profile.home],
    ['Vehicle', profile.vehicle],
    ['Pets', profile.pets],
    ['Travel', profile.travel],
    ['Tech', profile.tech],
    ['Media', profile.media],
  ]

  const verify = () => {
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
  }

  return (
    <div className="space-y-5">
      <FadeIn>
        <PageHeader
          eyebrow="Identity"
          title="Profile"
          description="One stable respondent identity used across every survey."
          actions={
            profile.surveysAnswered > 0 ? (
              <button type="button" className="button-ghost" onClick={verify}>
                <ShieldCheck size={13} /> Verify consistency
              </button>
            ) : undefined
          }
        />
      </FadeIn>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
        <FadeIn delay={0.04} className="lg:col-span-7">
          <Panel className="flex h-full flex-col p-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <div className="relative shrink-0">
                <div className="glass-avatar h-16 w-16 text-[1rem]">JE</div>
                <span className="absolute -bottom-0.5 -right-0.5 grid h-5 w-5 place-items-center rounded-full border border-[#070b13] bg-mint text-[#06231a]">
                  <CheckCircle2 size={11} />
                </span>
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="display text-[1.25rem] font-semibold text-[#f0f7ff]">{profile.fullName}</h2>
                  <Badge tone="steel">stable identity</Badge>
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.68rem] text-[#7e93b5]">
                  <span className="flex items-center gap-1"><MapPin size={10} /> {profile.location}</span>
                  <span>{profile.gender}</span>
                  <span>{profile.maritalStatus}</span>
                </div>
                <p className="mt-1.5 text-[0.7rem] text-[#7e93b5]">
                  {profile.role} · {profile.industry}
                </p>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {[
                  ['Surveys', num(profile.surveysAnswered)],
                  ['Templates', num(profile.openTextBank)],
                  ['Trust', profile.completionTrust > 0 ? pct(profile.completionTrust) : '—'],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-lg border border-white/[0.07] bg-white/[0.02] px-2.5 py-1.5 text-center">
                    <div className="num text-[0.68rem] font-semibold text-[#d8e7fb]">{value}</div>
                    <div className="text-[0.56rem] text-[#7e93b5]">{label}</div>
                  </div>
                ))}
              </div>
            </div>
          </Panel>
        </FadeIn>

        <FadeIn delay={0.07} className="lg:col-span-5">
          <Panel className="flex h-full flex-col p-4">
            <SectionHeading label="Quality" title="Review posture" hint="Session-level integrity" />
            <div className="mt-4 flex-1 space-y-4">
              {[
                { label: 'Answer consistency', value: profile.consistency },
                { label: 'Attention accuracy', value: profile.attentionAccuracy },
                { label: 'Completion trust', value: profile.completionTrust },
              ].map((item) => (
                <div key={item.label}>
                  <div className="flex items-center justify-between text-[0.7rem]">
                    <span className="text-[#a9bdd8]">{item.label}</span>
                    <span className="num text-[0.68rem] text-[#e6f1ff]">{item.value > 0 ? pct(item.value) : '—'}</span>
                  </div>
                  <Progress value={item.value} className="mt-1.5" height={4} />
                </div>
              ))}
            </div>
            {profile.surveysAnswered === 0 && (
              <div className="mt-4 border-t border-white/[0.06] pt-3 text-[0.66rem] text-[#7e93b5]">
                No sessions yet. Quality values populate after the first live completion.
              </div>
            )}
          </Panel>
        </FadeIn>
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
        <FadeIn delay={0.1} className="lg:col-span-7">
          <Panel className="h-full p-4">
            <SectionHeading label="Demographics" title="Stable answers" hint="Locked across providers" />
            <div className="mt-3 grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
              {demographics.map(([label, value]) => (
                <div key={label} className="border-b border-white/[0.05] pb-2">
                  <div className="text-[0.62rem] text-[#7e93b5]">{label}</div>
                  <div className="mt-0.5 text-[0.72rem] leading-snug text-[#d8e7fb]">{value}</div>
                </div>
              ))}
            </div>
          </Panel>
        </FadeIn>

        <FadeIn delay={0.13} className="lg:col-span-5">
          <Panel className="h-full p-4">
            <SectionHeading label="Behavior" title="Personality & habits" hint="Consistent answer profile" />
            <div className="mt-3 space-y-3">
              {profile.groups.map((group) => {
                const expanded = expandedGroups.has(group.label)
                const visible = expanded ? group.values : group.values.slice(0, 4)
                const hidden = group.values.length - visible.length
                return (
                  <div key={group.label}>
                    <div className="mb-1.5 text-[0.62rem] font-semibold uppercase tracking-[0.1em] text-[#7e93b5]">{group.label}</div>
                    <div className="flex flex-wrap gap-1.5">
                      {visible.map((value) => (
                        <span key={value} className="chip">{value}</span>
                      ))}
                      {group.values.length > 4 && (
                        <button
                          type="button"
                          className="text-[0.62rem] font-medium text-mint hover:text-[#c9ffe4]"
                          onClick={() =>
                            setExpandedGroups((current) => {
                              const next = new Set(current)
                              if (next.has(group.label)) next.delete(group.label)
                              else next.add(group.label)
                              return next
                            })
                          }
                        >
                          {expanded ? 'Show less' : `Show ${hidden} more`}
                        </button>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </Panel>
        </FadeIn>
      </div>
    </div>
  )
}
