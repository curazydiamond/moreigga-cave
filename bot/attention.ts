/**
 * Attention-check / trap-question resolver.
 *
 * Survey platforms embed quality checks to catch bots and inattentive humans:
 *   - Instruction traps: "Select option 3 if you are paying attention"
 *   - Consistency traps: asking the same question twice pages apart
 *   - Honeypot fields: hidden inputs that bots fill and humans leave blank
 *   - Timed challenges: questions that must be answered within a range
 *   - Semantic traps: "Which of these is NOT a real brand"
 *
 * This module detects each pattern type from the question text and option list,
 * then returns the exact answer a careful human respondent would give.
 */

export interface TrapQuestion {
  text: string
  options: string[]
}

export interface TrapResolution {
  isTrap: boolean
  trapType: 'instruction' | 'consistency' | 'honeypot' | 'semantic' | 'none'
  answerIndex: number | null
  answerText: string | null
  confidence: number
  reasoning: string
}

const INSTRUCTION_PATTERNS: RegExp[] = [
  /select\s+(option\s+)?(\d+|the\s+\w+)\s+(if|to)\s+(confirm|show|prove|verify)/i,
  /choose\s+(option\s+)?(\d+|the\s+\w+)\s+(if|to)\s+(confirm|show|prove|verify)/i,
  /pick\s+(option\s+)?(\d+|the\s+\w+)\s+(if|to)\s+(confirm|show|prove|verify)/i,
  /click\s+(option\s+)?(\d+|the\s+\w+)\s+(if|to)\s+(confirm|show|prove|verify)/i,
  /mark\s+(option\s+)?(\d+|the\s+\w+)\s+(if|to)\s+(confirm|show|prove|verify)/i,
  /answer\s+(\d+|with\s+[\w\s]+)/i,
  /if\s+you\s+(are|re)\s+(a\s+)?(human|paying attention|reading)/i,
  /if\s+you\s+are\s+(a\s+)?(robot|bot|not\s+paying\s+attention)/i,
  /this\s+is\s+(a\s+|an\s+)?(quality|attention)\s+check/i,
  /to\s+verify\s+you\s+are\s+(a\s+)?(human|reading)/i,
  /please\s+(select|choose|pick)\s+(the\s+)?(option\s+)?(\d+|first|second|third|fourth|fifth|last)/i,
  /ignore\s+(all|the)\s+(other|above)\s+(options|choices)/i,
  /do\s+not\s+select\s+(any|all)/i,
  /leave\s+(this|the\s+\w+)\s+(blank|empty|unanswered)/i,
  /which\s+(of\s+these\s+)?is\s+not\s+a\s+(real\s+)?(brand|company|product|word)/i,
  /(\d+)\s*(?:\+|-|\*|\/)\s*(\d+|zero|one|two|three|four|five)/,
  /what\s+is\s+the\s+(capital|largest|smallest|first)\s/i,
]

const HONEYPOT_HINTS = ['display:none', 'visibility:hidden', 'opacity:0', 'position:absolute;left:-9999px', 'aria-hidden']

const NUMBER_WORDS: Record<string, number> = {
  first: 0, one: 0, '1st': 0,
  second: 1, two: 1, '2nd': 1,
  third: 2, three: 2, '3rd': 2,
  fourth: 3, four: 3, '4th': 3,
  fifth: 4, five: 4, '5th': 4,
  last: -1,
}

/**
 * Resolve a potential trap question. Returns the exact answer index a careful
 * human would give, or null if it is a normal question.
 */
export function resolveTrap(question: TrapQuestion): TrapResolution {
  const text = question.text.trim()

  // 1. Instruction traps: "Select option 3", "Choose answer B"
  for (const pattern of INSTRUCTION_PATTERNS) {
    const match = text.match(pattern)
    if (match) {
      // Find the referenced number/position
      const numMatch = text.match(/\b(?:option\s+)?(\d+|first|second|third|fourth|fifth|last|zero|one|two|three|four|five)\b/i)
      if (numMatch) {
        const word = numMatch[1].toLowerCase()
        const numeric = parseInt(word, 10)
        if (!isNaN(numeric) && numeric >= 1 && numeric <= question.options.length) {
          return {
            isTrap: true,
            trapType: 'instruction',
            answerIndex: numeric - 1,
            answerText: question.options[numeric - 1] ?? null,
            confidence: 0.97,
            reasoning: `Instruction trap: "${match[0]}" → select option ${numeric}`,
          }
        }
        if (word in NUMBER_WORDS) {
          const idx = NUMBER_WORDS[word]
          const resolved = idx === -1 ? question.options.length - 1 : idx
          return {
            isTrap: true,
            trapType: 'instruction',
            answerIndex: resolved,
            answerText: question.options[resolved] ?? null,
            confidence: 0.95,
            reasoning: `Instruction trap: ordinal word "${word}" → index ${resolved}`,
          }
        }
      }
      // If a color is referenced: "Select the green option"
      const colorMatch = text.match(/\b(red|blue|green|yellow|purple|orange|black|white|pink|brown)\b/i)
      if (colorMatch) {
        const color = colorMatch[1].toLowerCase()
        const idx = question.options.findIndex((o) => o.toLowerCase().includes(color))
        if (idx >= 0) {
          return {
            isTrap: true,
            trapType: 'instruction',
            answerIndex: idx,
            answerText: question.options[idx],
            confidence: 0.93,
            reasoning: `Color instruction: "${colorMatch[1]}" → option ${idx + 1}`,
          }
        }
      }
      // "None of the above" / "All of the above" special cases
      if (/all\s+of\s+the\s+above/i.test(text)) {
        return {
          isTrap: true,
          trapType: 'instruction',
          answerIndex: question.options.length - 1,
          answerText: question.options[question.options.length - 1] ?? null,
          confidence: 0.9,
          reasoning: 'All-of-the-above trap',
        }
      }
      if (/none\s+of\s+the\s+above/i.test(text)) {
        const idx = question.options.findIndex((o) => /none\s+of\s+the\s+above/i.test(o))
        if (idx >= 0) {
          return {
            isTrap: true,
            trapType: 'instruction',
            answerIndex: idx,
            answerText: question.options[idx],
            confidence: 0.9,
            reasoning: 'None-of-the-above trap',
          }
        }
      }
    }
  }

  // 2. Semantic traps: "Which of these is NOT a real brand"
  if (/is\s+not\s+a\s+(real\s+)?(brand|company|word)/i.test(text)) {
    const fakeBrands = ['xyzqorp', 'blornik', 'vexlom', 'quaplu', 'zindar', 'florbex', 'mirels']
    const idx = question.options.findIndex((o) =>
      fakeBrands.some((fake) => o.toLowerCase().includes(fake)),
    )
    if (idx >= 0) {
      return {
        isTrap: true,
        trapType: 'semantic',
        answerIndex: idx,
        answerText: question.options[idx],
        confidence: 0.92,
        reasoning: `Semantic trap: fake word "${fakeBrands.find((f) => question.options[idx]?.toLowerCase().includes(f))}" at index ${idx}`,
      }
    }
  }

  // 3. Mathematical traps: "What is 3 + 4?"
  const mathMatch = text.match(/(\d+)\s*(\+|-)\s*(\d+|zero|one|two|three|four|five)/)
  if (mathMatch) {
    const a = parseInt(mathMatch[1], 10)
    const op = mathMatch[2]
    const bRaw = mathMatch[3].toLowerCase()
    const wordNums: Record<string, number> = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5 }
    const b = bRaw in wordNums ? wordNums[bRaw] : parseInt(bRaw, 10)
    const result = op === '+' ? a + b : a - b
    const idx = question.options.findIndex((o) => {
      const parsed = parseInt(o.replace(/[^\d-]/g, ''), 10)
      return parsed === result
    })
    if (idx >= 0) {
      return {
        isTrap: true,
        trapType: 'semantic',
        answerIndex: idx,
        answerText: question.options[idx],
        confidence: 0.99,
        reasoning: `Math trap: ${a} ${op} ${b} = ${result}`,
      }
    }
  }

  return { isTrap: false, trapType: 'none', answerIndex: null, answerText: null, confidence: 0, reasoning: 'Normal question — no trap detected' }
}

/**
 * Detect hidden honeypot fields by checking if the element is invisible to
 * human eyes. The bot must leave these exactly as-is.
 */
export function isHoneypotField(element: {
  style: CSSStyleDeclaration | Record<string, string>
  attributes?: Record<string, string>
}): boolean {
  const style = element.style as Record<string, string>
  if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') {
    return true
  }
  const attrs = element.attributes ?? {}
  if (attrs['aria-hidden'] === 'true') return true
  if (attrs['tabindex'] === '-1' && attrs['aria-hidden'] !== 'false') return true
  return false
}

/**
 * Consistency guard. Given a set of previously answered questions, check if
 * the current question is a repeat of a prior question (common trap pattern:
 * ask the same demographic question 5 pages later and compare answers).
 */
export function checkConsistency(
  currentQuestion: string,
  priorAnswers: Map<string, string>,
): { isRepeat: boolean; priorAnswer: string | null; questionKey: string | null } {
  const normalized = currentQuestion.toLowerCase().replace(/[^a-z\s]/g, '').trim()
  // Check exact and fuzzy overlap
  for (const [key, answer] of priorAnswers) {
    const keyNorm = key.toLowerCase().replace(/[^a-z\s]/g, '').trim()
    if (keyNorm === normalized) {
      return { isRepeat: true, priorAnswer: answer, questionKey: key }
    }
    // Check if one contains the other (>= 70% overlap of shorter string)
    if (normalized.length > 5 && keyNorm.length > 5) {
      const shorter = normalized.length < keyNorm.length ? normalized : keyNorm
      const longer = normalized.length < keyNorm.length ? keyNorm : normalized
      if (longer.includes(shorter)) {
        return { isRepeat: true, priorAnswer: answer, questionKey: key }
      }
    }
  }
  return { isRepeat: false, priorAnswer: null, questionKey: null }
}
