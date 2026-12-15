import { checkConsistency, resolveTrap, type TrapAction, type TrapType } from './attention'
import { breakStraightLine, readingDwellMs } from './humanizer'
import { likertAnswer, OPEN_TEXT, SCREENER_MAP } from './persona'

export interface AnswerResult {
  answerIndex: number | null
  answerText: string | null
  isTrap: boolean
  trapType: TrapType
  action: TrapAction
  dwellMs: number
  source: 'trap' | 'consistency' | 'screener' | 'likert' | 'generic'
}

function tokens(text: string) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
}

export function matchOptionByAnswers(answers: string[], options: string[]): number {
  for (const answer of answers) {
    const wanted = tokens(answer)
    if (wanted.length === 0) continue
    const exact = options.findIndex((option) => tokens(option).join(' ') === wanted.join(' '))
    if (exact >= 0) return exact
  }
  for (const answer of answers) {
    const wanted = tokens(answer)
    if (wanted.length === 0) continue
    const idx = options.findIndex((option) => {
      const value = new Set(tokens(option))
      return wanted.every((token) => value.has(token))
    })
    if (idx >= 0) return idx
  }
  return -1
}

export function answerQuestion(
  questionText: string,
  options: string[],
  priorAnswers: Map<string, string>,
  questionIndex: number,
  totalQuestions: number,
): AnswerResult {
  const dwell = readingDwellMs(questionText, options.length)
  const trap = resolveTrap({ text: questionText, options })

  if (trap.isTrap && trap.action === 'select' && trap.answerIndex !== null) {
    return {
      answerIndex: trap.answerIndex,
      answerText: trap.answerText ?? options[trap.answerIndex],
      isTrap: true,
      trapType: trap.trapType,
      action: 'select',
      dwellMs: dwell,
      source: 'trap',
    }
  }

  if (trap.isTrap && trap.action === 'leaveBlank') {
    return {
      answerIndex: null,
      answerText: null,
      isTrap: true,
      trapType: trap.trapType,
      action: 'leaveBlank',
      dwellMs: dwell,
      source: 'trap',
    }
  }

  const consistency = checkConsistency(questionText, priorAnswers)
  if (consistency.isRepeat && consistency.priorAnswer) {
    const idx = matchOptionByAnswers([consistency.priorAnswer], options)
    if (idx >= 0) {
      return {
        answerIndex: idx,
        answerText: options[idx],
        isTrap: false,
        trapType: 'none',
        action: 'select',
        dwellMs: Math.round(dwell * 0.6),
        source: 'consistency',
      }
    }
  }

  for (const screener of SCREENER_MAP) {
    if (!screener.match.test(questionText)) continue
    const idx = matchOptionByAnswers(screener.answers, options)
    if (idx >= 0) {
      return {
        answerIndex: idx,
        answerText: options[idx],
        isTrap: false,
        trapType: 'none',
        action: 'select',
        dwellMs: dwell,
        source: 'screener',
      }
    }
  }

  if (
    options.length >= 4 &&
    options.length <= 7 &&
    /agree|disagree|satisfied|dissatisfied|likely|unlikely|important|familiar/i.test(options.join(' '))
  ) {
    const likert = likertAnswer(questionIndex, totalQuestions)
    const idx = Math.min(options.length - 1, Math.max(0, Math.round(((likert - 1) / 4) * (options.length - 1))))
    return {
      answerIndex: idx,
      answerText: options[idx],
      isTrap: false,
      trapType: 'none',
      action: 'select',
      dwellMs: dwell,
      source: 'likert',
    }
  }

  const idx = Math.floor(Math.random() * Math.min(options.length, 5))
  return {
    answerIndex: idx,
    answerText: options[idx],
    isTrap: false,
    trapType: 'none',
    action: 'select',
    dwellMs: dwell,
    source: 'generic',
  }
}

export function isPassedAttentionResponse(result: AnswerResult): boolean {
  return result.source === 'trap' && (result.action === 'select' || result.action === 'leaveBlank')
}

export function shouldFillOpenText(label: string): boolean {
  return resolveTrap({ text: label, options: [] }).action !== 'leaveBlank'
}

export function answerOpenText(questionText: string): string {
  const question = questionText.toLowerCase()
  const match = (pattern: RegExp, key: keyof typeof OPEN_TEXT) => (pattern.test(question) ? OPEN_TEXT[key] : null)
  return (
    match(/bank|checking|savings/, 'bank') ??
    match(/grocer|supermarket|costco|food shop/, 'grocery') ??
    match(/stream|netflix|tv|watch/, 'streaming') ??
    match(/product|purchase|buy|shop/, 'products') ??
    match(/travel|flight|hotel|trip|airline/, 'travel') ??
    match(/tech|device|phone|computer|gadget/, 'tech') ??
    match(/health|exercise|sleep|fitness/, 'health') ??
    match(/work|job|office|remote|commute/, 'work') ??
    match(/car|vehicle|drive|auto/, 'autos') ??
    OPEN_TEXT.generic
  )
}

export function processLikertBattery(answers: number[], scaleMax = 5): number[] {
  return breakStraightLine(answers, scaleMax)
}
