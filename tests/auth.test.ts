import { mkdirSync, rmSync, rmdirSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  getAuthenticatedPlatformIds,
  hasAuthenticatedSession,
  readStorageState,
  sessionEnvKey,
} from '../bot/auth.ts'
import { PLATFORMS } from '../scripts/registry.ts'

const validCookie = {
  name: 'session',
  value: 'abc123',
  domain: '.example.com',
  path: '/',
  expires: -1,
  httpOnly: true,
  secure: true,
  sameSite: 'Lax',
}

const validState = JSON.stringify({ cookies: [validCookie], origins: [] })

describe('storage state parsing', () => {
  beforeEach(() => {
    for (const platform of PLATFORMS) process.env[sessionEnvKey(platform.id)] = '{"cookies":[]}'
  })

  afterEach(() => {
    for (const platform of PLATFORMS) delete process.env[sessionEnvKey(platform.id)]
    vi.restoreAllMocks()
  })

  it('maps platform IDs to stable session environment keys', () => {
    expect(sessionEnvKey('survey-junkie')).toBe('MOREIGGA_SESSION_SURVEY_JUNKIE')
    expect(sessionEnvKey('user-interviews')).toBe('MOREIGGA_SESSION_USER_INTERVIEWS')
    expect(sessionEnvKey('mturk')).toBe('MOREIGGA_SESSION_MTURK')
  })

  it('loads a Playwright state that contains a usable cookie', () => {
    process.env[sessionEnvKey('prolific')] = validState

    const state = readStorageState('prolific')
    expect(state?.cookies).toHaveLength(1)
    expect(hasAuthenticatedSession('prolific')).toBe(true)
    expect(getAuthenticatedPlatformIds()).toEqual(['prolific'])
  })

  it('does not treat origins with no cookies as an authenticated session', () => {
    process.env[sessionEnvKey('prolific')] = JSON.stringify({
      cookies: [],
      origins: [{ origin: 'https://app.prolific.com', localStorage: [{ name: 'token', value: 'x' }] }],
    })

    expect(readStorageState('prolific')).toBeNull()
    expect(hasAuthenticatedSession('prolific')).toBe(false)
    expect(getAuthenticatedPlatformIds()).toEqual([])
  })

  it('rejects cookie entries missing the fields Playwright requires', () => {
    process.env[sessionEnvKey('prolific')] = JSON.stringify({ cookies: [{}] })
    expect(readStorageState('prolific')).toBeNull()

    process.env[sessionEnvKey('prolific')] = JSON.stringify({
      cookies: [{ name: 'session', value: 'abc' }],
    })
    expect(readStorageState('prolific')).toBeNull()
  })

  it('accepts gzip-compressed session payloads', () => {
    const compressed = `gz:${gzipSync(Buffer.from(validState)).toString('base64')}`
    process.env[sessionEnvKey('prolific')] = compressed

    const state = readStorageState('prolific')
    expect(state?.cookies).toHaveLength(1)
    expect(hasAuthenticatedSession('prolific')).toBe(true)
  })

  it('drops invalid origins while preserving valid cookies', () => {
    process.env[sessionEnvKey('prolific')] = JSON.stringify({
      cookies: [validCookie],
      origins: [{ origin: 'https://app.prolific.com', localStorage: 'not-an-array' }],
    })

    const state = readStorageState('prolific')
    expect(state?.cookies).toHaveLength(1)
    expect(state?.origins).toEqual([])
  })

  it('returns null for malformed JSON without throwing', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    process.env[sessionEnvKey('prolific')] = '{not json'

    expect(readStorageState('prolific')).toBeNull()
    expect(warn).toHaveBeenCalled()
  })

  it('treats an unreadable session file as unauthenticated', () => {
    const path = '.sessions/permission-test.json'
    mkdirSync(path, { recursive: true })
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    try {
      expect(readStorageState('permission-test')).toBeNull()
      expect(warn).toHaveBeenCalled()
    } finally {
      rmSync(path, { recursive: true, force: true })
      try {
        rmdirSync('.sessions')
      } catch {}
    }
  })
})
