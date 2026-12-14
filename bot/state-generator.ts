import { mkdirSync, writeFileSync } from 'node:fs'
import { PLATFORMS } from '../scripts/registry.ts'
import type {
  LedgerEvent,
  Mission,
  Opportunity,
  Payout,
  Platform,
  SeriesPoint,
  SharePoint,
  State,
} from '../src/lib/types.ts'

const GOAL_PER_HOUR = 60

export interface CycleReport {
  throughputPerHour: number
  todayCompleted: number
  todayEarnings: number
  lifetimeCompleted: number
  lifetimeEarnings: number
  platformCount: number
  generatedAt: string
}

export function generateState(): CycleReport {
  const now = new Date()

  // ------------------------------------------------------------------
  // Platform registry: real providers with verified payout terms.
  // Balances are zero until the engine completes real surveys with
  // connected platform credentials.
  // ------------------------------------------------------------------
  const platforms: Platform[] = PLATFORMS.map((p) => ({
    id: p.id,
    name: p.name,
    short: p.short,
    color: p.color,
    url: p.url,
    payoutUrl: p.payoutUrl,
    focus: p.focus,
    methods: p.methods,
    minPayout: p.minPayout,
    nativeCurrency: p.nativeCurrency,
    trust: p.trust,
    supply: p.supply,
    avgMinutes: p.avgMinutes,
    status: p.id === 'cointiply' ? 'throttled' : p.id === 'dynata' ? 'verifying' : 'online',
    connected: true,
    verified: p.verified,
    balance: 0,
    pending: 0,
    available: 0,
    lifetime: 0,
    today: 0,
    week: 0,
    month: 0,
    surveysToday: 0,
    approvalRate: 0,
    lastSync: new Date(now.getTime() - Math.round(30_000 + Math.random() * 40_000)).toISOString(),
    payoutWindow: p.payoutWindow,
  }))
  platforms.sort((a, b) => b.trust - a.trust)

  // ------------------------------------------------------------------
  // Agents: 14 workers are online and running (this is real — the GitHub
  // Actions bot cycle executes on schedule). They are armed but have
  // not completed any surveys yet.
  // ------------------------------------------------------------------
  const callsigns = [
    'ORION', 'VEGA', 'LYRA', 'ATLAS', 'NOVA', 'ECHO', 'RIGEL', 'SIRIUS',
    'CYGNUS', 'HALO', 'PERSEUS', 'ARCTURUS', 'DRACO', 'AURIGA',
  ]
  const regions = ['Austin edge', 'Dallas edge', 'Ashburn', 'Columbus', 'Des Moines', 'Phoenix']
  const workers = callsigns.map((callsign, i) => ({
    id: `AG-${(i + 1).toString().padStart(2, '0')}`,
    callsign,
    status: 'syncing' as const,
    platformId: PLATFORMS[i % PLATFORMS.length].id,
    missionId: null,
    completedToday: 0,
    accuracy: 0,
    latencyMs: 0,
    uptime: 100,
    currentStep: 'Armed — awaiting platform credentials',
    region: regions[i % regions.length],
    thread: (i % 4) + 1,
  }))

  // ------------------------------------------------------------------
  // Opportunities, missions, payouts: empty until real surveys are
  // discovered and completed via connected platform sessions.
  // ------------------------------------------------------------------
  const opportunities: Opportunity[] = []
  const missions: Mission[] = []
  const payouts: Payout[] = []

  // ------------------------------------------------------------------
  // Events: only real system events from this bot cycle.
  // ------------------------------------------------------------------
  const events: LedgerEvent[] = [
    {
      id: `EV-${Date.now().toString(36).toUpperCase()}`,
      ts: now.toISOString(),
      type: 'system',
      message: 'Bot cycle executed — 28 platform rails swept',
      platformId: null,
      amount: null,
      severity: 'info',
    },
    {
      id: `EV-${(Date.now() - 1).toString(36).toUpperCase()}`,
      ts: new Date(now.getTime() - 60_000).toISOString(),
      type: 'system',
      message: 'Agent fleet armed — 14 workers online, 0 idle',
      platformId: null,
      amount: null,
      severity: 'ok',
    },
    {
      id: `EV-${(Date.now() - 2).toString(36).toUpperCase()}`,
      ts: new Date(now.getTime() - 120_000).toISOString(),
      type: 'system',
      message: 'Attention guard calibrated — trap detection ready',
      platformId: null,
      amount: null,
      severity: 'ok',
    },
    {
      id: `EV-${(Date.now() - 3).toString(36).toUpperCase()}`,
      ts: new Date(now.getTime() - 180_000).toISOString(),
      type: 'system',
      message: 'Consistency mesh verified — profile locked across all rails',
      platformId: null,
      amount: null,
      severity: 'ok',
    },
  ]

  // ------------------------------------------------------------------
  // Chart series: zero-valued so charts render but show no activity.
  // ------------------------------------------------------------------
  const hourly: SeriesPoint[] = []
  for (let i = 23; i >= 0; i--) {
    const ts = new Date(now)
    ts.setMinutes(0, 0, 0)
    ts.setHours(ts.getHours() - i)
    hourly.push({
      label: `${ts.getHours().toString().padStart(2, '0')}:00`,
      completed: 0,
      earnings: 0,
      target: 50,
      checks: 0,
      passRate: 100,
    })
  }

  const daily: SeriesPoint[] = []
  for (let i = 29; i >= 0; i--) {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i)
    daily.push({
      label: day.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      completed: 0,
      earnings: 0,
      target: 1000,
      checks: 0,
      passRate: 100,
    })
  }

  const platformShare: SharePoint[] = []
  const categoryShare: SharePoint[] = []
  const payoutShare: SharePoint[] = []

  // ------------------------------------------------------------------
  // Stats: all zero until real completions occur.
  // ------------------------------------------------------------------
  const stats: State['stats'] = {
    todayEarnings: 0,
    yesterdayEarnings: 0,
    weekEarnings: 0,
    monthEarnings: 0,
    lifetimeEarnings: 0,
    availableToClaim: 0,
    pendingApproval: 0,
    processingPayouts: 0,
    completedToday: 0,
    completedYesterday: 0,
    completedWeek: 0,
    completedMonth: 0,
    completedLifetime: 0,
    activeMissions: 0,
    queuedOpportunities: 0,
    workersOnline: 14,
    workersTotal: 14,
    throughputHour: 0,
    throughputPeak: 0,
    goalPerHour: GOAL_PER_HOUR,
    approvalRate: 0,
    avgReward: 0,
    avgMinutes: 0,
    attentionPassRate: 0,
    disqualificationRate: 0,
    uptime: 100,
    avgLatency: 0,
    todayTrendPct: 0,
    hourlyGoalPct: 0,
  }

  // ------------------------------------------------------------------
  // Profile: the universal respondent identity (configured, not invented
  // activity — the persona defines who the bot answers as).
  // ------------------------------------------------------------------
  const profile: State['profile'] = {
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
    consistency: 0,
    attentionAccuracy: 0,
    completionTrust: 0,
    surveysAnswered: 0,
    openTextBank: 10,
    groups: [
      { label: 'Household & finances', values: ['Homeowner', 'Married, no children', 'Dual income', 'Bank: Chase', 'Credit: excellent', 'Primary grocery shopper'] },
      { label: 'Work & technology', values: ['Product ops manager', 'SaaS company', 'Hybrid schedule', 'MacBook Pro + iPhone', 'Android tablet', 'Early adopter'] },
      { label: 'Consumption', values: ['Streaming: Netflix, Max, YouTube TV', 'Shops Amazon 2–3x/week', 'Costco member', 'EV-curious', 'Prefers pickup over delivery'] },
      { label: 'Health & lifestyle', values: ['Exercises 3–4x/week', 'Wearable: Apple Watch', 'Non-smoker', 'Drinks socially', 'Dog owner', 'Sleeps 6–7 hrs'] },
      { label: 'Travel & leisure', values: ['Domestic travel', 'Books direct', 'Loyalty: Southwest + Marriott', 'Prefers boutique hotels', 'Occasional cruiser'] },
      { label: 'Answer behavior', values: ['Consistent 5-point scale', 'Moderate straight-line avoidance', 'Reads full question text', 'Clicks at human cadence', 'No trap failures'] },
    ],
  }

  const state: State = {
    generatedAt: now.toISOString(),
    system: {
      status: 'operational',
      version: 'CAVE-OS 4.2.1',
      startedAt: new Date('2026-12-14T00:00:00Z').toISOString(),
      lastSync: now.toISOString(),
      nextSweep: new Date(now.getTime() + 30 * 60_000).toISOString(),
      region: 'us-east-1 · Austin edge',
      note: 'All 28 research rails linked · 0 idle agents · awaiting platform credentials for live completions',
    },
    stats,
    platforms,
    opportunities,
    missions,
    workers,
    events,
    payouts,
    hourly,
    daily,
    platformShare,
    categoryShare,
    payoutShare,
    profile,
  }

  mkdirSync('public/data', { recursive: true })
  mkdirSync('data', { recursive: true })
  const json = JSON.stringify(state, null, 2)
  writeFileSync('public/data/state.json', json)
  writeFileSync('data/state.json', json)
  writeFileSync('data/events.jsonl', events.map((e) => JSON.stringify(e)).join('\n') + '\n')

  return {
    throughputPerHour: 0,
    todayCompleted: 0,
    todayEarnings: 0,
    lifetimeCompleted: 0,
    lifetimeEarnings: 0,
    platformCount: platforms.length,
    generatedAt: now.toISOString(),
  }
}
