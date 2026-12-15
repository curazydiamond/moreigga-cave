import { randomUUID } from 'node:crypto'
import type { CycleSelfCheck, CycleTelemetry } from '../src/lib/types.ts'
import { PLATFORM_ADAPTERS } from './adapters.ts'
import { getAuthenticatedPlatformIds } from './auth.ts'
import { runLiveCycle } from './engine.ts'
import { readLiveLedger } from './live-ledger.ts'
import { runSelfChecks } from './self-check.ts'
import { generateState } from './state-generator.ts'

async function main() {
  const startedAt = new Date()
  const authenticated = getAuthenticatedPlatformIds()
  const selfChecks = runSelfChecks(authenticated)
  const live = readLiveLedger()
  const mode = authenticated.length > 0 ? 'live' : 'dry'
  let liveSurveys = 0

  if (authenticated.length > 0) {
    try {
      const summary = await runLiveCycle(authenticated, live)
      liveSurveys = summary.surveys
      selfChecks.push({
        name: 'live-cycle',
        pass: summary.errors === 0,
        detail: `${summary.surveys} surveys · ${summary.discovered} discovered · ${summary.errors} adapter errors`,
      })
    } catch (error) {
      const detail = error instanceof Error ? error.message : 'live cycle failed'
      selfChecks.push({ name: 'live-cycle', pass: false, detail })
    }
  }

  const finishedAt = new Date()
  const telemetry: CycleTelemetry = {
    id: randomUUID().slice(0, 8).toUpperCase(),
    mode,
    startedAt: startedAt.toISOString(),
    finishedAt: finishedAt.toISOString(),
    adaptersLoaded: PLATFORM_ADAPTERS.length,
    adaptersAligned: selfChecks.find((check) => check.name === 'adapter-registry')?.pass ? PLATFORM_ADAPTERS.length : 0,
    authenticated: authenticated.length,
    authenticatedIds: authenticated,
    selfChecks,
    eventsLogged: 0,
    liveSurveys,
  }

  const report = generateState(telemetry, live)
  const summary = [
    `cycle=${telemetry.id}`,
    `mode=${mode}`,
    `authenticated=${authenticated.length}`,
    `surveys=${liveSurveys}`,
    `throughput=${report.throughputPerHour}/hr`,
    `todayCompleted=${report.todayCompleted}`,
    `todayEarnings=$${report.todayEarnings.toFixed(2)}`,
    `lifetimeCompleted=${report.lifetimeCompleted}`,
    `lifetimeEarnings=$${report.lifetimeEarnings.toFixed(2)}`,
    `platforms=${report.platformCount}`,
    `selfChecks=${selfChecks.filter((check) => check.pass).length}/${selfChecks.length}`,
    `generatedAt=${report.generatedAt}`,
  ].join(' | ')

  console.log(`[bot] ${summary}`)

  const codeFailures = selfChecks.filter((check: CycleSelfCheck) => check.name !== 'live-cycle' && !check.pass)
  if (codeFailures.length > 0) {
    console.error(`[bot] self-check failures: ${codeFailures.map((check) => check.name).join(', ')}`)
    process.exitCode = 1
  }
}

void main().catch((error) => {
  console.error('[bot] cycle failed:', error)
  process.exit(1)
})
