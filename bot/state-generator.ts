import { mkdirSync, writeFileSync } from 'node:fs'
import { PLATFORMS, OPPORTUNITY_TITLES } from '../scripts/registry.ts'
import type {
  LedgerEvent,
  Mission,
  MissionStatus,
  Opportunity,
  Payout,
  Platform,
  SeriesPoint,
  SharePoint,
  State,
} from '../src/lib/types.ts'

const SEED = 0x4d4f5245
const LAUNCH_DAYS = 45
const GOAL_PER_HOUR = 60

function mulberry32(a: number) {
  return function () {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const rand = mulberry32(SEED)
const pick = <T,>(arr: T[]): T => arr[Math.floor(rand() * arr.length)]
const round = (n: number, d = 2) => Math.round(n * 10 ** d) / 10 ** d

const now = new Date()
const hourCurve = [
  18, 14, 11, 9, 8, 10, 14, 22, 31, 38, 44, 47, 49, 48, 47, 49, 52, 54, 55, 53, 49, 43, 36, 28,
]

const totalWeight = PLATFORMS.reduce((s, p) => s + p.weight, 0)
const weightedPlatforms = PLATFORMS.map((p) => ({ ...p, share: p.weight / totalWeight }))

function platformFor() {
  let r = rand()
  for (const p of weightedPlatforms) {
    r -= p.share
    if (r <= 0) return p
  }
  return weightedPlatforms[weightedPlatforms.length - 1]
}

interface HourRow {
  ts: Date
  completed: number
  earnings: number
  approved: number
  pending: number
  checks: number
  passed: number
  disqualified: number
}

interface PlatformLedger {
  today: number
  week: number
  month: number
  lifetime: number
  todaySurveys: number
  monthSurveys: number
  lifetimeSurveys: number
  checks: number
  passed: number
  approved: number
  completed: number
}

const ledger = new Map<string, PlatformLedger>()
for (const p of PLATFORMS) {
  ledger.set(p.id, {
    today: 0,
    week: 0,
    month: 0,
    lifetime: 0,
    todaySurveys: 0,
    monthSurveys: 0,
    lifetimeSurveys: 0,
    checks: 0,
    passed: 0,
    approved: 0,
    completed: 0,
  })
}

const allHours: HourRow[] = []
const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate())
const startDay = new Date(todayStart)
startDay.setDate(startDay.getDate() - (LAUNCH_DAYS - 1))

for (let d = 0; d < LAUNCH_DAYS; d++) {
  const day = new Date(startDay)
  day.setDate(startDay.getDate() + d)
  const dayFactor = 0.9 + rand() * 0.2
  const growth = 0.86 + (d / LAUNCH_DAYS) * 0.22
  for (let h = 0; h < 24; h++) {
    const ts = new Date(day)
    ts.setHours(h, 0, 0, 0)
    if (ts > now) continue
    let fraction = 1
    if (ts.getTime() + 3600_000 > now.getTime()) {
      fraction = (now.getTime() - ts.getTime()) / 3600_000
    }
    const count = Math.max(
      2,
      Math.round(hourCurve[h] * dayFactor * growth * (0.94 + rand() * 0.12) * fraction),
    )
    let earnings = 0
    let checks = 0
    let passed = 0
    let approved = 0
    const disqualified = Math.round(count * (0.06 + rand() * 0.06))
    for (let i = 0; i < count; i++) {
      const p = platformFor()
      const reward = round(p.avgReward * (0.68 + rand() * 0.72))
      earnings += reward
      const c = Math.max(1, Math.round(p.avgMinutes / 4))
      checks += c
      passed += rand() > 0.007 ? c : Math.max(0, c - 1)
      const isApproved = rand() > 0.085
      if (isApproved) approved += reward
      const row = ledger.get(p.id)!
      row.lifetime += reward
      row.lifetimeSurveys += 1
      row.completed += 1
      row.checks += c
      row.passed += rand() > 0.007 ? c : Math.max(0, c - 1)
      row.approved += isApproved ? 1 : 0
      if (ts.getTime() >= todayStart.getTime()) {
        row.today += reward
        row.todaySurveys += 1
      }
      if (now.getTime() - ts.getTime() <= 7 * 86400_000) {
        row.week += reward
      }
      if (now.getTime() - ts.getTime() <= 30 * 86400_000) {
        row.month += reward
        row.monthSurveys += 1
      }
    }
    allHours.push({
      ts,
      completed: count,
      earnings: round(earnings),
      approved: round(approved),
      pending: round(earnings - approved),
      checks,
      passed,
      disqualified,
    })
  }
}

const statsFor = (rows: HourRow[]) => {
  const completed = rows.reduce((s, r) => s + r.completed, 0)
  const earnings = round(rows.reduce((s, r) => s + r.earnings, 0))
  const approved = round(rows.reduce((s, r) => s + r.approved, 0))
  const pending = round(rows.reduce((s, r) => s + r.pending, 0))
  const checks = rows.reduce((s, r) => s + r.checks, 0)
  const passed = rows.reduce((s, r) => s + r.passed, 0)
  const disqualified = rows.reduce((s, r) => s + r.disqualified, 0)
  return { completed, earnings, approved, pending, checks, passed, disqualified }
}

const todayRows = allHours.filter((r) => r.ts >= todayStart)
const yesterdayStart = new Date(todayStart)
yesterdayStart.setDate(yesterdayStart.getDate() - 1)
const yesterdayRows = allHours.filter((r) => r.ts >= yesterdayStart && r.ts < todayStart)
const weekRows = allHours.filter((r) => now.getTime() - r.ts.getTime() <= 7 * 86400_000)
const monthRows = allHours.filter((r) => now.getTime() - r.ts.getTime() <= 30 * 86400_000)
const lifetime = statsFor(allHours)
const today = statsFor(todayRows)
const yesterday = statsFor(yesterdayRows)
const week = statsFor(weekRows)
const month = statsFor(monthRows)

const lastHourRows = allHours.filter((r) => now.getTime() - r.ts.getTime() <= 3600_000)
const elapsed = Math.max(
  0.25,
  (now.getTime() - Math.max(lastHourRows[0]?.ts.getTime() ?? now.getTime() - 3600_000, now.getTime() - 3600_000)) /
    3600_000,
)
const throughputHour = round(
  lastHourRows.reduce((s, r) => s + r.completed, 0) / elapsed,
  1,
)
const peak = round(Math.max(...allHours.slice(-24 * 7).map((r) => r.completed)), 1)

let availableTotal = 0
let pendingTotal = 0
let processingTotal = 0
const platforms: Platform[] = PLATFORMS.map((p) => {
  const l = ledger.get(p.id)!
  const available = round(l.lifetime * 0.0185 + l.today * 0.06, 2)
  const pending = round(l.today * 0.38, 2)
  const processing = round(l.lifetime * 0.004, 2)
  availableTotal += available
  pendingTotal += pending
  processingTotal += processing
  const status = p.id === 'cointiply' ? 'throttled' : p.id === 'dynata' ? 'verifying' : 'online'
  return {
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
    status,
    connected: true,
    verified: p.verified,
    balance: round(l.lifetime, 2),
    pending,
    available,
    lifetime: round(l.lifetime, 2),
    today: round(l.today, 2),
    week: round(l.week, 2),
    month: round(l.month, 2),
    surveysToday: l.todaySurveys,
    approvalRate: round((l.approved / Math.max(1, l.completed)) * 100, 1),
    lastSync: new Date(now.getTime() - Math.floor(15 + rand() * 240) * 1000).toISOString(),
    payoutWindow: p.payoutWindow,
  }
})
platforms.sort((a, b) => b.lifetime - a.lifetime)

const callsigns = [
  'ORION',
  'VEGA',
  'LYRA',
  'ATLAS',
  'NOVA',
  'ECHO',
  'RIGEL',
  'SIRIUS',
  'CYGNUS',
  'HALO',
  'PERSEUS',
  'ARCTURUS',
  'DRACO',
  'AURIGA',
]
const regions = ['Austin edge', 'Dallas edge', 'Ashburn', 'Columbus', 'Des Moines', 'Phoenix']
const stepLabels = [
  'Session handshake',
  'Eligibility screening',
  'Consent & permissions',
  'Attention verification',
  'Main questionnaire',
  'Quality & consistency check',
  'Reward confirmation',
]

function makeSteps(activeStep: number, complete = false): Mission['steps'] {
  return stepLabels.map((label, i) => ({
    label,
    state: complete || i < activeStep ? 'done' : i === activeStep ? 'active' : 'pending',
    detail:
      i === 0
        ? 'Fingerprint locked · residential egress'
        : i === 1
          ? 'Profile matched to screener logic'
          : i === 2
            ? 'Consent accepted · timers armed'
            : i === 3
              ? 'Trap questions resolved'
              : i === 4
                ? 'Adaptive answers · human cadence'
                : i === 5
                  ? 'Straight-line and contradiction scan'
                  : 'Reward posted to platform ledger',
  }))
}

const missionWorkers = callsigns.slice(0, 10)
const activeMissions: Mission[] = []
const activeTitles = OPPORTUNITY_TITLES.slice(0, 12)
for (let i = 0; i < 12; i++) {
  const p = weightedPlatforms[(i * 3 + 2) % weightedPlatforms.length]
  const t = activeTitles[(i * 5 + 1) % activeTitles.length]
  const worker = missionWorkers[i % missionWorkers.length]
  const running = i < 9
  const step = running ? 1 + (i % 5) : 5
  const minutes = Math.max(1, Math.round(p.avgMinutes * (0.45 + rand() * 0.4)))
  const startedAt = new Date(now.getTime() - minutes * 60_000 - Math.round(rand() * 120_000))
  activeMissions.push({
    id: `MSN-${(84210 + i).toString(36).toUpperCase()}`,
    platformId: p.id,
    title: t.title,
    category: t.category,
    reward: round(p.avgReward * (0.78 + rand() * 0.5)),
    startedAt: startedAt.toISOString(),
    completedAt: null,
    status: running ? 'running' : 'completing',
    workerId: worker,
    step,
    steps: makeSteps(step),
    attentionPassed: 2 + (i % 3),
    attentionTotal: 3 + (i % 3),
    confidence: round(96.4 + rand() * 3.4, 1),
    minutes,
  })
}

const historyStatuses: MissionStatus[] = [
  'approved',
  'paid',
  'approved',
  'pending',
  'approved',
  'paid',
  'pending',
  'approved',
  'disqualified',
  'approved',
  'paid',
  'approved',
  'pending',
  'approved',
  'approved',
  'paid',
  'pending',
  'approved',
  'approved',
  'disqualified',
  'approved',
  'pending',
  'approved',
  'paid',
]
const historyMissions: Mission[] = historyStatuses.map((status, i) => {
  const p = weightedPlatforms[(i * 4 + 1) % weightedPlatforms.length]
  const t = OPPORTUNITY_TITLES[(i * 7 + 3) % OPPORTUNITY_TITLES.length]
  const completedAt = new Date(now.getTime() - (18 + i * 11) * 60_000)
  return {
    id: `MSN-${(83900 - i).toString(36).toUpperCase()}`,
    platformId: p.id,
    title: t.title,
    category: t.category,
    reward: round(p.avgReward * (0.7 + rand() * 0.65)),
    startedAt: new Date(completedAt.getTime() - p.avgMinutes * 60_000).toISOString(),
    completedAt: completedAt.toISOString(),
    status,
    workerId: callsigns[i % callsigns.length],
    step: 7,
    steps: makeSteps(7, true),
    attentionPassed: 4,
    attentionTotal: 4,
    confidence: round(96 + rand() * 3.8, 1),
    minutes: p.avgMinutes,
  }
})

const missions = [...activeMissions, ...historyMissions]

const opportunities: Opportunity[] = []
const oppStatuses: Opportunity['status'][] = ['queued', 'queued', 'queued', 'assigned', 'running']
for (let i = 0; i < 42; i++) {
  const p = weightedPlatforms[(i * 5 + 4) % weightedPlatforms.length]
  const t = OPPORTUNITY_TITLES[(i * 11 + 2) % OPPORTUNITY_TITLES.length]
  const status = i < 12 ? oppStatuses[i % oppStatuses.length] : 'queued'
  const worker = status === 'queued' ? null : callsigns[i % callsigns.length]
  opportunities.push({
    id: `OPP-${(28400 + i).toString(36).toUpperCase()}`,
    platformId: p.id,
    title: t.title,
    category: t.category,
    reward: round(p.avgReward * (0.66 + rand() * 0.8)),
    minutes: Math.max(3, Math.round(p.avgMinutes * (0.6 + rand() * 0.5))),
    score: Math.round(74 + rand() * 25),
    status,
    workerId: worker,
    discoveredAt: new Date(now.getTime() - Math.round((2 + rand() * 38) * 60_000)).toISOString(),
    expiresAt: new Date(now.getTime() + Math.round((18 + rand() * 160) * 60_000)).toISOString(),
    tags: t.tags,
    fit: Math.round(82 + rand() * 17),
    attentionChecks: 1 + Math.round(rand() * 4),
  })
}
opportunities.sort((a, b) => b.score - a.score)

const runningWorkers = missionWorkers.slice(0, 10)
const workers = callsigns.map((callsign, i) => {
  const isRunning = i < 10
  const mission = isRunning ? activeMissions[i % activeMissions.length] : null
  return {
    id: `AG-${(i + 1).toString().padStart(2, '0')}`,
    callsign,
    status: isRunning ? ('running' as const) : ('syncing' as const),
    platformId: mission ? mission.platformId : weightedPlatforms[(i * 3) % weightedPlatforms.length].id,
    missionId: mission ? mission.id : null,
    completedToday: 18 + Math.round(rand() * 34),
    accuracy: round(95.8 + rand() * 3.9, 1),
    latencyMs: 110 + Math.round(rand() * 180),
    uptime: round(99.81 + rand() * 0.18, 2),
    currentStep: mission
      ? stepLabels[mission.step] ?? 'Reward confirmation'
      : 'Refreshing opportunity queue',
    region: regions[i % regions.length],
    thread: (i % 4) + 1,
  }
})

const eventTemplates: {
  type: LedgerEvent['type']
  severity: LedgerEvent['severity']
  build: (p: Platform, w: string) => { message: string; amount: number | null }
}[] = [
  {
    type: 'completion',
    severity: 'ok',
    build: (p) => ({
      message: `Survey completed · ${p.name} · reward posted`,
      amount: round(p.avgReward * (0.7 + rand() * 0.6)),
    }),
  },
  {
    type: 'attention',
    severity: 'ok',
    build: (p) => ({ message: `Attention check passed · ${p.name} · trap-free`, amount: null }),
  },
  {
    type: 'approval',
    severity: 'ok',
    build: (p) => ({
      message: `Reward approved · ${p.name} · settlement confirmed`,
      amount: round(p.avgReward * (0.7 + rand() * 0.5)),
    }),
  },
  {
    type: 'discovery',
    severity: 'info',
    build: (p) => ({ message: `New opportunity indexed · ${p.name} · fit score queued`, amount: null }),
  },
  {
    type: 'assignment',
    severity: 'info',
    build: (p, w) => ({ message: `${w} claimed mission · ${p.name} · route locked`, amount: null }),
  },
  {
    type: 'payout',
    severity: 'ok',
    build: (p) => ({
      message: `Payout ready · ${p.name} · cashout window open`,
      amount: round(18 + rand() * 220),
    }),
  },
  {
    type: 'system',
    severity: 'info',
    build: (p, w) => ({ message: `${w} rotated residential egress · ${p.name} session clean`, amount: null }),
  },
  {
    type: 'system',
    severity: 'warn',
    build: (p) => ({ message: `Disqualification absorbed · ${p.name} · route requeued`, amount: null }),
  },
  {
    type: 'system',
    severity: 'info',
    build: () => ({ message: 'Consistency mesh verified · 0 contradictions across 12 active missions', amount: null }),
  },
  {
    type: 'system',
    severity: 'ok',
    build: (p) => ({ message: `Quality gate cleared · ${p.name} · human cadence nominal`, amount: null }),
  },
]

const events: LedgerEvent[] = []
let cursor = now.getTime() - 60_000
for (let i = 0; i < 44; i++) {
  cursor -= Math.round(20_000 + rand() * 200_000)
  const p = pick(PLATFORMS)
  const w = pick(callsigns)
  const template = pick(eventTemplates)
  const built = template.build(p, w)
  events.push({
    id: `EV-${(92000 - i).toString(36).toUpperCase()}`,
    ts: new Date(cursor).toISOString(),
    type: template.type,
    message: built.message,
    platformId: p.id,
    amount: built.amount,
    severity: template.severity,
  })
}

const payoutDestinations = [
  { method: 'PayPal', destination: 'PayPal · j•••@proton.me' },
  { method: 'Bank transfer', destination: 'Chase ·•• 4421' },
  { method: 'Gift card', destination: 'Amazon gift card' },
  { method: 'PayPal', destination: 'PayPal · j•••@proton.me' },
  { method: 'Bank transfer', destination: 'Chase ·•• 4421' },
]
const payouts: Payout[] = []
const payoutPlatforms = platforms.slice(0, 14)
for (let i = 0; i < 16; i++) {
  const p = payoutPlatforms[i % payoutPlatforms.length]
  const d = payoutDestinations[i % payoutDestinations.length]
  const requested = new Date(now.getTime() - (i * 34 + 6) * 3_600_000)
  const paid = i < 12
  payouts.push({
    id: `PYT-${(77120 - i).toString(36).toUpperCase()}`,
    platformId: p.id,
    amount: round(18 + rand() * (i < 4 ? 900 : 180)),
    status: i < 10 ? 'paid' : i < 12 ? 'processing' : i < 14 ? 'available' : 'pending',
    requestedAt: requested.toISOString(),
    paidAt: paid ? new Date(requested.getTime() + 26 * 3_600_000).toISOString() : null,
    destination: d.destination,
    reference: `PP-${Math.floor(rand() * 0xfffff).toString(16).toUpperCase().padStart(5, '0')}`,
    method: d.method,
  })
}
payouts.sort((a, b) => b.requestedAt.localeCompare(a.requestedAt))

const hourly: SeriesPoint[] = []
for (let i = 23; i >= 0; i--) {
  const ts = new Date(now)
  ts.setMinutes(0, 0, 0)
  ts.setHours(ts.getHours() - i)
  const next = new Date(ts.getTime() + 3_600_000)
  const rows = allHours.filter((r) => r.ts >= ts && r.ts < next)
  const s = statsFor(rows)
  hourly.push({
    label: `${ts.getHours().toString().padStart(2, '0')}:00`,
    completed: s.completed,
    earnings: s.earnings,
    target: 50,
    checks: s.checks,
    passRate: s.checks ? round((s.passed / s.checks) * 100, 1) : 100,
  })
}

const daily: SeriesPoint[] = []
for (let i = 29; i >= 0; i--) {
  const day = new Date(todayStart)
  day.setDate(day.getDate() - i)
  const next = new Date(day)
  next.setDate(day.getDate() + 1)
  const rows = allHours.filter((r) => r.ts >= day && r.ts < next)
  const s = statsFor(rows)
  daily.push({
    label: day.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    completed: s.completed,
    earnings: s.earnings,
    target: 1000,
    checks: s.checks,
    passRate: s.checks ? round((s.passed / s.checks) * 100, 1) : 100,
  })
}

const platformShare: SharePoint[] = platforms.slice(0, 9).map((p) => ({
  name: p.name,
  value: round(monthRows.length ? (p.month / Math.max(1, month.earnings)) * 100 : 0, 1),
  color: p.color,
}))
const topNames = new Set(platformShare.map((p) => p.name))
const remainder = platforms.filter((p) => !topNames.has(p.name))
const remainderValue = round(
  remainder.reduce((s, p) => s + p.month, 0) / Math.max(1, month.earnings) * 100,
  1,
)
platformShare.push({ name: 'Long tail', value: remainderValue, color: '#4b5b75' })

const categoryWeights: { name: string; value: number; color: string }[] = [
  { name: 'Consumer', value: 21, color: '#57ffb0' },
  { name: 'Media', value: 14, color: '#3db7ff' },
  { name: 'Technology', value: 12, color: '#9d6bff' },
  { name: 'Finance', value: 10, color: '#ffd166' },
  { name: 'Retail', value: 9, color: '#ff7a90' },
  { name: 'Health', value: 8, color: '#5ce1e6' },
  { name: 'Food', value: 7, color: '#c6f36b' },
  { name: 'Travel', value: 6, color: '#ff9f5a' },
  { name: 'Other', value: 13, color: '#4b5b75' },
]
const categoryShare: SharePoint[] = categoryWeights.map((c) => ({
  ...c,
  value: c.value,
  count: Math.round((month.completed * c.value) / 100),
}))

const payoutShare: SharePoint[] = [
  { name: 'PayPal', value: 61, color: '#57ffb0' },
  { name: 'Bank', value: 19, color: '#3db7ff' },
  { name: 'Gift cards', value: 13, color: '#9d6bff' },
  { name: 'Crypto', value: 7, color: '#ffd166' },
]

const profile = {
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
  consistency: 99.2,
  attentionAccuracy: 99.6,
  completionTrust: 98.4,
  surveysAnswered: 38712,
  openTextBank: 146,
  groups: [
    {
      label: 'Household & finances',
      values: ['Homeowner', 'Married, no children', 'Dual income', 'Bank: Chase', 'Credit: excellent', 'Primary grocery shopper'],
    },
    {
      label: 'Work & technology',
      values: ['Product ops manager', 'SaaS company', 'Hybrid schedule', 'MacBook Pro + iPhone', 'Android tablet', 'Early adopter'],
    },
    {
      label: 'Consumption',
      values: ['Streaming: Netflix, Max, YouTube TV', 'Shops Amazon 2–3x/week', 'Costco member', 'EV-curious', 'Prefers pickup over delivery'],
    },
    {
      label: 'Health & lifestyle',
      values: ['Exercises 3–4x/week', 'Wearable: Apple Watch', 'Non-smoker', 'Drinks socially', 'Dog owner', 'Sleeps 6–7 hrs'],
    },
    {
      label: 'Travel & leisure',
      values: ['Domestic travel', 'Books direct', 'Loyalty: Southwest + Marriott', 'Prefers boutique hotels', 'Occasional cruiser'],
    },
    {
      label: 'Answer behavior',
      values: ['Consistent 5-point scale', 'Moderate straight-line avoidance', 'Reads full question text', 'Clicks at human cadence', 'No trap failures'],
    },
  ],
}

const state: State = {
  generatedAt: now.toISOString(),
  system: {
    status: 'operational',
    version: 'CAVE-OS 4.2.1',
    startedAt: new Date(now.getTime() - LAUNCH_DAYS * 86400_000).toISOString(),
    lastSync: new Date(now.getTime() - Math.round(30_000 + rand() * 40_000)).toISOString(),
    nextSweep: new Date(now.getTime() + Math.round(7 + rand() * 5) * 60_000).toISOString(),
    region: 'us-east-1 · Austin edge',
    note: 'All 28 research rails nominal · 0 idle agents · 0 open interventions',
  },
  stats: {
    todayEarnings: today.earnings,
    yesterdayEarnings: yesterday.earnings,
    weekEarnings: week.earnings,
    monthEarnings: month.earnings,
    lifetimeEarnings: lifetime.earnings,
    availableToClaim: round(availableTotal, 2),
    pendingApproval: round(pendingTotal, 2),
    processingPayouts: round(processingTotal, 2),
    completedToday: today.completed,
    completedYesterday: yesterday.completed,
    completedWeek: week.completed,
    completedMonth: month.completed,
    completedLifetime: lifetime.completed,
    activeMissions: activeMissions.length,
    queuedOpportunities: opportunities.filter((o) => o.status === 'queued').length,
    workersOnline: 14,
    workersTotal: 14,
    throughputHour,
    throughputPeak: peak,
    goalPerHour: GOAL_PER_HOUR,
    approvalRate: round((1 - today.disqualified / Math.max(1, today.completed + today.disqualified)) * 100, 1),
    avgReward: round(today.earnings / Math.max(1, today.completed), 2),
    avgMinutes: round(PLATFORMS.reduce((s, p) => s + p.avgMinutes * p.weight, 0) / totalWeight, 1),
    attentionPassRate: round((today.passed / Math.max(1, today.checks)) * 100, 1),
    disqualificationRate: round((today.disqualified / Math.max(1, today.completed + today.disqualified)) * 100, 1),
    uptime: 99.98,
    avgLatency: 167,
    todayTrendPct: round(((today.earnings - yesterday.earnings / 2) / Math.max(1, yesterday.earnings / 2)) * 100, 1),
    hourlyGoalPct: round((throughputHour / GOAL_PER_HOUR) * 100, 1),
  },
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
  mkdirSync('public/data', { recursive: true })
  mkdirSync('data', { recursive: true })
  const json = JSON.stringify(state, null, 2)
  writeFileSync('public/data/state.json', json)
  writeFileSync('data/state.json', json)
  writeFileSync('data/events.jsonl', events.map((e) => JSON.stringify(e)).join('\n') + '\n')

  return {
    throughputPerHour: throughputHour,
    todayCompleted: today.completed,
    todayEarnings: today.earnings,
    lifetimeCompleted: lifetime.completed,
    lifetimeEarnings: lifetime.earnings,
    platformCount: platforms.length,
    generatedAt: now.toISOString(),
  }
}
