import { PLATFORMS } from '../scripts/registry.ts'
import type { CycleSelfCheck } from '../src/lib/types.ts'
import { PLATFORM_ADAPTERS } from './adapters.ts'
import { selfTestAttention } from './attention.ts'
import { PERSONA } from './persona.ts'

function ageAt(birthDate: string, at: Date) {
  const birth = new Date(birthDate)
  let age = at.getFullYear() - birth.getFullYear()
  const month = at.getMonth() - birth.getMonth()
  if (month < 0 || (month === 0 && at.getDate() < birth.getDate())) age--
  return age
}

function incomeBounds(bracket: string) {
  const values = (bracket.match(/[\d,]+/g) ?? []).map((value) => Number(value.replace(/,/g, '')))
  return values.length >= 2 ? { low: values[0], high: values[1] } : null
}

export function runSelfChecks(authenticated: string[]): CycleSelfCheck[] {
  const checks: CycleSelfCheck[] = []

  const registryIds = new Set(PLATFORMS.map((platform) => platform.id))
  const adapterIdList = PLATFORM_ADAPTERS.map((adapter) => adapter.id)
  const adapterIds = new Set(adapterIdList)
  const missingAdapters = PLATFORMS.filter((platform) => !adapterIds.has(platform.id)).map((platform) => platform.id)
  const orphanAdapters = PLATFORM_ADAPTERS.filter((adapter) => !registryIds.has(adapter.id)).map((adapter) => adapter.id)
  const duplicateAdapters = adapterIdList.filter((id, index) => adapterIdList.indexOf(id) !== index)
  const registryValid = missingAdapters.length === 0 && orphanAdapters.length === 0 && duplicateAdapters.length === 0
  checks.push({
    name: 'adapter-registry',
    pass: registryValid,
    detail: registryValid
      ? `${PLATFORMS.length}/${PLATFORM_ADAPTERS.length} IDs aligned`
      : `missing=[${missingAdapters.join(',')}] orphan=[${orphanAdapters.join(',')}] duplicate=[${duplicateAdapters.join(',')}]`,
  })

  const attention = selfTestAttention()
  checks.push({
    name: 'attention-matrix',
    pass: attention.passed === attention.total,
    detail: `${attention.passed}/${attention.total} fixtures${attention.failures.length ? ` · ${attention.failures[0]}` : ''}`,
  })

  const age = ageAt(PERSONA.birthDate, new Date())
  const income = incomeBounds(PERSONA.income.bracket)
  checks.push({
    name: 'persona-invariants',
    pass:
      age === PERSONA.age &&
      Boolean(income && PERSONA.income.annual >= income.low && PERSONA.income.annual <= income.high) &&
      PERSONA.vehicle.year <= new Date().getFullYear(),
    detail: `age=${age}/${PERSONA.age} income=${PERSONA.income.annual} vehicle=${PERSONA.vehicle.year}`,
  })

  const badUrls = PLATFORMS.filter((platform) => {
    try {
      const url = new URL(platform.payoutUrl)
      return url.protocol !== 'https:'
    } catch {
      return true
    }
  }).map((platform) => platform.id)
  checks.push({
    name: 'payout-url-contract',
    pass: badUrls.length === 0,
    detail: badUrls.length === 0 ? `${PLATFORMS.length}/${PLATFORMS.length} HTTPS` : `invalid=[${badUrls.join(',')}]`,
  })

  const unknownSessions = authenticated.filter((id) => !registryIds.has(id))
  const duplicateSessions = authenticated.filter((id, index) => authenticated.indexOf(id) !== index)
  const uniqueSessions = new Set(authenticated).size
  const sessionsValid = unknownSessions.length === 0 && duplicateSessions.length === 0
  checks.push({
    name: 'sessions',
    pass: sessionsValid,
    detail:
      authenticated.length === 0
        ? '0 authenticated · dry-run'
        : sessionsValid
          ? `${uniqueSessions} authenticated`
          : `unknown=[${unknownSessions.join(',')}] duplicate=[${duplicateSessions.join(',')}]`,
  })

  return checks
}
