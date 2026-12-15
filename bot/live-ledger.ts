import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import type { LedgerEvent, Mission, Opportunity, Payout } from '../src/lib/types.ts'

export interface PlatformMeta {
  lastSync: string
  balance: number
  pending: number
  available: number
  approvalRate: number
  surveysToday: number
}

export interface LiveLedger {
  version: 1
  completedKeys: string[]
  missions: Mission[]
  opportunities: Opportunity[]
  payouts: Payout[]
  events: LedgerEvent[]
  platformMeta: Record<string, PlatformMeta>
}

const PATH = 'data/live-ledger.json'

function uniqueById<T extends { id: string }>(items: T[]): T[] {
  const seen = new Set<string>()
  return items.filter((item) => {
    if (!item || typeof item.id !== 'string') return false
    if (seen.has(item.id)) return false
    seen.add(item.id)
    return true
  })
}

function recordsWithId<T extends { id: string }>(value: unknown): T[] {
  if (!Array.isArray(value)) return []
  return uniqueById(
    value.filter(
      (item): item is T =>
        Boolean(item) && typeof item === 'object' && typeof (item as { id?: unknown }).id === 'string',
    ),
  )
}

function uniqueKeys(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return [...new Set(value.filter((item): item is string => typeof item === 'string' && item.length > 0))]
}

function normalizePlatformMeta(value: unknown): Record<string, PlatformMeta> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {}
  const result: Record<string, PlatformMeta> = {}
  const numberOrZero = (input: unknown) => (typeof input === 'number' && Number.isFinite(input) ? input : 0)
  for (const [key, meta] of Object.entries(value as Record<string, unknown>)) {
    if (!meta || typeof meta !== 'object' || Array.isArray(meta)) continue
    const record = meta as Record<string, unknown>
    result[key] = {
      lastSync: typeof record.lastSync === 'string' ? record.lastSync : new Date().toISOString(),
      balance: numberOrZero(record.balance),
      pending: numberOrZero(record.pending),
      available: numberOrZero(record.available),
      approvalRate: numberOrZero(record.approvalRate),
      surveysToday: numberOrZero(record.surveysToday),
    }
  }
  return result
}

export function emptyLiveLedger(): LiveLedger {
  return { version: 1, completedKeys: [], missions: [], opportunities: [], payouts: [], events: [], platformMeta: {} }
}

export function readLiveLedger(path = PATH): LiveLedger {
  if (!existsSync(path)) return emptyLiveLedger()
  try {
    const parsed = JSON.parse(readFileSync(path, 'utf-8')) as Partial<LiveLedger>
    if (parsed.version !== 1) return emptyLiveLedger()
    return {
      version: 1,
      completedKeys: uniqueKeys(parsed.completedKeys),
      missions: recordsWithId<Mission>(parsed.missions),
      opportunities: recordsWithId<Opportunity>(parsed.opportunities),
      payouts: recordsWithId<Payout>(parsed.payouts),
      events: recordsWithId<LedgerEvent>(parsed.events),
      platformMeta: normalizePlatformMeta(parsed.platformMeta),
    }
  } catch {
    console.warn('[ledger] invalid live ledger; starting from empty')
    return emptyLiveLedger()
  }
}

export function writeLiveLedger(ledger: LiveLedger, path = PATH) {
  const trimmed: LiveLedger = {
    ...ledger,
    completedKeys: uniqueKeys(ledger.completedKeys).slice(-5000),
    missions: uniqueById(ledger.missions).slice(-300),
    opportunities: uniqueById(ledger.opportunities).slice(-150),
    payouts: uniqueById(ledger.payouts).slice(-200),
    events: uniqueById(ledger.events).slice(-300),
  }
  const tmp = `${path}.${process.pid}.tmp`
  writeFileSync(tmp, `${JSON.stringify(trimmed, null, 2)}\n`)
  renameSync(tmp, path)
  return trimmed
}

export function listingKey(platformId: string, url: string): string {
  return `${platformId}:${url}`
}

export function isListingCompleted(completedKeys: ReadonlySet<string>, platformId: string, url: string): boolean {
  return completedKeys.has(listingKey(platformId, url))
}

export function freshListings<T extends { url: string }>(
  completedKeys: ReadonlySet<string>,
  platformId: string,
  listings: T[],
): T[] {
  return listings.filter((listing) => !isListingCompleted(completedKeys, platformId, listing.url))
}

export function addEvent(ledger: LiveLedger, event: LedgerEvent) {
  if (!ledger.events.some((existing) => existing.id === event.id)) ledger.events.push(event)
}

export function addMission(ledger: LiveLedger, mission: Mission) {
  if (!ledger.missions.some((existing) => existing.id === mission.id)) ledger.missions.push(mission)
}

export function addOpportunity(ledger: LiveLedger, opportunity: Opportunity) {
  if (!ledger.opportunities.some((existing) => existing.id === opportunity.id)) ledger.opportunities.push(opportunity)
}

export function setPlatformMeta(ledger: LiveLedger, platformId: string, meta: Partial<PlatformMeta>) {
  const existing = ledger.platformMeta[platformId]
  const base: PlatformMeta = {
    lastSync: existing?.lastSync ?? new Date().toISOString(),
    balance: existing?.balance ?? 0,
    pending: existing?.pending ?? 0,
    available: existing?.available ?? 0,
    approvalRate: existing?.approvalRate ?? 0,
    surveysToday: existing?.surveysToday ?? 0,
  }
  ledger.platformMeta[platformId] = {
    ...base,
    ...meta,
    lastSync: meta.lastSync ?? base.lastSync,
  }
}
