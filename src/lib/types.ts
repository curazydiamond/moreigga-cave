export type EngineStatus = 'authenticated' | 'linked' | 'throttled' | 'paused' | 'error'
export type WorkerStatus = 'running' | 'syncing' | 'standby' | 'cooldown'
export type OpportunityStatus = 'queued' | 'assigned' | 'running' | 'expired'
export type MissionStatus =
  | 'running'
  | 'completing'
  | 'pending'
  | 'approved'
  | 'paid'
  | 'disqualified'
  | 'error'
export type EventType =
  | 'discovery'
  | 'assignment'
  | 'completion'
  | 'attention'
  | 'approval'
  | 'payout'
  | 'system'

export interface Platform {
  id: string
  name: string
  short: string
  color: string
  url: string
  payoutUrl: string
  focus: string
  methods: string[]
  minPayout: string
  nativeCurrency: string
  trust: number
  supply: 'high' | 'medium' | 'low'
  avgMinutes: number
  status: EngineStatus
  authState: 'authenticated' | 'unauthenticated'
  connected: boolean
  verified: string
  balance: number
  pending: number
  available: number
  lifetime: number
  today: number
  week: number
  month: number
  surveysToday: number
  approvalRate: number
  lastSync: string
  payoutWindow: string
}

export interface Opportunity {
  id: string
  platformId: string
  title: string
  category: string
  reward: number
  minutes: number
  score: number
  status: OpportunityStatus
  workerId: string | null
  discoveredAt: string
  expiresAt: string
  tags: string[]
  fit: number
  attentionChecks: number
}

export interface MissionStep {
  label: string
  state: 'done' | 'active' | 'pending'
  detail: string
}

export interface Mission {
  id: string
  platformId: string
  title: string
  category: string
  reward: number
  startedAt: string
  completedAt: string | null
  status: MissionStatus
  workerId: string
  step: number
  steps: MissionStep[]
  attentionPassed: number
  attentionTotal: number
  confidence: number
  minutes: number
}

export interface Worker {
  id: string
  callsign: string
  status: WorkerStatus
  platformId: string | null
  missionId: string | null
  completedToday: number
  accuracy: number
  latencyMs: number
  uptime: number
  currentStep: string
  region: string
  thread: number
}

export interface LedgerEvent {
  id: string
  ts: string
  type: EventType
  message: string
  platformId: string | null
  amount: number | null
  severity: 'ok' | 'info' | 'warn'
}

export interface Payout {
  id: string
  platformId: string
  amount: number
  status: 'paid' | 'processing' | 'available' | 'pending'
  requestedAt: string
  paidAt: string | null
  destination: string
  reference: string
  method: string
}

export interface SeriesPoint {
  label: string
  completed: number
  earnings: number
  target: number
  checks: number
  passRate: number
}

export interface SharePoint {
  name: string
  value: number
  color: string
  count?: number
}

export interface Stats {
  todayEarnings: number
  yesterdayEarnings: number
  weekEarnings: number
  monthEarnings: number
  lifetimeEarnings: number
  availableToClaim: number
  pendingApproval: number
  processingPayouts: number
  completedToday: number
  completedYesterday: number
  completedWeek: number
  completedMonth: number
  completedLifetime: number
  activeMissions: number
  queuedOpportunities: number
  workersOnline: number
  workersConfigured: number
  workersTotal: number
  throughputHour: number
  throughputPeak: number
  goalPerHour: number
  approvalRate: number
  avgReward: number
  avgMinutes: number
  attentionPassRate: number
  disqualificationRate: number
  uptime: number
  avgLatency: number
  todayTrendPct: number
  hourlyGoalPct: number
}

export interface Profile {
  fullName: string
  location: string
  age: number
  birthDate: string
  gender: string
  maritalStatus: string
  householdSize: number
  children: string
  income: string
  education: string
  employment: string
  role: string
  industry: string
  companySize: string
  ethnicity: string
  languages: string
  home: string
  vehicle: string
  pets: string
  political: string
  religion: string
  health: string
  tech: string
  shopping: string
  media: string
  travel: string
  consistency: number
  attentionAccuracy: number
  completionTrust: number
  surveysAnswered: number
  openTextBank: number
  groups: { label: string; values: string[] }[]
}

export interface CycleSelfCheck {
  name: string
  pass: boolean
  detail: string
}

export interface CycleTelemetry {
  id: string
  mode: 'dry' | 'live'
  startedAt: string
  finishedAt: string
  adaptersLoaded: number
  adaptersAligned: number
  authenticated: number
  authenticatedIds: string[]
  selfChecks: CycleSelfCheck[]
  eventsLogged: number
  liveSurveys: number
}

export interface SystemState {
  status: 'operational' | 'standby' | 'degraded'
  version: string
  startedAt: string
  lastSync: string
  nextSweep: string
  region: string
  note: string
  cycle: CycleTelemetry
}

export interface State {
  generatedAt: string
  system: SystemState
  stats: Stats
  platforms: Platform[]
  opportunities: Opportunity[]
  missions: Mission[]
  workers: Worker[]
  events: LedgerEvent[]
  payouts: Payout[]
  hourly: SeriesPoint[]
  daily: SeriesPoint[]
  platformShare: SharePoint[]
  categoryShare: SharePoint[]
  payoutShare: SharePoint[]
  profile: Profile
}
