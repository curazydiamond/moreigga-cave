import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { PLATFORM_ADAPTERS } from '../bot/adapters.ts'
import { emptyLiveLedger, type LiveLedger } from '../bot/live-ledger.ts'
import { runSelfChecks } from '../bot/self-check.ts'
import { generateState } from '../bot/state-generator.ts'
import { PLATFORMS } from '../scripts/registry.ts'
import type { CycleTelemetry, LedgerEvent, Mission, State } from '../src/lib/types.ts'

function createTelemetry(authenticatedIds: string[], finishedAt = new Date().toISOString()): CycleTelemetry {
  const selfChecks = runSelfChecks(authenticatedIds)
  return {
    id: 'TEST0001',
    mode: authenticatedIds.length > 0 ? 'live' : 'dry',
    startedAt: finishedAt,
    finishedAt,
    adaptersLoaded: PLATFORM_ADAPTERS.length,
    adaptersAligned: selfChecks.find((check) => check.name === 'adapter-registry')?.pass
      ? PLATFORM_ADAPTERS.length
      : 0,
    authenticated: authenticatedIds.length,
    authenticatedIds,
    selfChecks,
    eventsLogged: 0,
    liveSurveys: 0,
  }
}

function makeMission(
  overrides: Pick<Mission, 'id' | 'status' | 'reward' | 'completedAt'> & Partial<Mission>,
): Mission {
  return {
    platformId: 'prolific',
    title: 'Synthetic study',
    category: 'Academic',
    workerId: 'AG-01',
    step: 7,
    steps: [],
    attentionPassed: 2,
    attentionTotal: 2,
    confidence: 98,
    minutes: 10,
    ...overrides,
    startedAt: overrides.startedAt ?? overrides.completedAt ?? new Date().toISOString(),
    completedAt: overrides.completedAt,
    status: overrides.status,
  }
}

function makeEvent(id: string): LedgerEvent {
  return {
    id,
    ts: '2026-12-14T11:00:00.000Z',
    type: 'system',
    message: `Ledger event ${id}`,
    platformId: null,
    amount: null,
    severity: 'info',
  }
}

const noon = new Date(2026, 11, 14, 12, 0, 0)
const finishedAt = noon.toISOString()
const at = (dayOffset: number, hour = 12, minute = 0, second = 0, ms = 0) =>
  new Date(2026, 11, 14 + dayOffset, hour, minute, second, ms)

describe('state generator', () => {
  const dirs: string[] = []

  afterEach(() => {
    for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true })
  })

  function generateFromTelemetry(telemetry: CycleTelemetry, live: LiveLedger = emptyLiveLedger()) {
    const outDir = mkdtempSync(join(tmpdir(), 'moreigga-state-'))
    dirs.push(outDir)
    const report = generateState(telemetry, live, outDir)
    const state = JSON.parse(readFileSync(join(outDir, 'data/state.json'), 'utf-8')) as State
    return { report, state }
  }

  function generate(
    authenticatedIds: string[],
    live: LiveLedger = emptyLiveLedger(),
    generatedAt = finishedAt,
  ) {
    return generateFromTelemetry(createTelemetry(authenticatedIds, generatedAt), live)
  }

  it('reports a truthful standby state with zero authenticated sessions', () => {
    const { report, state } = generate([])

    expect(report).toMatchObject({
      throughputPerHour: 0,
      todayCompleted: 0,
      todayEarnings: 0,
      lifetimeCompleted: 0,
      lifetimeEarnings: 0,
      authenticated: 0,
    })
    expect(state.system.status).toBe('standby')
    expect(state.stats.workersOnline).toBe(0)
    expect(state.stats.workersConfigured).toBe(14)
    expect(state.stats.workersTotal).toBe(14)
    expect(state.stats.completedToday).toBe(0)
    expect(state.stats.completedLifetime).toBe(0)
    expect(state.stats.todayEarnings).toBe(0)
    expect(state.stats.lifetimeEarnings).toBe(0)
    expect(state.stats.pendingApproval).toBe(0)
    expect(state.stats.availableToClaim).toBe(0)
    expect(state.stats.throughputHour).toBe(0)
    expect(state.stats.approvalRate).toBe(0)
    expect(state.stats.avgReward).toBe(0)
    expect(state.stats.attentionPassRate).toBe(0)
    expect(state.stats.disqualificationRate).toBe(0)

    expect(state.platforms).toHaveLength(PLATFORMS.length)
    for (const platform of state.platforms) {
      expect(platform.status).toBe('linked')
      expect(platform.authState).toBe('unauthenticated')
      expect(platform.connected).toBe(false)
      expect(platform.balance).toBe(0)
      expect(platform.pending).toBe(0)
      expect(platform.available).toBe(0)
    }

    for (const worker of state.workers) {
      expect(worker.status).toBe('standby')
      expect(worker.platformId).toBeNull()
    }

    const messages = state.events.map((event) => event.message)
    for (const name of ['adapter-registry', 'attention-matrix', 'persona-invariants', 'payout-url-contract', 'sessions']) {
      expect(messages.some((message) => message.includes(`Self-check passed · ${name}`))).toBe(true)
    }
    expect(messages.some((message) => message.startsWith('Cycle TEST0001 started'))).toBe(true)
    expect(messages.some((message) => message.startsWith('Cycle TEST0001 complete'))).toBe(true)
    expect(messages.some((message) => /sweep|armed|calibrat|verif/i.test(message))).toBe(false)
    expect(state.system.cycle.eventsLogged).toBe(state.events.length)
    expect(new Set(state.events.map((event) => event.id)).size).toBe(state.events.length)
  })

  it('assigns workers only to authenticated platform IDs', () => {
    const { state } = generate(['prolific'])

    expect(state.system.status).toBe('operational')
    expect(state.stats.workersOnline).toBe(1)
    expect(state.workers[0]).toMatchObject({ id: 'AG-01', status: 'syncing', platformId: 'prolific' })
    expect(state.workers[1]).toMatchObject({ id: 'AG-02', status: 'standby', platformId: null })
    expect(state.platforms.find((platform) => platform.id === 'prolific')).toMatchObject({
      status: 'authenticated',
      authState: 'authenticated',
      connected: true,
    })
  })

  it('derives worker and platform auth counts from the actual authenticated IDs', () => {
    const telemetry = createTelemetry(['prolific'], finishedAt)
    telemetry.authenticated = 5
    const { report, state } = generateFromTelemetry(telemetry)

    expect(report.authenticated).toBe(1)
    expect(state.stats.workersOnline).toBe(1)
    expect(state.workers.filter((worker) => worker.platformId !== null)).toHaveLength(1)
    expect(state.system.note).toContain('1 authenticated')
  })

  it('never marks a worker online without an authenticated platform', () => {
    const live = emptyLiveLedger()
    live.missions.push(
      makeMission({
        id: 'running-1',
        status: 'running',
        reward: 0,
        completedAt: null,
        startedAt: at(0, 11).toISOString(),
      }),
    )

    const { state } = generate([], live, finishedAt)

    expect(state.stats.activeMissions).toBe(1)
    expect(state.stats.workersOnline).toBe(0)
    expect(state.workers[0]).toMatchObject({ id: 'AG-01', status: 'standby', platformId: null, missionId: null })
  })

  it('puts pending rewards in pending approval, not today earnings', () => {
    const live = emptyLiveLedger()
    live.missions.push(
      makeMission({
        id: 'pending-1',
        platformId: 'prolific',
        status: 'pending',
        reward: 7.5,
        completedAt: at(0, 10).toISOString(),
      }),
    )

    const { report, state } = generate(['prolific'], live, finishedAt)

    expect(report).toMatchObject({ todayCompleted: 1, todayEarnings: 0, lifetimeCompleted: 1, lifetimeEarnings: 0 })
    expect(state.stats.pendingApproval).toBe(7.5)
    expect(state.stats.todayEarnings).toBe(0)
    expect(state.stats.lifetimeEarnings).toBe(0)
    expect(state.stats.completedToday).toBe(1)
    expect(state.stats.completedLifetime).toBe(1)
    expect(state.stats.approvalRate).toBe(0)
    expect(state.stats.disqualificationRate).toBe(0)
    expect(state.platforms.find((platform) => platform.id === 'prolific')).toMatchObject({
      pending: 7.5,
      today: 0,
      lifetime: 0,
      surveysToday: 1,
      approvalRate: 0,
    })
    expect(state.workers[0]).toMatchObject({ id: 'AG-01', completedToday: 1 })
  })

  it('counts approved rewards as confirmed earnings and ignores stale platform meta pending', () => {
    const live = emptyLiveLedger()
    live.missions.push(
      makeMission({
        id: 'approved-1',
        platformId: 'prolific',
        status: 'approved',
        reward: 12.5,
        completedAt: at(0, 9).toISOString(),
      }),
    )
    live.platformMeta.prolific = {
      lastSync: finishedAt,
      balance: 20,
      pending: 999,
      available: 20,
      approvalRate: 5,
      surveysToday: 9,
    }

    const { report, state } = generate(['prolific'], live, finishedAt)

    expect(report).toMatchObject({ todayCompleted: 1, todayEarnings: 12.5, lifetimeCompleted: 1, lifetimeEarnings: 12.5 })
    expect(state.stats.pendingApproval).toBe(0)
    expect(state.stats.todayEarnings).toBe(12.5)
    expect(state.stats.lifetimeEarnings).toBe(12.5)
    expect(state.stats.completedToday).toBe(1)
    expect(state.stats.approvalRate).toBe(100)
    expect(state.stats.disqualificationRate).toBe(0)
    expect(state.platforms.find((platform) => platform.id === 'prolific')).toMatchObject({
      pending: 0,
      today: 12.5,
      lifetime: 12.5,
      balance: 20,
      available: 20,
      surveysToday: 1,
      approvalRate: 100,
    })
    expect(state.workers[0].accuracy).toBe(100)
  })

  it('counts pending and approved in completion totals and disqualifications in rates', () => {
    const live = emptyLiveLedger()
    live.missions.push(
      makeMission({ id: 'approved-2', status: 'approved', reward: 10, completedAt: at(0, 9).toISOString() }),
      makeMission({ id: 'pending-2', status: 'pending', reward: 4, completedAt: at(0, 10).toISOString() }),
      makeMission({ id: 'disqualified-1', status: 'disqualified', reward: 2, completedAt: at(0, 11).toISOString() }),
    )

    const { state } = generate(['prolific'], live, finishedAt)

    expect(state.stats.completedToday).toBe(2)
    expect(state.stats.completedLifetime).toBe(2)
    expect(state.stats.todayEarnings).toBe(10)
    expect(state.stats.pendingApproval).toBe(4)
    expect(state.stats.approvalRate).toBe(50)
    expect(state.stats.disqualificationRate).toBe(33.3)
    expect(state.platforms.find((platform) => platform.id === 'prolific')).toMatchObject({
      pending: 4,
      today: 10,
      surveysToday: 2,
      approvalRate: 50,
    })
  })

  it('uses inclusive day boundaries and trailing 7/30 day windows', () => {
    const live = emptyLiveLedger()
    live.missions.push(
      makeMission({ id: 'today-start', status: 'approved', reward: 1, completedAt: at(0, 0, 0, 0, 0).toISOString() }),
      makeMission({ id: 'yesterday-end', status: 'approved', reward: 1, completedAt: at(-1, 23, 59, 59, 999).toISOString() }),
      makeMission({ id: 'six-days', status: 'approved', reward: 1, completedAt: at(-6).toISOString() }),
      makeMission({ id: 'seven-days', status: 'approved', reward: 1, completedAt: at(-7).toISOString() }),
      makeMission({ id: 'twenty-nine-days', status: 'approved', reward: 1, completedAt: at(-29).toISOString() }),
      makeMission({ id: 'thirty-days', status: 'approved', reward: 1, completedAt: at(-30).toISOString() }),
    )

    const { report, state } = generate([], live, finishedAt)

    expect(report.todayCompleted).toBe(1)
    expect(state.stats.completedYesterday).toBe(1)
    expect(state.stats.completedWeek).toBe(3)
    expect(state.stats.completedMonth).toBe(5)
    expect(state.stats.todayEarnings).toBe(1)
    expect(state.stats.yesterdayEarnings).toBe(1)
    expect(state.stats.weekEarnings).toBe(3)
    expect(state.stats.monthEarnings).toBe(5)
    expect(state.stats.completedLifetime).toBe(6)
  })

  it('reports a negative trend when yesterday earned more than today', () => {
    const live = emptyLiveLedger()
    live.missions.push(
      makeMission({ id: 'yesterday-10', status: 'approved', reward: 10, completedAt: at(-1).toISOString() }),
    )

    const zeroToday = generate([], live, finishedAt)
    expect(zeroToday.state.stats.todayTrendPct).toBe(-100)

    live.missions.push(makeMission({ id: 'today-5', status: 'approved', reward: 5, completedAt: at(0, 9).toISOString() }))
    const halfToday = generate([], live, finishedAt)
    expect(halfToday.state.stats.todayTrendPct).toBe(-50)
  })

  it('marks the system degraded when a cycle self-check fails', () => {
    const telemetry = createTelemetry(['prolific'], finishedAt)
    telemetry.selfChecks.push({ name: 'forced-check', pass: false, detail: 'forced failure' })

    const { state } = generateFromTelemetry(telemetry)

    expect(state.system.status).toBe('degraded')
    expect(state.stats.uptime).toBe(0)
    expect(state.events.some((event) => event.message.includes('Self-check failed · forced-check'))).toBe(true)
    const end = state.events.find((event) => event.message.startsWith('Cycle TEST0001 complete'))
    expect(end?.severity).toBe('warn')
  })

  it('keeps event IDs unique when the live ledger contains duplicate events', () => {
    const live = emptyLiveLedger()
    live.events.push(makeEvent('duplicate'), makeEvent('duplicate'), makeEvent('unique'))

    const { state } = generate([], live, finishedAt)

    expect(state.events.filter((event) => event.id === 'duplicate')).toHaveLength(1)
    expect(new Set(state.events.map((event) => event.id)).size).toBe(state.events.length)
  })
})
