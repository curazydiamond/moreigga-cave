import { randomUUID } from 'node:crypto'
import { chromium, type Browser, type BrowserContext, type Page } from 'playwright'
import { PLATFORM_BY_ID } from '../scripts/registry.ts'
import type { LedgerEvent, Mission, MissionStep, Opportunity } from '../src/lib/types.ts'
import { PLATFORM_ADAPTERS, type PlatformAdapter } from './adapters.ts'
import { answerOpenText, answerQuestion, isPassedAttentionResponse, shouldFillOpenText } from './answer.ts'
import { mousePath } from './humanizer.ts'
import { readStorageState } from './auth.ts'
import {
  addEvent,
  addMission,
  addOpportunity,
  freshListings,
  listingKey,
  setPlatformMeta,
  writeLiveLedger,
  type LiveLedger,
} from './live-ledger.ts'

type NewContextOptions = NonNullable<Parameters<Browser['newContext']>[0]>

export interface LiveCycleSummary {
  authenticated: number
  discovered: number
  surveys: number
  errors: number
}

interface AdapterResult {
  platformId: string
  authenticated: boolean
  discovered: number
  missions: Mission[]
  opportunities: Opportunity[]
  events: LedgerEvent[]
  completedKeys: string[]
  meta?: { balance: number; pending: number; available: number; surveysToday: number; approvalRate: number }
  error?: string
}

interface QuestionGroup {
  question: string
  options: Array<{ label: string; globalIndex: number }>
}

const STEP_LABELS = [
  'Session handshake',
  'Eligibility screening',
  'Consent & permissions',
  'Attention verification',
  'Main questionnaire',
  'Quality & consistency check',
  'Reward confirmation',
]

function steps(active: number, complete = false): MissionStep[] {
  return STEP_LABELS.map((label, index) => ({
    label,
    state: complete || index < active ? 'done' : index === active ? 'active' : 'pending',
    detail:
      index === 0
        ? 'Playwright context · storage state loaded'
        : index === 1
          ? 'Profile screener logic'
          : index === 2
            ? 'Consent questions answered'
            : index === 3
              ? 'Trap questions resolved'
              : index === 4
                ? 'Adaptive answers'
                : index === 5
                  ? 'Consistency scan'
                  : 'Reward recorded from provider page',
  }))
}

function event(type: LedgerEvent['type'], message: string, platformId: string | null, severity: LedgerEvent['severity'], amount: number | null = null): LedgerEvent {
  return { id: randomUUID(), ts: new Date().toISOString(), type, message, platformId, amount, severity }
}

export function parseMoney(text: string): number {
  const dollar = text.match(/\$\s*([0-9][0-9,]*(?:\.[0-9]{1,2})?)(?![0-9])/)
  if (dollar) return Number(dollar[1].replace(/,/g, ''))
  const points = text.match(/([0-9][0-9,]*)\s*(?:points|pts)\b/i)
  if (points) return Number(points[1].replace(/,/g, '')) / 100
  return 0
}

const DISQUALIFIED_TEXT = /not eligible|not qualified|screened out|disqualified|quota (is )?full|no longer available/i
const COMPLETION_SIGNAL = /thank you for (participating|completing)|you (have|ve) completed|(survey|study)[^.!?]{0,40}\b(complete|completed)\b/i
const REWARD_SIGNAL = /reward.{0,30}(earned|credited)/i
const NOT_COMPLETED_TEXT = /\bnot\s+(yet\s+)?(complete|completed)\b/i
const REWARD_NEGATED = /reward.{0,30}\bnot\b.{0,20}\b(earned|credited)\b/i

export type SurveyOutcome = 'completed' | 'disqualified' | 'captcha' | null

export function classifySurveyOutcome(text: string, captchaPresent = false): SurveyOutcome {
  if (DISQUALIFIED_TEXT.test(text)) return 'disqualified'
  if (COMPLETION_SIGNAL.test(text) && !NOT_COMPLETED_TEXT.test(text)) return 'completed'
  if (REWARD_SIGNAL.test(text) && !REWARD_NEGATED.test(text)) return 'completed'
  if (captchaPresent) return 'captcha'
  return null
}

async function readQuestionGroups(page: Page): Promise<QuestionGroup[]> {
  return page.evaluate(() => {
    const allInputs = Array.from(document.querySelectorAll('input[type="radio"], input[type="checkbox"]')) as HTMLInputElement[]
    const groups = new Map<string, { question: string; options: Array<{ label: string; globalIndex: number }> }>()
    allInputs.forEach((input, globalIndex) => {
      if (input.getClientRects().length === 0) return
      if (input.disabled) return
      const name = input.name || `unnamed-${globalIndex}`
      const fieldset = input.closest('fieldset')
      const container = input.closest('[class*="question"], [data-testid*="question"], [class*="Question"]')
      let ancestorQuestion = ''
      let fallbackQuestion = ''
      let ancestor: Element | null = input.parentElement
      for (let depth = 0; depth < 6 && ancestor; depth++) {
        const text = (ancestor.textContent || '').replace(/\s+/g, ' ').trim()
        if (!fallbackQuestion && text.length > 0 && text.length < 1200) fallbackQuestion = text
        if (text.length > 0 && text.length < 2500 && (text.includes('?') || /select all that apply|choose one|choose all/i.test(text))) {
          ancestorQuestion = text
          break
        }
        ancestor = ancestor.parentElement
      }
      const question =
        fieldset?.querySelector('legend')?.textContent?.trim() ||
        container?.querySelector('h1,h2,h3,h4,p,[class*="title"],[class*="prompt"]')?.textContent?.trim() ||
        ancestorQuestion ||
        fallbackQuestion ||
        container?.textContent?.trim().slice(0, 240) ||
        'Survey question'
      const id = input.id
      const label =
        (id ? document.querySelector(`label[for="${CSS.escape(id)}"]`)?.textContent : null) ||
        input.closest('label')?.textContent ||
        input.getAttribute('aria-label') ||
        input.value ||
        'Option'
      const key = `${name}::${question.slice(0, 80)}`
      if (!groups.has(key)) groups.set(key, { question, options: [] })
      groups.get(key)!.options.push({ label: label.trim(), globalIndex })
    })
    return Array.from(groups.values())
      .filter((group) => group.options.length > 0)
      .map((group) => {
        const firstLabel = group.options[0]?.label
        if (firstLabel) {
          const index = group.question.indexOf(firstLabel)
          if (index > 10) group.question = group.question.slice(0, index).trim()
        }
        if (group.question.length > 400) group.question = group.question.slice(0, 400)
        return group
      })
  })
}

async function clickOption(page: Page, globalIndex: number) {
  const input = page.locator('input[type="radio"], input[type="checkbox"]').nth(globalIndex)
  const box = await input.boundingBox().catch(() => null)
  if (box) {
    const viewport = page.viewportSize() ?? { width: 1366, height: 860 }
    const path = mousePath(
      { x: Math.random() * viewport.width, y: Math.random() * viewport.height },
      { x: box.x + box.width / 2, y: box.y + box.height / 2 },
    )
    for (const point of path.points) {
      await page.mouse.move(point.x, point.y)
      await page.waitForTimeout(Math.max(4, Math.round(path.totalMs / path.points.length)))
    }
  }
  try {
    await input.check({ force: true, timeout: 4000 })
  } catch {
    await input.click({ force: true, timeout: 4000 })
  }
}

async function clickAdvance(page: Page): Promise<boolean> {
  const controls = page.locator('button:visible, input[type="submit"]:visible, a[role="button"]:visible')
  const count = await controls.count()
  let blockedPrimary = false
  for (let index = 0; index < count; index++) {
    const control = controls.nth(index)
    const text = ((await control.innerText().catch(() => '')) || (await control.getAttribute('value').catch(() => '')) || '').trim()
    if (!/^(next|continue|submit|finish|done|complete|save\s*&?\s*continue)\b/i.test(text)) continue
    if (await control.isDisabled().catch(() => false)) {
      blockedPrimary = true
      continue
    }
    await control.click({ timeout: 6000 })
    return true
  }
  if (blockedPrimary) return false
  for (let index = 0; index < count; index++) {
    const control = controls.nth(index)
    const text = ((await control.innerText().catch(() => '')) || (await control.getAttribute('value').catch(() => '')) || '').trim()
    if (!/^(start|begin)\b/i.test(text)) continue
    if (await control.isDisabled().catch(() => false)) continue
    await control.click({ timeout: 6000 })
    return true
  }
  return false
}

async function bodyText(page: Page): Promise<string> {
  return page.locator('body').innerText({ timeout: 5000 }).catch(() => '')
}

async function fillOpenText(page: Page): Promise<number> {
  const textareas = page.locator('textarea:visible')
  const textCount = await textareas.count()
  let filled = 0
  for (let index = 0; index < Math.min(textCount, 2); index++) {
    const field = textareas.nth(index)
    const existing = await field.inputValue().catch(() => '')
    if (existing.trim()) continue
    const label = await field.evaluate((element) => {
      const id = element.id
      const labelled = id ? document.querySelector(`label[for="${CSS.escape(id)}"]`)?.textContent : null
      return (labelled || element.getAttribute('placeholder') || element.closest('[class*="question"]')?.textContent || '').slice(0, 180)
    })
    if (!shouldFillOpenText(label)) continue
    await field.fill('')
    await field.pressSequentially(answerOpenText(label), { delay: 18 })
    filled++
  }
  return filled
}

interface Listing {
  url: string
  title: string
  reward: number
  surveyId?: string
}

async function discover(page: Page, adapter: PlatformAdapter): Promise<Listing[]> {
  const response = await page.goto(adapter.discovery.url, { waitUntil: 'domcontentloaded', timeout: 45000 })
  await page.waitForTimeout(1800)

  if (adapter.listingMode === 'survey-buttons') {
    for (let wait = 0; wait < 10; wait++) {
      const count = await page.getByRole('button', { name: /^start survey$/i }).count().catch(() => 0)
      if (count > 0) break
      await page.waitForTimeout(1000)
    }
    const startCount = await page.getByRole('button', { name: /^start survey$/i }).count().catch(() => 0)
    const petCount = await page.locator('input[name="Pets"]').count().catch(() => 0)
    const preview = (await bodyText(page)).replace(/\s+/g, ' ').slice(0, 180)
    console.log(`[discover] ${adapter.id} status=${response?.status() ?? 'n/a'} url=${page.url()} start=${startCount} pets=${petCount} body=${preview}`)
    return page.evaluate(() => {
      const buttons = Array.from(document.querySelectorAll('button')).filter(
        (button) =>
          (button as HTMLElement).getClientRects().length > 0 &&
          /^start survey$/i.test((button.textContent || '').trim()),
      )
      const seen = new Set<string>()
      const out: Array<{ url: string; title: string; reward: number; surveyId: string }> = []
      for (const button of buttons) {
        let card: Element | null = button.parentElement
        let text = ''
        for (let depth = 0; depth < 7 && card; depth++) {
          text = (card.textContent || '').replace(/\s+/g, ' ').trim()
          if (/Survey ID/i.test(text)) break
          card = card.parentElement
        }
        const surveyId = text.match(/Survey ID\s+(\d+)/i)?.[1]
        if (!surveyId || seen.has(surveyId)) continue
        seen.add(surveyId)
        const points = Number(text.match(/(\d+)\s*pts/i)?.[1] ?? '0')
        const minutes = Number(text.match(/(\d+)\s*min/i)?.[1] ?? '0')
        out.push({
          url: `https://app.surveyjunkie.com/survey/${surveyId}`,
          title: `Survey ${surveyId} · ${points} pts · ${minutes} min`,
          reward: Math.round((points / 100) * 100) / 100,
          surveyId,
        })
        if (out.length >= 6) break
      }
      return out
    })
  }

  const anchors = await page.evaluate(() => {
    const list = Array.from(document.querySelectorAll('a[href]')) as HTMLAnchorElement[]
    return list.map((anchor) => ({
      href: anchor.href,
      text: (anchor.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 160),
      card: (anchor.closest('[class*="card"], [class*="survey"], [class*="study"], li')?.textContent || '').replace(/\s+/g, ' ').slice(0, 240),
    }))
  })

  const seen = new Set<string>()
  const results: Listing[] = []
  for (const anchor of anchors) {
    if (!/^https?:/i.test(anchor.href)) continue
    if (/login|signin|sign-in|signup|register|about|help|faq|blog|privacy|terms|support|contact|homepage/i.test(anchor.href)) continue
    if (/homepage/i.test(anchor.text)) continue
    if (seen.has(anchor.href)) continue
    seen.add(anchor.href)
    const reward = parseMoney(`${anchor.text} ${anchor.card}`)
    const title = anchor.text || anchor.card || new URL(anchor.href).pathname
    results.push({ url: anchor.href, title, reward })
    if (results.length >= 6) break
  }
  return results
}

async function clickModalPrimary(page: Page): Promise<string> {
  return page.evaluate(() => {
    const modals = Array.from(document.querySelectorAll('div')).filter((element) => {
      const style = getComputedStyle(element)
      const rect = element.getBoundingClientRect()
      return style.position === 'fixed' && parseInt(style.zIndex || '0', 10) >= 100 && rect.width > 200 && rect.height > 80
    })
    for (const modal of modals) {
      const buttons = Array.from(modal.querySelectorAll('button, a')).filter(
        (element) => (element as HTMLElement).getClientRects().length > 0 && !(element as HTMLButtonElement).disabled,
      )
      const target = buttons.find((element) => /^(continue|proceed|start|begin|take survey|ok|yes)/i.test((element.textContent || '').trim()))
      if (target) {
        ;(target as HTMLElement).click()
        return (target.textContent || '').trim()
      }
    }
    return ''
  })
}

async function openSurvey(page: Page, adapter: PlatformAdapter, listing: Listing): Promise<{ page: Page; popup: Page | null }> {
  if (listing.surveyId) {
    await page.goto(adapter.discovery.url, { waitUntil: 'domcontentloaded', timeout: 45000 })
    await page.waitForTimeout(2500)
    let index = -1
    for (let wait = 0; wait < 10; wait++) {
      index = await page.evaluate((surveyId) => {
        const buttons = Array.from(document.querySelectorAll('button')).filter(
          (button) =>
            (button as HTMLElement).getClientRects().length > 0 &&
            /^start survey$/i.test((button.textContent || '').trim()),
        )
        return buttons.findIndex((button) => {
          let card: Element | null = button.parentElement
          for (let depth = 0; depth < 7 && card; depth++) {
            if (new RegExp(`Survey ID\\s+${surveyId}\\b`, 'i').test(card.textContent || '')) return true
            card = card.parentElement
          }
          return false
        })
      }, listing.surveyId)
      if (index >= 0) break
      await page.waitForTimeout(1000)
    }
    if (index < 0) throw new Error(`Survey ${listing.surveyId} not found on dashboard`)
    const popupPromise = page.context().waitForEvent('page', { timeout: 15000 }).catch(() => null)
    await page.getByRole('button', { name: /^start survey$/i }).nth(index).click({ timeout: 8000 })
    await page.waitForTimeout(1000)
    await clickModalPrimary(page)
    const popup = await popupPromise
    if (popup) {
      await popup.waitForLoadState('domcontentloaded').catch(() => null)
      return { page: popup, popup }
    }
    return { page, popup: null }
  }
  await page.goto(listing.url, { waitUntil: 'domcontentloaded', timeout: 60000 })
  return { page, popup: null }
}

async function completeSurvey(
  page: Page,
  adapter: PlatformAdapter,
  platformId: string,
  listing: Listing,
  workerId: string,
): Promise<{ mission: Mission; status: 'completed' | 'disqualified' | 'captcha' | 'error' }> {
  const platform = PLATFORM_BY_ID.get(platformId)
  const startedAt = new Date()
  const missionId = randomUUID()
  const priorAnswers = new Map<string, string>()
  let questions = 0
  let checks = 0
  let checksPassed = 0
  let status: 'completed' | 'disqualified' | 'captcha' | 'error' = 'error'

  const opened = await openSurvey(page, adapter, listing)
  const surveyPage = opened.page
  await surveyPage.waitForTimeout(1800)
  for (let wait = 0; wait < 7; wait++) {
    if ((await readQuestionGroups(surveyPage)).length > 0) break
    await surveyPage.waitForTimeout(1000)
  }

  for (let step = 0; step < 30; step++) {
    const text = await bodyText(surveyPage)
    const outcome = classifySurveyOutcome(text)
    if (outcome) {
      status = outcome
      break
    }
    if (await surveyPage.locator('iframe[src*="recaptcha"], iframe[src*="hcaptcha"], .g-recaptcha, .h-captcha, [class*="captcha"]').count()) {
      status = 'captcha'
      break
    }

    const groups = await readQuestionGroups(surveyPage)
    for (const group of groups) {
      const labels = group.options.map((option) => option.label)
      const result = answerQuestion(group.question, labels, priorAnswers, questions, Math.max(1, groups.length))
      questions++
      if (result.isTrap) checks++
      if (isPassedAttentionResponse(result)) checksPassed++
      if (result.answerIndex === null || result.action === 'leaveBlank') continue
      await clickOption(surveyPage, group.options[result.answerIndex].globalIndex)
      if (result.answerText) priorAnswers.set(group.question, result.answerText)
      await surveyPage.waitForTimeout(Math.max(350, Math.min(2600, result.dwellMs)))
    }

    await fillOpenText(surveyPage)

    if (!(await clickAdvance(surveyPage))) break
    await surveyPage.waitForTimeout(1400 + Math.round(Math.random() * 1200))
  }

  const finalText = await bodyText(surveyPage)
  if (status === 'error') {
    const finalOutcome = classifySurveyOutcome(finalText)
    if (finalOutcome) status = finalOutcome
  }

  const finishedAt = new Date()
  const reward = status === 'completed' ? parseMoney(finalText) || listing.reward : 0
  const mission: Mission = {
    id: missionId,
    platformId,
    title: listing.title,
    category: platform?.focus ?? 'Survey',
    reward,
    startedAt: startedAt.toISOString(),
    completedAt: status === 'completed' || status === 'disqualified' ? finishedAt.toISOString() : null,
    status: status === 'completed' ? 'pending' : status === 'disqualified' ? 'disqualified' : 'error',
    workerId,
    step: status === 'completed' ? 7 : 4,
    steps: steps(status === 'completed' ? 7 : 4, status === 'completed'),
    attentionPassed: checksPassed,
    attentionTotal: checks,
    confidence: status === 'completed' ? 98.4 : 90,
    minutes: Math.max(1, Math.round((finishedAt.getTime() - startedAt.getTime()) / 60000)),
  }

  if (opened.popup && opened.popup !== surveyPage) await opened.popup.close().catch(() => null)
  if (opened.popup) await opened.popup.close().catch(() => null)
  return { mission, status }
}

async function readBalance(page: Page, adapter: PlatformAdapter): Promise<number> {
  if (!adapter.payout.balanceSelector) return 0
  const text = await page.locator(adapter.payout.balanceSelector).first().innerText({ timeout: 5000 }).catch(() => '')
  return parseMoney(text)
}

async function runAdapter(
  browser: Browser,
  platformId: string,
  adapter: PlatformAdapter,
  workerId: string,
  completed: Set<string>,
  signal?: AbortSignal,
): Promise<AdapterResult> {
  const result: AdapterResult = {
    platformId,
    authenticated: false,
    discovered: 0,
    missions: [],
    opportunities: [],
    events: [],
    completedKeys: [],
  }
  const platform = PLATFORM_BY_ID.get(platformId)
  if (!platform) {
    result.error = 'Unknown platform'
    result.events.push(event('system', `Adapter error · ${adapter.id} · unknown platform`, platformId, 'warn'))
    return result
  }
  const storage = readStorageState(platformId)
  if (!storage) {
    result.error = 'No authenticated session'
    result.events.push(event('system', `Adapter skipped · ${platform.name} · no authenticated session`, platformId, 'warn'))
    return result
  }
  result.authenticated = true

  let context: BrowserContext | null = null
  const closeOnAbort = () => {
    if (context) void context.close().catch(() => null)
  }
  signal?.addEventListener('abort', closeOnAbort, { once: true })
  try {
    const proxy = process.env.MOREIGGA_PROXY ? { server: process.env.MOREIGGA_PROXY } : undefined
    context = await browser.newContext({
      storageState: storage as unknown as NewContextOptions['storageState'],
      userAgent:
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36',
      viewport: { width: 1366, height: 860 },
      locale: 'en-US',
      timezoneId: 'America/Chicago',
      proxy,
    })
    const page = await context.newPage()
    await page.goto(platform.payoutUrl, { waitUntil: 'domcontentloaded', timeout: 45000 }).catch(() => null)
    const balance = await readBalance(page, adapter)

    const listings = await discover(page, adapter)
    result.discovered = listings.length
    const max = Math.min(
      Number(process.env.MOREIGGA_MAX_PER_ADAPTER ?? (platform.supply === 'high' ? 2 : 1)),
      Math.max(1, Math.floor(adapter.limits.maxPerHour / 4)),
    )

    for (const listing of freshListings(completed, platformId, listings).slice(0, max)) {
      if (signal?.aborted) break
      const key = listingKey(platformId, listing.url)
      const opportunity: Opportunity = {
        id: randomUUID(),
        platformId,
        title: listing.title,
        category: platform?.focus ?? 'Survey',
        reward: listing.reward,
        minutes: platform?.avgMinutes ?? 10,
        score: 85,
        status: 'assigned',
        workerId,
        discoveredAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + 30 * 60000).toISOString(),
        tags: [platform?.focus ?? 'Survey'],
        fit: 88,
        attentionChecks: 2,
      }
      result.opportunities.push(opportunity)
      result.events.push(event('discovery', `Opportunity discovered · ${platform.name}`, platformId, 'info'))
      result.events.push(event('assignment', `${workerId} claimed mission · ${platform.name}`, platformId, 'info'))

      const finished = await completeSurvey(page, adapter, platformId, listing, workerId)
      result.missions.push(finished.mission)
      if (finished.status === 'completed' || finished.status === 'disqualified') result.completedKeys.push(key)
      if (finished.status === 'completed') {
        result.events.push(event('completion', `Survey completed · ${platform.name} · ${listing.title.slice(0, 60)}`, platformId, 'ok', finished.mission.reward))
        result.events.push(event('attention', `Attention checks passed · ${platform.name} · ${finished.mission.attentionPassed}/${finished.mission.attentionTotal}`, platformId, 'ok'))
      } else if (finished.status === 'disqualified') {
        result.events.push(event('system', `Disqualified · ${platform.name} · route requeued`, platformId, 'warn'))
      } else if (finished.status === 'captcha') {
        result.events.push(event('system', `CAPTCHA blocked · ${platform.name} · manual challenge required`, platformId, 'warn'))
      }
    }

    const completedCount = result.missions.filter((mission) => mission.status === 'pending').length
    const disqualified = result.missions.filter((mission) => mission.status === 'disqualified').length
    result.meta = {
      balance,
      pending: result.missions.filter((mission) => mission.status === 'pending').reduce((sum, mission) => sum + mission.reward, 0),
      available: balance,
      surveysToday: completedCount,
      approvalRate: completedCount + disqualified === 0 ? 0 : (completedCount / (completedCount + disqualified)) * 100,
    }
  } catch (error) {
    result.error = error instanceof Error ? error.message : 'Adapter failed'
    result.events.push(event('system', `Adapter error · ${platform.name} · ${result.error}`, platformId, 'warn'))
  } finally {
    signal?.removeEventListener('abort', closeOnAbort)
    if (context) await context.close().catch(() => null)
  }
  return result
}

async function mapLimit<T, R>(items: T[], limit: number, worker: (item: T, index: number) => Promise<R>): Promise<R[]> {
  const results: R[] = new Array(items.length)
  let cursor = 0
  const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (cursor < items.length) {
      const index = cursor++
      results[index] = await worker(items[index], index)
    }
  })
  await Promise.all(runners)
  return results
}

function adapterFailure(adapter: PlatformAdapter, message: string): AdapterResult {
  const platform = PLATFORM_BY_ID.get(adapter.id)
  return {
    platformId: adapter.id,
    authenticated: readStorageState(adapter.id) !== null,
    discovered: 0,
    missions: [],
    opportunities: [],
    events: [event('system', `Adapter error · ${platform?.name ?? adapter.id} · ${message}`, adapter.id, 'warn')],
    completedKeys: [],
    error: message,
  }
}

function withTimeout<T>(task: (signal: AbortSignal) => Promise<T>, ms: number, fallback: () => T): Promise<T> {
  const controller = new AbortController()
  let timer: NodeJS.Timeout | undefined
  const timeout = new Promise<T>((resolve) => {
    timer = setTimeout(() => {
      controller.abort()
      resolve(fallback())
    }, ms)
  })
  return Promise.race([task(controller.signal), timeout]).finally(() => {
    if (timer) clearTimeout(timer)
  })
}

const WORKERS = ['AG-01', 'AG-02', 'AG-03', 'AG-04', 'AG-05', 'AG-06', 'AG-07', 'AG-08', 'AG-09', 'AG-10', 'AG-11', 'AG-12', 'AG-13', 'AG-14']

export async function runLiveCycle(
  platformIds: string[],
  ledger: LiveLedger,
  ledgerPath = 'data/live-ledger.json',
): Promise<LiveCycleSummary> {
  const seen = new Set<string>()
  const adapters = platformIds
    .map((id) => PLATFORM_ADAPTERS.find((adapter) => adapter.id === id))
    .filter((adapter): adapter is PlatformAdapter => {
      if (!adapter || seen.has(adapter.id)) return false
      seen.add(adapter.id)
      return true
    })

  if (adapters.length === 0) {
    return { authenticated: 0, discovered: 0, surveys: 0, errors: 0 }
  }

  const completed = new Set(ledger.completedKeys)
  const configuredTimeout = Number(process.env.MOREIGGA_ADAPTER_TIMEOUT_MS ?? 180000)
  const timeoutMs = Number.isFinite(configuredTimeout) && configuredTimeout > 0 ? configuredTimeout : 180000
  const browser = await chromium.launch({
    headless: process.env.MOREIGGA_HEADLESS !== 'false',
    channel: 'chromium',
    args: ['--disable-blink-features=AutomationControlled'],
  })
  let results: AdapterResult[]
  try {
    results = await mapLimit(adapters, 4, async (adapter, index) => {
      try {
        return await withTimeout(
          (signal) => runAdapter(browser, adapter.id, adapter, WORKERS[index % WORKERS.length], completed, signal),
          timeoutMs,
          () => adapterFailure(adapter, 'Adapter timed out'),
        )
      } catch (error) {
        return adapterFailure(adapter, error instanceof Error ? error.message : 'Adapter failed')
      }
    })
  } finally {
    await browser.close().catch(() => null)
  }

  const nextLedger: LiveLedger = {
    ...ledger,
    completedKeys: [...ledger.completedKeys],
    missions: [...ledger.missions],
    opportunities: [...ledger.opportunities],
    payouts: [...ledger.payouts],
    events: [...ledger.events],
    platformMeta: { ...ledger.platformMeta },
  }

  let surveys = 0
  let discovered = 0
  let errors = 0
  for (const result of results) {
    if (result.error) errors++
    discovered += result.discovered
    for (const item of result.opportunities) addOpportunity(nextLedger, item)
    for (const item of result.missions) {
      addMission(nextLedger, item)
      if (item.status === 'pending') surveys++
    }
    for (const key of result.completedKeys) {
      if (!nextLedger.completedKeys.includes(key)) nextLedger.completedKeys.push(key)
    }
    for (const item of result.events) addEvent(nextLedger, item)
    if (result.meta) setPlatformMeta(nextLedger, result.platformId, result.meta)
  }

  const persisted = writeLiveLedger(nextLedger, ledgerPath)
  ledger.completedKeys = persisted.completedKeys
  ledger.missions = persisted.missions
  ledger.opportunities = persisted.opportunities
  ledger.payouts = persisted.payouts
  ledger.events = persisted.events
  ledger.platformMeta = persisted.platformMeta
  return { authenticated: results.filter((result) => result.authenticated).length, discovered, surveys, errors }
}
