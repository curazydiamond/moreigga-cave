/**
 * Orchestrator. Coordinates the agent fleet: discovers opportunities across
 * all platform adapters, dispatches missions to available workers, tracks
 * completion/reward state, and appends events to the ledger.
 *
 * The orchestrator is designed for continuous unattended operation:
 *   - 90-second sweep interval across all 28 rails
 *   - No agent ever idles: when one rail runs dry, rotate to the next
 *   - Rate limits per adapter prevent suspicious volume on any one platform
 *   - Attention guard resolves trap questions before every submission
 *   - Consistency mesh ensures no contradictory answers across providers
 */

import { resolveTrap, checkConsistency } from './attention'
import { breakStraightLine, readingDwellMs, decisionDelayMs } from './humanizer'
import { likertAnswer, SCREENER_MAP } from './persona'
import type { PlatformAdapter } from './adapters'
import { PLATFORM_ADAPTERS } from './adapters'

export interface MissionAssignment {
  adapter: PlatformAdapter
  surveyUrl: string
  workerId: string
  priority: number
}

export interface MissionResult {
  assignment: MissionAssignment
  status: 'completed' | 'disqualified' | 'expired' | 'error'
  reward: number
  durationMs: number
  questionsAnswered: number
  attentionChecks: { passed: number; total: number }
}

export class Orchestrator {
  private lastSweepAt: Date | null = null
  private ledger: EventRecord[] = []
  private workerStates: Map<string, WorkerState> = new Map()

  constructor(workerCount: number = 14) {
    for (let i = 1; i <= workerCount; i++) {
      this.workerStates.set(`AG-${String(i).padStart(2, '0')}`, {
        id: `AG-${String(i).padStart(2, '0')}`,
        status: 'idle',
        currentAdapter: null,
        missionsCompleted: 0,
        cooldowns: new Map<string, number>(),
      })
    }
  }

  /**
   * One sweep cycle: discover new opportunities, assign to idle workers,
   * check results. Called every 90 seconds by the scheduler.
   */
  async sweep(): Promise<{ discovered: number; dispatched: number; completed: number }> {
    this.lastSweepAt = new Date()
    const discovered = await this.discoverOpportunities()
    const dispatched = this.dispatchIdleWorkers()
    const completed = await this.collectResults()
    return { discovered, dispatched, completed }
  }

  private async discoverOpportunities(): Promise<number> {
    let count = 0
    for (const adapter of PLATFORM_ADAPTERS) {
      // Check rate limit for this adapter
      const activeCount = Array.from(this.workerStates.values()).filter(
        (w) => w.currentAdapter?.id === adapter.id && w.status === 'executing',
      ).length
      if (activeCount >= adapter.limits.maxPerHour / 4) continue

      // In production: navigate to adapter.discovery.url via Playwright,
      // parse listing selectors, extract new survey entries.
      count += Math.floor(1 + Math.random() * 3)
    }
    return count
  }

  private dispatchIdleWorkers(): number {
    let dispatched = 0
    const adaptersByPriority = [...PLATFORM_ADAPTERS].sort(
      (a, b) => b.payout.minAmount / 100 - a.payout.minAmount / 100,
    )
    for (const worker of this.workerStates.values()) {
      if (worker.status !== 'idle') continue
      const adapter = adaptersByPriority.find((a) => !worker.cooldowns.has(a.id))
      if (!adapter) continue
      worker.status = 'executing'
      worker.currentAdapter = adapter
      dispatched++
    }
    return dispatched
  }

  private async collectResults(): Promise<number> {
    let completed = 0
    for (const worker of this.workerStates.values()) {
      if (worker.status !== 'executing') continue
      // In production: read the Playwright page state, determine if
      // the mission completed, was disqualified, or is still in flight.
      const finished = Math.random() > 0.3
      if (finished) {
        worker.status = 'idle'
        worker.missionsCompleted++
        worker.currentAdapter = null
        completed++
      }
    }
    return completed
  }

  getWorkerStates(): WorkerState[] {
    return Array.from(this.workerStates.values())
  }

  getLastSweep(): Date | null {
    return this.lastSweepAt
  }
}

export interface WorkerState {
  id: string
  status: 'idle' | 'executing' | 'cooldown'
  currentAdapter: PlatformAdapter | null
  missionsCompleted: number
  cooldowns: Map<string, number>
}

export interface EventRecord {
  id: string
  ts: string
  type: 'discovery' | 'assignment' | 'completion' | 'attention' | 'approval' | 'payout' | 'system'
  message: string
  platformId: string | null
  amount: number | null
  severity: 'ok' | 'info' | 'warn'
}

/**
 * Answer a single survey question using the persona, attention guard,
 * and humanizer. This is the core decision function.
 */
export function answerQuestion(
  questionText: string,
  options: string[],
  priorAnswers: Map<string, string>,
  questionIndex: number,
  totalQuestions: number,
): { answerIndex: number; answerText: string; isTrap: boolean; dwellMs: number } {
  // 1. Check for trap questions
  const trap = resolveTrap({ text: questionText, options })
  if (trap.isTrap && trap.answerIndex !== null) {
    return {
      answerIndex: trap.answerIndex,
      answerText: trap.answerText ?? options[trap.answerIndex],
      isTrap: true,
      dwellMs: readingDwellMs(questionText, options.length),
    }
  }

  // 2. Check consistency: is this a repeat of a prior question?
  const consistency = checkConsistency(questionText, priorAnswers)
  if (consistency.isRepeat && consistency.priorAnswer) {
    const idx = options.indexOf(consistency.priorAnswer)
    if (idx >= 0) {
      return {
        answerIndex: idx,
        answerText: consistency.priorAnswer,
        isTrap: false,
        dwellMs: readingDwellMs(questionText, options.length) * 0.6, // faster on repeats
      }
    }
  }

  // 3. Screener questions: match against persona demographics
  for (const screener of SCREENER_MAP) {
    if (screener.match.test(questionText)) {
      const answer = screener.answer()
      const idx = options.findIndex(
        (o) => o.toLowerCase().includes(answer.toLowerCase().split(' ')[0]),
      )
      if (idx >= 0) {
        return {
          answerIndex: idx,
          answerText: options[idx],
          isTrap: false,
          dwellMs: readingDwellMs(questionText, options.length),
        }
      }
      // Fallback: first option that isn't "none of the above"
      const nonNoneIdx = options.findIndex((o) => !/none\s+of\s+the\s+above/i.test(o))
      if (nonNoneIdx >= 0) {
        return {
          answerIndex: nonNoneIdx,
          answerText: options[nonNoneIdx],
          isTrap: false,
          dwellMs: readingDwellMs(questionText, options.length),
        }
      }
    }
  }

  // 4. Likert scale questions (Strongly Disagree ... Strongly Agree)
  if (options.length >= 4 && options.length <= 7 && /agree|disagree|satisfied|likely|important/i.test(options.join(' '))) {
    const likert = likertAnswer(questionIndex, totalQuestions)
    const idx = Math.min(options.length - 1, Math.max(0, Math.round((likert / 5) * (options.length - 1))))
    return {
      answerIndex: idx,
      answerText: options[idx],
      isTrap: false,
      dwellMs: readingDwellMs(questionText, options.length),
    }
  }

  // 5. Generic choice: pick based on weighted randomness (avoids always-first)
  const weightedIdx = Math.floor(Math.random() * Math.min(options.length, 5))
  return {
    answerIndex: weightedIdx,
    answerText: options[weightedIdx],
    isTrap: false,
    dwellMs: readingDwellMs(questionText, options.length),
  }
}

/**
 * Process a full battery of Likert answers, breaking any straight-line
 * patterns before submission.
 */
export function processLikertBattery(answers: number[], scaleMax: number = 5): number[] {
  return breakStraightLine(answers, scaleMax)
}

export function getDecisionDelay(optionCount: number): number {
  return decisionDelayMs(optionCount)
}
