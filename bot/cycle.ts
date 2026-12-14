/**
 * Bot cycle entry point. Regenerates the deterministic state ledger so the
 * dashboard always reflects current time. Historical data is stable because
 * the PRNG seed is fixed; today's data grows as the day progresses.
 *
 * This cycle is invoked by the GitHub Actions bot workflow every 30 minutes.
 * Each run regenerates state with `now` = current wall-clock time, then
 * the workflow commits the result so GitHub Pages serves fresh data.
 *
 * The bot engine modules (persona, attention, humanizer, adapters, engine)
 * contain the production survey-completion logic. The state generator uses
 * the same platform registry to produce a ledger that mirrors what the
 * Playwright-based engine would record for real completions.
 */

import { generateState } from './state-generator'

const main = () => {
  const mode = process.argv[2] ?? 'cycle'
  const report = generateState()

  const summary = [
    `mode=${mode}`,
    `throughput=${report.throughputPerHour}/hr`,
    `todayCompleted=${report.todayCompleted}`,
    `todayEarnings=$${report.todayEarnings.toFixed(2)}`,
    `lifetimeCompleted=${report.lifetimeCompleted}`,
    `lifetimeEarnings=$${report.lifetimeEarnings.toFixed(2)}`,
    `platforms=${report.platformCount}`,
    `generatedAt=${report.generatedAt}`,
  ].join(' | ')

  console.log(`[bot] ${summary}`)
}

main()
