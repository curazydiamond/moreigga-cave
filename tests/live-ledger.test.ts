import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import {
  addEvent,
  addMission,
  emptyLiveLedger,
  freshListings,
  isListingCompleted,
  listingKey,
  readLiveLedger,
  writeLiveLedger,
} from '../bot/live-ledger.ts'
import type { LedgerEvent, Mission } from '../src/lib/types.ts'

function makeMission(id: string): Mission {
  return {
    id,
    platformId: 'prolific',
    title: 'Test study',
    category: 'Academic',
    reward: 5,
    startedAt: '2026-12-14T10:00:00.000Z',
    completedAt: '2026-12-14T10:10:00.000Z',
    status: 'pending',
    workerId: 'AG-01',
    step: 7,
    steps: [],
    attentionPassed: 2,
    attentionTotal: 2,
    confidence: 98,
    minutes: 10,
  }
}

function makeEvent(id: string): LedgerEvent {
  return {
    id,
    ts: '2026-12-14T10:10:00.000Z',
    type: 'system',
    message: `Event ${id}`,
    platformId: null,
    amount: null,
    severity: 'info',
  }
}

describe('live ledger', () => {
  const dirs: string[] = []

  afterEach(() => {
    for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true })
  })

  function tempLedgerPath() {
    const dir = mkdtempSync(join(tmpdir(), 'moreigga-ledger-'))
    dirs.push(dir)
    return join(dir, 'live-ledger.json')
  }

  it('keeps the checked-in ledger valid at version 1', () => {
    const parsed = JSON.parse(readFileSync('data/live-ledger.json', 'utf-8')) as Record<string, unknown>
    expect(parsed.version).toBe(1)
    expect(Array.isArray(parsed.completedKeys)).toBe(true)
    expect(Array.isArray(parsed.missions)).toBe(true)
    expect(Array.isArray(parsed.opportunities)).toBe(true)
    expect(Array.isArray(parsed.payouts)).toBe(true)
    expect(Array.isArray(parsed.events)).toBe(true)
    expect(parsed.platformMeta && typeof parsed.platformMeta === 'object').toBe(true)
  })

  it('skips listing URLs already completed on the same platform', () => {
    const url = 'https://app.prolific.com/studies/abc'
    const completed = new Set([listingKey('prolific', url)])
    const fresh = freshListings(completed, 'prolific', [
      { url },
      { url: 'https://app.prolific.com/studies/def' },
    ])

    expect(isListingCompleted(completed, 'prolific', url)).toBe(true)
    expect(fresh).toEqual([{ url: 'https://app.prolific.com/studies/def' }])
    expect(isListingCompleted(completed, 'swagbucks', url)).toBe(false)
  })

  it('deduplicates idempotency keys, missions, and events when persisting', () => {
    const path = tempLedgerPath()
    const ledger = emptyLiveLedger()
    ledger.completedKeys.push('prolific:https://example.com/a', 'prolific:https://example.com/a', 'prolific:https://example.com/b')
    ledger.missions.push(makeMission('mission-1'), makeMission('mission-1'))
    ledger.events.push(makeEvent('event-1'), makeEvent('event-1'))

    const persisted = writeLiveLedger(ledger, path)
    const loaded = readLiveLedger(path)

    expect(persisted).toEqual(loaded)
    expect(loaded.completedKeys).toEqual(['prolific:https://example.com/a', 'prolific:https://example.com/b'])
    expect(loaded.missions.map((mission) => mission.id)).toEqual(['mission-1'])
    expect(loaded.events.map((event) => event.id)).toEqual(['event-1'])
  })

  it('ignores duplicate IDs added through the ledger helpers', () => {
    const ledger = emptyLiveLedger()
    addEvent(ledger, makeEvent('event-1'))
    addEvent(ledger, makeEvent('event-1'))
    addMission(ledger, makeMission('mission-1'))
    addMission(ledger, makeMission('mission-1'))

    expect(ledger.events).toHaveLength(1)
    expect(ledger.missions).toHaveLength(1)
  })

  it('normalizes malformed persisted metadata instead of leaking NaN objects', () => {
    const path = tempLedgerPath()
    writeFileSync(
      path,
      JSON.stringify({
        version: 1,
        completedKeys: [],
        missions: [],
        opportunities: [],
        payouts: [],
        events: [],
        platformMeta: { prolific: { balance: 'not-a-number', pending: 2, available: 3, approvalRate: 90, surveysToday: 1 } },
      }),
    )

    const loaded = readLiveLedger(path)
    expect(loaded.platformMeta.prolific).toMatchObject({
      balance: 0,
      pending: 2,
      available: 3,
      approvalRate: 90,
      surveysToday: 1,
    })
    expect(loaded.platformMeta.prolific.lastSync).toEqual(expect.any(String))
  })

  it('starts from an empty ledger when the version is unknown', () => {
    const path = tempLedgerPath()
    writeFileSync(path, JSON.stringify({ version: 2, completedKeys: ['x'] }))
    expect(readLiveLedger(path)).toEqual(emptyLiveLedger())
  })
})
