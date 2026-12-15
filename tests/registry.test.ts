import { describe, expect, it } from 'vitest'
import { PLATFORM_ADAPTERS } from '../bot/adapters.ts'
import { runSelfChecks } from '../bot/self-check.ts'
import { PLATFORMS } from '../scripts/registry.ts'

describe('platform registry', () => {
  it('keeps registry and adapter IDs aligned', () => {
    const registry = new Set(PLATFORMS.map((platform) => platform.id))
    const adapters = new Set(PLATFORM_ADAPTERS.map((adapter) => adapter.id))
    expect([...registry].filter((id) => !adapters.has(id))).toEqual([])
    expect([...adapters].filter((id) => !registry.has(id))).toEqual([])
    expect(PLATFORMS.length).toBe(28)
  })

  it('uses HTTPS for every payout rail', () => {
    for (const platform of PLATFORMS) {
      const url = new URL(platform.payoutUrl)
      expect(url.protocol).toBe('https:')
    }
  })

  it('passes all cycle self-checks', () => {
    const checks = runSelfChecks([])
    expect(checks.filter((check) => !check.pass)).toEqual([])
    expect(runSelfChecks(['prolific']).find((check) => check.name === 'sessions')?.pass).toBe(true)
  })

  it('fails the session self-check for unknown or duplicate platform IDs', () => {
    const unknown = runSelfChecks(['not-a-platform']).find((check) => check.name === 'sessions')
    const duplicate = runSelfChecks(['prolific', 'prolific']).find((check) => check.name === 'sessions')

    expect(unknown?.pass).toBe(false)
    expect(unknown?.detail).toContain('not-a-platform')
    expect(duplicate?.pass).toBe(false)
    expect(duplicate?.detail).toContain('duplicate')
  })

  it('fails the adapter self-check for duplicate adapter IDs', () => {
    PLATFORM_ADAPTERS.push({ ...PLATFORM_ADAPTERS[0] })
    try {
      const check = runSelfChecks([]).find((item) => item.name === 'adapter-registry')
      expect(check?.pass).toBe(false)
      expect(check?.detail).toContain('duplicate')
    } finally {
      PLATFORM_ADAPTERS.pop()
    }
  })
})
