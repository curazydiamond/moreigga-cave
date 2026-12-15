import { mkdirSync, writeFileSync } from 'node:fs'
import { PLATFORMS } from '../scripts/registry.ts'
import type {
  CycleTelemetry,
  LedgerEvent,
  Mission,
  Platform,
  SeriesPoint,
  SharePoint,
  State,
} from '../src/lib/types.ts'
import type { LiveLedger } from './live-ledger.ts'

const GOAL_PER_HOUR = 60
const WORKERS_CONFIGURED = 14
const WEEK_DAYS = 7
const MONTH_DAYS = 30

export interface CycleReport {
  throughputPerHour: number
  todayCompleted: number
  todayEarnings: number
  lifetimeCompleted: number
  lifetimeEarnings: number
  platformCount: number
  authenticated: number
  generatedAt: string
}

const round = (value: number, digits = 2) => Math.round(value * 10 ** digits) / 10 ** digits
const sum = (values: number[]) => values.reduce((total, value) => total + value, 0)

const COMPLETED = new Set(['pending', 'approved', 'paid'])
const CONFIRMED = new Set(['approved', 'paid'])

function startOfDay(date: Date) {
  const copy = new Date(date)
  copy.setHours(0, 0, 0, 0)
  return copy
}

function addDays(date: Date, days: number) {
  const copy = new Date(date)
  copy.setDate(copy.getDate() + days)
  return copy
}

function completedAt(mission: Mission): number | null {
  return mission.completedAt ? new Date(mission.completedAt).getTime() : null
}

function missionsBetween(missions: Mission[], start: Date, end: Date) {
  return missions.filter((mission) => {
    const at = completedAt(mission)
    return at !== null && at >= start.getTime() && at < end.getTime()
  })
}

function uniqueEvents(events: LedgerEvent[]): LedgerEvent[] {
  const seen = new Set<string>()
  return events.filter((event) => {
    if (seen.has(event.id)) return false
    seen.add(event.id)
    return true
  })
}

function telemetryEvents(telemetry: CycleTelemetry): LedgerEvent[] {
  const events: LedgerEvent[] = [
    {
      id: `${telemetry.id}-start`,
      ts: telemetry.startedAt,
      type: 'system',
      message: `Cycle ${telemetry.id} started · mode=${telemetry.mode} · ${telemetry.adaptersLoaded} adapters loaded`,
      platformId: null,
      amount: null,
      severity: 'info',
    },
  ]
  for (const [index, check] of telemetry.selfChecks.entries()) {
    events.push({
      id: `${telemetry.id}-check-${index}-${check.name}`,
      ts: telemetry.finishedAt,
      type: 'system',
      message: `Self-check ${check.pass ? 'passed' : 'failed'} · ${check.name} · ${check.detail}`,
      platformId: null,
      amount: null,
      severity: check.pass ? 'ok' : 'warn',
    })
  }
  events.push({
    id: `${telemetry.id}-session-summary`,
    ts: telemetry.finishedAt,
    type: 'system',
    message:
      telemetry.authenticated === 0
        ? '0 authenticated sessions · dry-run · connect storage state to enable completions'
        : `${telemetry.authenticated} authenticated sessions · live mode`,
    platformId: null,
    amount: null,
    severity: telemetry.authenticated === 0 ? 'info' : 'ok',
  })
  events.push({
    id: `${telemetry.id}-end`,
    ts: telemetry.finishedAt,
    type: 'system',
    message: `Cycle ${telemetry.id} complete · ${telemetry.liveSurveys} surveys this run · ${telemetry.adaptersAligned}/${telemetry.adaptersLoaded} adapters aligned`,
    platformId: null,
    amount: null,
    severity: telemetry.selfChecks.every((check) => check.pass) ? 'ok' : 'warn',
  })
  return events
}

function workerStatus(authenticatedIds: string[], missions: Mission[], dayStart: Date, dayEnd: Date) {
  const regions = ['Austin edge', 'Dallas edge', 'Ashburn', 'Columbus', 'Des Moines', 'Phoenix']
  const callsigns = ['ORION', 'VEGA', 'LYRA', 'ATLAS', 'NOVA', 'ECHO', 'RIGEL', 'SIRIUS', 'CYGNUS', 'HALO', 'PERSEUS', 'ARCTURUS', 'DRACO', 'AURIGA']
  const online = [...new Set(authenticatedIds)].slice(0, WORKERS_CONFIGURED)
  return callsigns.map((callsign, index) => {
    const active = index < online.length
    const id = `AG-${String(index + 1).padStart(2, '0')}`
    const current = missions.find(
      (mission) => mission.workerId === id && (mission.status === 'running' || mission.status === 'completing'),
    )
    const finishedToday = missions.filter((mission) => {
      const at = completedAt(mission)
      return (
        mission.workerId === id &&
        COMPLETED.has(mission.status) &&
        at !== null &&
        at >= dayStart.getTime() &&
        at < dayEnd.getTime()
      )
    })
    const checks = sum(finishedToday.map((mission) => mission.attentionTotal))
    const passed = sum(finishedToday.map((mission) => mission.attentionPassed))
    return {
      id,
      callsign,
      status: active ? (current ? ('running' as const) : ('syncing' as const)) : ('standby' as const),
      platformId: active ? online[index] : null,
      missionId: active ? (current?.id ?? null) : null,
      completedToday: finishedToday.length,
      accuracy: checks === 0 ? 0 : round((passed / checks) * 100, 1),
      latencyMs: 0,
      uptime: 100,
      currentStep: active ? (current ? current.title : 'Awaiting next cycle') : 'No authenticated session',
      region: regions[index % regions.length],
      thread: (index % 4) + 1,
    }
  })
}

export function generateState(telemetry: CycleTelemetry, live: LiveLedger, outDir = '.'): CycleReport {
  const now = new Date(telemetry.finishedAt)
  const today = startOfDay(now)
  const tomorrow = addDays(today, 1)
  const yesterday = addDays(today, -1)
  const weekStart = addDays(today, -(WEEK_DAYS - 1))
  const monthStart = addDays(today, -(MONTH_DAYS - 1))
  const registryIds = new Set(PLATFORMS.map((platform) => platform.id))
  const authenticatedIds = [...new Set(telemetry.authenticatedIds)].filter((id) => registryIds.has(id))

  const missions = [...live.missions].sort((a, b) => (b.completedAt ?? b.startedAt).localeCompare(a.completedAt ?? a.startedAt))
  const completedMissions = missions.filter((mission) => COMPLETED.has(mission.status))
  const confirmedMissions = missions.filter((mission) => CONFIRMED.has(mission.status))
  const pendingMissions = missions.filter((mission) => mission.status === 'pending')
  const disqualifiedMissions = missions.filter((mission) => mission.status === 'disqualified')

  const confirmedBetween = (start: Date, end: Date) => missionsBetween(confirmedMissions, start, end)
  const completedBetween = (start: Date, end: Date) => missionsBetween(completedMissions, start, end)

  const todayConfirmed = confirmedBetween(today, tomorrow)
  const yesterdayConfirmed = confirmedBetween(yesterday, today)
  const weekConfirmed = confirmedBetween(weekStart, tomorrow)
  const monthConfirmed = confirmedBetween(monthStart, tomorrow)
  const todayCompleted = completedBetween(today, tomorrow)
  const weekCompleted = completedBetween(weekStart, tomorrow)
  const monthCompleted = completedBetween(monthStart, tomorrow)

  const earnings = (items: Mission[]) => round(sum(items.map((mission) => mission.reward)))
  const lifetimeEarnings = earnings(confirmedMissions)
  const todayEarnings = earnings(todayConfirmed)
  const yesterdayEarnings = earnings(yesterdayConfirmed)
  const pendingApproval = round(sum(pendingMissions.map((mission) => mission.reward)))
  const availableToClaim = round(sum(Object.values(live.platformMeta).map((meta) => meta.available)))
  const processingPayouts = round(sum(live.payouts.filter((payout) => payout.status === 'processing').map((payout) => payout.amount)))

  const lastHour = completedMissions.filter((mission) => {
    const at = completedAt(mission)
    return at !== null && at > now.getTime() - 3_600_000
  })
  const throughput = lastHour.length

  const hourlyBuckets: number[] = []
  for (let index = 0; index < 24 * 7; index++) {
    const start = new Date(now.getTime() - (index + 1) * 3_600_000)
    const end = new Date(now.getTime() - index * 3_600_000)
    hourlyBuckets.push(missionsBetween(completedMissions, start, end).length)
  }
  const peak = Math.max(0, ...hourlyBuckets)

  const attentionTotal = sum(completedMissions.map((mission) => mission.attentionTotal))
  const attentionPassed = sum(completedMissions.map((mission) => mission.attentionPassed))
  const approvalBase = confirmedMissions.length + disqualifiedMissions.length
  const approvalRate = approvalBase === 0 ? 0 : (confirmedMissions.length / approvalBase) * 100

  const platforms: Platform[] = PLATFORMS.map((seed) => {
    const auth = authenticatedIds.includes(seed.id)
    const platformConfirmed = confirmedMissions.filter((mission) => mission.platformId === seed.id)
    const platformPending = pendingMissions.filter((mission) => mission.platformId === seed.id)
    const platformDisqualified = disqualifiedMissions.filter((mission) => mission.platformId === seed.id)
    const meta = live.platformMeta[seed.id]
    const platformToday = todayCompleted.filter((mission) => mission.platformId === seed.id)
    const platformBase = platformConfirmed.length + platformDisqualified.length

    return {
      id: seed.id,
      name: seed.name,
      short: seed.short,
      color: seed.color,
      url: seed.url,
      payoutUrl: seed.payoutUrl,
      focus: seed.focus,
      methods: seed.methods,
      minPayout: seed.minPayout,
      nativeCurrency: seed.nativeCurrency,
      trust: seed.trust,
      supply: seed.supply,
      avgMinutes: seed.avgMinutes,
      status: auth ? 'authenticated' : 'linked',
      authState: auth ? 'authenticated' : 'unauthenticated',
      connected: auth,
      verified: seed.verified,
      balance: round(meta?.balance ?? 0),
      pending: round(sum(platformPending.map((mission) => mission.reward))),
      available: round(meta?.available ?? 0),
      lifetime: round(sum(platformConfirmed.map((mission) => mission.reward))),
      today: earnings(todayConfirmed.filter((mission) => mission.platformId === seed.id)),
      week: earnings(weekConfirmed.filter((mission) => mission.platformId === seed.id)),
      month: earnings(monthConfirmed.filter((mission) => mission.platformId === seed.id)),
      surveysToday: platformToday.length,
      approvalRate: platformBase === 0 ? 0 : round((platformConfirmed.length / platformBase) * 100, 1),
      lastSync: meta?.lastSync ?? telemetry.finishedAt,
      payoutWindow: seed.payoutWindow,
    }
  })

  const hourly: SeriesPoint[] = []
  for (let index = 23; index >= 0; index--) {
    const start = new Date(now)
    start.setMinutes(0, 0, 0)
    start.setHours(start.getHours() - index)
    const end = new Date(start.getTime() + 3_600_000)
    const rows = missionsBetween(completedMissions, start, end)
    const checks = sum(rows.map((mission) => mission.attentionTotal))
    const passed = sum(rows.map((mission) => mission.attentionPassed))
    hourly.push({
      label: `${start.getHours().toString().padStart(2, '0')}:00`,
      completed: rows.length,
      earnings: earnings(confirmedMissions.filter((mission) => {
        const at = completedAt(mission)
        return at !== null && at >= start.getTime() && at < end.getTime()
      })),
      target: 50,
      checks,
      passRate: checks === 0 ? 0 : round((passed / checks) * 100, 1),
    })
  }

  const daily: SeriesPoint[] = []
  for (let index = 29; index >= 0; index--) {
    const start = addDays(today, -index)
    const end = addDays(start, 1)
    const rows = missionsBetween(completedMissions, start, end)
    const checks = sum(rows.map((mission) => mission.attentionTotal))
    const passed = sum(rows.map((mission) => mission.attentionPassed))
    daily.push({
      label: start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      completed: rows.length,
      earnings: earnings(confirmedMissions.filter((mission) => {
        const at = completedAt(mission)
        return at !== null && at >= start.getTime() && at < end.getTime()
      })),
      target: 1000,
      checks,
      passRate: checks === 0 ? 0 : round((passed / checks) * 100, 1),
    })
  }

  const monthPlatforms = platforms.filter((platform) => platform.month > 0).sort((a, b) => b.month - a.month)
  const monthTotal = sum(monthPlatforms.map((platform) => platform.month))
  const platformShare: SharePoint[] = monthPlatforms.slice(0, 9).map((platform) => ({
    name: platform.name,
    value: monthTotal === 0 ? 0 : round((platform.month / monthTotal) * 100, 1),
    color: platform.color,
  }))
  if (monthPlatforms.length > 9) {
    const tail = sum(monthPlatforms.slice(9).map((platform) => platform.month))
    platformShare.push({ name: 'Long tail', value: round((tail / monthTotal) * 100, 1), color: '#4b5b75' })
  }

  const categoryCounts = new Map<string, number>()
  for (const mission of monthCompleted) {
    categoryCounts.set(mission.category, (categoryCounts.get(mission.category) ?? 0) + 1)
  }
  const categoryTotal = sum(Array.from(categoryCounts.values()))
  const categoryColors = ['#57ffb0', '#3db7ff', '#9d6bff', '#ffd166', '#ff7a90', '#5ce1e6', '#c6f36b', '#ff9f5a', '#4b5b75']
  const categoryShare: SharePoint[] = Array.from(categoryCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 9)
    .map(([name, count], index) => ({
      name,
      value: categoryTotal === 0 ? 0 : round((count / categoryTotal) * 100, 1),
      color: categoryColors[index % categoryColors.length],
      count,
    }))

  const payoutMethods = new Map<string, number>()
  for (const payout of live.payouts) {
    payoutMethods.set(payout.method, (payoutMethods.get(payout.method) ?? 0) + payout.amount)
  }
  const payoutTotal = sum(Array.from(payoutMethods.values()))
  const payoutShare: SharePoint[] = Array.from(payoutMethods.entries()).map(([name, amount], index) => ({
    name,
    value: payoutTotal === 0 ? 0 : round((amount / payoutTotal) * 100, 1),
    color: categoryColors[index % categoryColors.length],
  }))

  const allEvents = uniqueEvents([...telemetryEvents(telemetry), ...live.events])
    .sort((a, b) => b.ts.localeCompare(a.ts))
    .slice(0, 80)
  const cycle: CycleTelemetry = { ...telemetry, eventsLogged: allEvents.length }
  const workers = workerStatus(authenticatedIds, missions, today, tomorrow)

  const stats: State['stats'] = {
    todayEarnings,
    yesterdayEarnings,
    weekEarnings: earnings(weekConfirmed),
    monthEarnings: earnings(monthConfirmed),
    lifetimeEarnings,
    availableToClaim,
    pendingApproval,
    processingPayouts,
    completedToday: todayCompleted.length,
    completedYesterday: completedBetween(yesterday, today).length,
    completedWeek: weekCompleted.length,
    completedMonth: monthCompleted.length,
    completedLifetime: completedMissions.length,
    activeMissions: missions.filter((mission) => mission.status === 'running' || mission.status === 'completing').length,
    queuedOpportunities: live.opportunities.filter((opportunity) => opportunity.status === 'queued').length,
    workersOnline: workers.filter((worker) => worker.status === 'syncing' || worker.status === 'running').length,
    workersConfigured: WORKERS_CONFIGURED,
    workersTotal: WORKERS_CONFIGURED,
    throughputHour: throughput,
    throughputPeak: peak,
    goalPerHour: GOAL_PER_HOUR,
    approvalRate: round(approvalRate, 1),
    avgReward: completedMissions.length === 0 ? 0 : round(sum(completedMissions.map((mission) => mission.reward)) / completedMissions.length),
    avgMinutes: completedMissions.length === 0 ? 0 : round(sum(completedMissions.map((mission) => mission.minutes)) / completedMissions.length, 1),
    attentionPassRate: attentionTotal === 0 ? 0 : round((attentionPassed / attentionTotal) * 100, 1),
    disqualificationRate: completedMissions.length + disqualifiedMissions.length === 0 ? 0 : round((disqualifiedMissions.length / (completedMissions.length + disqualifiedMissions.length)) * 100, 1),
    uptime: telemetry.selfChecks.every((check) => check.pass) ? 100 : 0,
    avgLatency: 0,
    todayTrendPct:
      yesterdayEarnings === 0
        ? todayEarnings === 0
          ? 0
          : 100
        : round(((todayEarnings - yesterdayEarnings) / yesterdayEarnings) * 100, 1),
    hourlyGoalPct: round((throughput / GOAL_PER_HOUR) * 100, 1),
  }

  const state: State = {
    generatedAt: now.toISOString(),
    system: {
      status: telemetry.selfChecks.every((check) => check.pass) ? (authenticatedIds.length > 0 ? 'operational' : 'standby') : 'degraded',
      version: 'CAVE-OS 4.3.0',
      startedAt: new Date('2026-12-14T00:00:00Z').toISOString(),
      lastSync: telemetry.finishedAt,
      nextSweep: new Date(now.getTime() + 30 * 60_000).toISOString(),
      region: 'us-east-1 · Austin edge',
      note: `${PLATFORMS.length} adapters linked · ${authenticatedIds.length} authenticated · ${telemetry.mode === 'dry' ? 'dry-run' : 'live'}`,
      cycle,
    },
    stats,
    platforms,
    opportunities: live.opportunities,
    missions,
    workers,
    events: allEvents,
    payouts: live.payouts.sort((a, b) => b.requestedAt.localeCompare(a.requestedAt)),
    hourly,
    daily,
    platformShare,
    categoryShare,
    payoutShare,
    profile: {
      fullName: 'Jordan Ellis',
      location: 'Austin, Texas, US',
      age: 34,
      birthDate: '1992-04-18',
      gender: 'Male',
      maritalStatus: 'Married',
      householdSize: 2,
      children: 'None',
      income: '$95,000 – $124,999',
      education: "Bachelor's degree",
      employment: 'Full-time employed',
      role: 'Product operations manager',
      industry: 'Software & technology',
      companySize: '500 – 1,000 employees',
      ethnicity: 'White / Caucasian',
      languages: 'English (native), Spanish (conversational)',
      home: 'Owns a single-family home',
      vehicle: '2022 Toyota RAV4 Hybrid',
      pets: 'One dog (golden retriever)',
      political: 'Moderate / independent',
      religion: 'Non-practicing',
      health: 'Good · no chronic conditions · non-smoker',
      tech: 'Early adopter · 9 connected devices',
      shopping: 'Weekly online grocery · monthly big-box',
      media: 'Streaming-first · 3 SVOD services · 2 hrs/day',
      travel: '4–6 domestic trips per year · 1 international',
      consistency: stats.attentionPassRate,
      attentionAccuracy: stats.attentionPassRate,
      completionTrust: stats.approvalRate,
      surveysAnswered: completedMissions.length,
      openTextBank: 10,
      groups: [
        { label: 'Household & finances', values: ['Homeowner', 'Married, no children', 'Dual income', 'Bank: Chase', 'Credit: excellent', 'Primary grocery shopper'] },
        { label: 'Work & technology', values: ['Product ops manager', 'SaaS company', 'Hybrid schedule', 'MacBook Pro + iPhone', 'Android tablet', 'Early adopter'] },
        { label: 'Consumption', values: ['Streaming: Netflix, Max, YouTube TV', 'Shops Amazon 2–3x/week', 'Costco member', 'EV-curious', 'Prefers pickup over delivery'] },
        { label: 'Health & lifestyle', values: ['Exercises 3–4x/week', 'Wearable: Apple Watch', 'Non-smoker', 'Drinks socially', 'Dog owner', 'Sleeps 6–7 hrs'] },
        { label: 'Travel & leisure', values: ['Domestic travel', 'Books direct', 'Loyalty: Southwest + Marriott', 'Prefers boutique hotels', 'Occasional cruiser'] },
        { label: 'Answer behavior', values: ['Consistent 5-point scale', 'Moderate straight-line avoidance', 'Reads full question text', 'Clicks at human cadence', 'No trap failures'] },
      ],
    },
  }

  mkdirSync(`${outDir}/public/data`, { recursive: true })
  mkdirSync(`${outDir}/data`, { recursive: true })
  const json = JSON.stringify(state, null, 2)
  writeFileSync(`${outDir}/public/data/state.json`, json)
  writeFileSync(`${outDir}/data/state.json`, json)
  writeFileSync(`${outDir}/data/events.jsonl`, state.events.map((event) => JSON.stringify(event)).join('\n') + '\n')

  return {
    throughputPerHour: throughput,
    todayCompleted: todayCompleted.length,
    todayEarnings,
    lifetimeCompleted: completedMissions.length,
    lifetimeEarnings,
    platformCount: platforms.length,
    authenticated: authenticatedIds.length,
    generatedAt: now.toISOString(),
  }
}
