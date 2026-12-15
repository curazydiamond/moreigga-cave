import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { sessionEnvKey } from '../bot/auth.ts'
import { classifySurveyOutcome, parseMoney, runLiveCycle } from '../bot/engine.ts'
import { emptyLiveLedger, readLiveLedger } from '../bot/live-ledger.ts'
import { PLATFORMS } from '../scripts/registry.ts'

const mocks = vi.hoisted(() => ({ launch: vi.fn() }))

vi.mock('playwright', () => ({ chromium: { launch: mocks.launch } }))

const validState = JSON.stringify({
  cookies: [
    {
      name: 'session',
      value: 'abc123',
      domain: '.example.com',
      path: '/',
      expires: -1,
      httpOnly: true,
      secure: true,
      sameSite: 'Lax',
    },
  ],
  origins: [],
})

interface FakeLocator {
  first: () => FakeLocator
  innerText: () => Promise<string>
  count: () => Promise<number>
  nth: () => FakeLocator
  boundingBox: () => Promise<null>
  check: () => Promise<void>
  click: () => Promise<void>
  getAttribute: () => Promise<string>
}

function createFakePage(options: { hangOnGoto?: boolean } = {}) {
  const pending: Array<(error: Error) => void> = []
  const goto = vi.fn((_url: string) => {
    if (!options.hangOnGoto) return Promise.resolve(null)
    return new Promise<null>((_resolve, reject) => {
      pending.push(reject)
    })
  })
  const abort = () => {
    for (const reject of pending.splice(0)) reject(new Error('context closed'))
  }
  const locator = vi.fn(() => {
    const value: FakeLocator = {
      first: () => value,
      innerText: async () => '',
      count: async () => 0,
      nth: () => value,
      boundingBox: async () => null,
      check: async () => {},
      click: async () => {},
      getAttribute: async () => '',
    }
    return value
  })
  const page = {
    goto,
    waitForTimeout: vi.fn(async () => {}),
    evaluate: vi.fn(async () => []),
    viewportSize: () => ({ width: 1366, height: 860 }),
    mouse: { move: vi.fn(async () => {}) },
    locator,
  }
  return { page, abort }
}

function createFakeBrowser(options: { hangOnGoto?: boolean } = {}) {
  const contexts: Array<{ close: ReturnType<typeof vi.fn> }> = []
  const close = vi.fn(async () => {})
  const browser = {
    newContext: vi.fn(async () => {
      const fake = createFakePage(options)
      const context = {
        newPage: vi.fn(async () => fake.page),
        close: vi.fn(async () => fake.abort()),
      }
      contexts.push({ close: context.close })
      return context
    }),
    close,
  }
  return { browser, contexts, close }
}

describe('engine money and outcome parsing', () => {
  it('parses dollar amounts with thousands separators and partial cents', () => {
    expect(parseMoney('Reward $1,234.56 credited')).toBe(1234.56)
    expect(parseMoney('You earned $12.5')).toBe(12.5)
    expect(parseMoney('$5')).toBe(5)
  })

  it('converts point balances to dollars', () => {
    expect(parseMoney('500 points')).toBe(5)
    expect(parseMoney('50 pts')).toBe(0.5)
  })

  it('returns zero when no reward is present', () => {
    expect(parseMoney('Survey complete')).toBe(0)
  })

  it('classifies completion, disqualification, and captcha pages', () => {
    expect(classifySurveyOutcome('Thank you for completing the survey.')).toBe('completed')
    expect(classifySurveyOutcome('Survey completed.')).toBe('completed')
    expect(classifySurveyOutcome('You are not eligible for this survey.')).toBe('disqualified')
    expect(classifySurveyOutcome('The study is no longer available.')).toBe('disqualified')
    expect(classifySurveyOutcome('What is your favorite color?', true)).toBe('captcha')
    expect(classifySurveyOutcome('What is your favorite color?')).toBeNull()
  })

  it('does not classify negative completion copy as a completed survey', () => {
    expect(classifySurveyOutcome('You have not completed the survey.')).toBeNull()
    expect(classifySurveyOutcome('The survey is not complete yet.')).toBeNull()
    expect(classifySurveyOutcome('Your reward has not been credited yet.')).toBeNull()
  })

  it('still accepts a completion page whose reward is pending credit', () => {
    expect(
      classifySurveyOutcome('Thank you for completing the survey. Your reward has not been credited yet.'),
    ).toBe('completed')
  })
})

describe('live cycle', () => {
  const dirs: string[] = []
  const originalTimeout = process.env.MOREIGGA_ADAPTER_TIMEOUT_MS

  beforeEach(() => {
    mocks.launch.mockReset()
    for (const platform of PLATFORMS) process.env[sessionEnvKey(platform.id)] = '{"cookies":[]}'
  })

  afterEach(() => {
    for (const platform of PLATFORMS) delete process.env[sessionEnvKey(platform.id)]
    if (originalTimeout === undefined) delete process.env.MOREIGGA_ADAPTER_TIMEOUT_MS
    else process.env.MOREIGGA_ADAPTER_TIMEOUT_MS = originalTimeout
    for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true })
  })

  function tempLedgerPath() {
    const dir = mkdtempSync(join(tmpdir(), 'moreigga-engine-'))
    dirs.push(dir)
    return join(dir, 'live-ledger.json')
  }

  it('counts only adapters with usable sessions and records missing sessions', async () => {
    const { browser } = createFakeBrowser()
    mocks.launch.mockResolvedValue(browser)
    process.env[sessionEnvKey('prolific')] = validState
    const path = tempLedgerPath()

    const summary = await runLiveCycle(['prolific', 'swagbucks'], emptyLiveLedger(), path)

    expect(summary).toMatchObject({ authenticated: 1, discovered: 0, surveys: 0, errors: 1 })
    expect(browser.newContext).toHaveBeenCalledTimes(1)
    const loaded = readLiveLedger(path)
    expect(
      loaded.events.some(
        (event) => event.platformId === 'swagbucks' && event.message.includes('no authenticated session'),
      ),
    ).toBe(true)
  })

  it('processes each platform adapter at most once per cycle', async () => {
    const { browser } = createFakeBrowser()
    mocks.launch.mockResolvedValue(browser)
    process.env[sessionEnvKey('prolific')] = validState

    const summary = await runLiveCycle(['prolific', 'prolific'], emptyLiveLedger(), tempLedgerPath())

    expect(summary).toMatchObject({ authenticated: 1, discovered: 0, surveys: 0, errors: 0 })
    expect(browser.newContext).toHaveBeenCalledTimes(1)
  })

  it('leaves the in-memory ledger untouched when persistence fails', async () => {
    const { browser, close } = createFakeBrowser()
    mocks.launch.mockResolvedValue(browser)
    const ledger = emptyLiveLedger()
    const path = `${tempLedgerPath()}.missing/ledger.json`

    await expect(runLiveCycle(['swagbucks'], ledger, path)).rejects.toThrow()

    expect(close).toHaveBeenCalled()
    expect(ledger.events).toEqual([])
    expect(ledger.platformMeta).toEqual({})
  })

  it('closes timed-out adapter contexts and records the timeout in the ledger', async () => {
    const { browser, contexts, close } = createFakeBrowser({ hangOnGoto: true })
    mocks.launch.mockResolvedValue(browser)
    process.env[sessionEnvKey('prolific')] = validState
    process.env.MOREIGGA_ADAPTER_TIMEOUT_MS = '25'
    const path = tempLedgerPath()

    const summary = await runLiveCycle(['prolific'], emptyLiveLedger(), path)

    expect(summary).toMatchObject({ authenticated: 1, errors: 1, surveys: 0 })
    expect(contexts).toHaveLength(1)
    expect(contexts[0].close).toHaveBeenCalled()
    expect(close).toHaveBeenCalled()
    const loaded = readLiveLedger(path)
    expect(loaded.events.some((event) => /timed out/i.test(event.message))).toBe(true)
  })
})
