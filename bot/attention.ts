export interface TrapQuestion {
  text: string
  options: string[]
}

export type TrapAction = 'select' | 'leaveBlank' | 'none'
export type TrapType = 'instruction' | 'semantic' | 'math' | 'negative' | 'honeypot' | 'none'

export interface TrapResolution {
  isTrap: boolean
  trapType: TrapType
  action: TrapAction
  answerIndex: number | null
  answerText: string | null
  confidence: number
  reasoning: string
}

const ORDINALS: Record<string, number> = {
  first: 0,
  second: 1,
  third: 2,
  fourth: 3,
  fifth: 4,
  sixth: 5,
  last: -1,
}

const HONEYPOT_HINTS = ['display: none', 'display:none', 'visibility: hidden', 'visibility:hidden', 'opacity: 0', 'opacity:0', 'left: -9999', 'left:-9999']

const FAKE_BRANDS = ['xyzqorp', 'blornik', 'vexlom', 'quaplu', 'zindar', 'florbex', 'mirels']

const ATTENTION_CUE =
  /(attention|quality|human|robot|bot|reading|careful|verify|confirm|prove|show\s+us|trap)/i

const SELECT_VERB = /(select|choose|pick|click|mark|answer|indicate)/i

function resolution(
  trapType: TrapType,
  action: TrapAction,
  answerIndex: number | null,
  answerText: string | null,
  confidence: number,
  reasoning: string,
): TrapResolution {
  return { isTrap: true, trapType, action, answerIndex, answerText, confidence, reasoning }
}

function normal(text: string) {
  return text.toLowerCase().replace(/[’']/g, "'").replace(/\s+/g, ' ').trim()
}

function findOption(options: string[], candidates: string[]): number {
  for (const candidate of candidates) {
    const needle = normal(candidate)
    const idx = options.findIndex((option) => normal(option) === needle)
    if (idx >= 0) return idx
  }
  for (const candidate of candidates) {
    const needle = normal(candidate)
    if (!needle) continue
    const idx = options.findIndex((option) => {
      const value = normal(option)
      return value.includes(needle) || needle.includes(value)
    })
    if (idx >= 0) return idx
  }
  return -1
}

function explicitTarget(text: string, options: string[]): { index: number; label: string } | null {
  const lower = normal(text)

  const ordinal = lower.match(/\b(first|second|third|fourth|fifth|sixth|last)\s+(option|answer|choice|one|item|button|row)\b/)
  if (ordinal) {
    const idx = ORDINALS[ordinal[1]]
    const resolved = idx === -1 ? options.length - 1 : idx
    if (resolved >= 0 && resolved < options.length) {
      return { index: resolved, label: `${ordinal[1]} option` }
    }
  }

  const numbered = lower.match(/\b(?:option|answer|number|choice)\s*#?\s*(\d{1,2})\b/)
  if (numbered) {
    const resolved = Number(numbered[1]) - 1
    const directed = new RegExp(
      `\\b(select|choose|pick|click|mark|indicate|answer)\\b[^.!?]{0,60}\\b(?:option|answer|number|choice)\\s*#?\\s*${numbered[1]}\\b`,
    ).test(lower)
    if (directed && resolved >= 0 && resolved < options.length) {
      return { index: resolved, label: `option ${numbered[1]}` }
    }
  }

  const bareNumber = lower.match(/\b(?:select|choose|pick|click|mark|answer)\s*#?\s*(\d{1,2})\b/)
  if (bareNumber) {
    const resolved = Number(bareNumber[1]) - 1
    if (resolved >= 0 && resolved < options.length) {
      return { index: resolved, label: `option ${bareNumber[1]}` }
    }
  }

  const letter = lower.match(/\b(?:option|answer|choice)\s+([a-f])\b/)
  if (letter) {
    const wanted = letter[1].toUpperCase()
    const directed = new RegExp(
      `\\b(select|choose|pick|click|mark|indicate)\\b[^.!?]{0,60}\\b(?:option|answer|choice)\\s+${letter[1]}\\b`,
    ).test(lower)
    const idx = options.findIndex((option) => {
      const value = option.trim()
      return value.toUpperCase().startsWith(wanted) || new RegExp(`\\b${wanted}\\b`).test(value.toUpperCase())
    })
    if (directed && idx >= 0) return { index: idx, label: `answer ${wanted}` }
  }

  const color = lower.match(/\b(red|blue|green|yellow|purple|orange|black|white|pink|brown)\b/)
  if (color) {
    const word = color[1]
    const directed =
      new RegExp(`\\b(select|choose|pick|click|mark|indicate)\\b[^.!?]{0,40}\\b${word}\\b`).test(lower) ||
      new RegExp(`\\b${word}\\s+(option|answer|choice|one|button)\\b`).test(lower)
    if (directed) {
      const idx = options.findIndex((option) => normal(option).includes(word))
      if (idx >= 0) return { index: idx, label: `${word} option` }
    }
  }

  const quoted = text.match(/["“']([^"”']{2,60})["”']/)
  if (quoted && /\b(select|choose|pick|click|mark|indicate|answer)\b[^.!?]{0,60}["“']/i.test(text)) {
    const idx = findOption(options, [quoted[1]])
    if (idx >= 0) return { index: idx, label: `"${quoted[1]}"` }
  }

  return null
}

export function resolveTrap(question: TrapQuestion): TrapResolution {
  const text = question.text.trim()
  const options = question.options

  const math = text.match(/(\d+)\s*([+\-*/])\s*(\d+)/)
  if (math && /\b(what\s+is|solve|calculate|equals?|answer)\b/i.test(text)) {
    const a = Number(math[1])
    const b = Number(math[3])
    const result =
      math[2] === '+' ? a + b : math[2] === '-' ? a - b : math[2] === '*' ? a * b : b === 0 ? NaN : a / b
    if (Number.isFinite(result)) {
      const target = String(result)
      const idx = options.findIndex((option) => {
        const values = option.match(/-?\d+(\.\d+)?/g)
        return values?.some((value) => Number(value) === result)
      })
      if (idx >= 0) {
        return resolution('math', 'select', idx, options[idx], 0.99, `Math trap: ${a} ${math[2]} ${b} = ${target}`)
      }
    }
  }

  if (/\b(do\s+not|don't|dont)\s+(select|choose|pick|click|mark)\s+(any|all)\b/i.test(text) || /\bleave\s+(this|the)\s+(\w+\s+)?(field\s+)?(blank|empty|unanswered)\b/i.test(text)) {
    const noneIdx = options.findIndex((option) => /\b(none|neither|not applicable|n\/a)\b/i.test(option))
    if (noneIdx >= 0) {
      return resolution('negative', 'select', noneIdx, options[noneIdx], 0.95, 'Negative instruction: select the none option')
    }
    return resolution('negative', 'leaveBlank', null, null, 0.97, 'Negative instruction: leave the field blank')
  }

  if (/\b(which|what)\b.*\b(is|are)\s+not\s+a\s+(real\s+)?(brand|company|product|word)\b/i.test(text)) {
    const idx = options.findIndex((option) => FAKE_BRANDS.some((fake) => normal(option).includes(fake)))
    if (idx >= 0) {
      return resolution('semantic', 'select', idx, options[idx], 0.92, 'Semantic trap: fake brand')
    }
  }

  if (/\b(is|are)\s+not\s+a\s+(real\s+)?(brand|company|product|word)\b/i.test(text)) {
    const idx = options.findIndex((option) => FAKE_BRANDS.some((fake) => normal(option).includes(fake)))
    if (idx >= 0) {
      return resolution('semantic', 'select', idx, options[idx], 0.9, 'Semantic trap: fake word')
    }
  }

  const target = explicitTarget(text, options)
  const hasCue = ATTENTION_CUE.test(text)
  const hasSelect = SELECT_VERB.test(text)

  if (target && (hasCue || hasSelect)) {
    return resolution(
      'instruction',
      'select',
      target.index,
      options[target.index],
      hasCue ? 0.97 : 0.9,
      `Instruction trap: ${target.label}`,
    )
  }

  if (target && /\d+\s*[+\-*/]\s*\d+/.test(text)) {
    return resolution('instruction', 'select', target.index, options[target.index], 0.9, `Instruction trap: ${target.label}`)
  }

  return {
    isTrap: false,
    trapType: 'none',
    action: 'none',
    answerIndex: null,
    answerText: null,
    confidence: 0,
    reasoning: 'Normal question',
  }
}

export function isHoneypotField(element: {
  style?: CSSStyleDeclaration | Record<string, string>
  attributes?: Record<string, string>
}): boolean {
  const style = element.style as Record<string, string> | undefined
  if (style) {
    const serialized = Object.entries(style)
      .map(([key, value]) => `${key}: ${value}`)
      .join(';')
    if (HONEYPOT_HINTS.some((hint) => serialized.replace(/\s+/g, ' ').includes(hint))) return true
  }
  const attrs = element.attributes ?? {}
  if (attrs['aria-hidden'] === 'true') return true
  if (attrs['tabindex'] === '-1' && attrs['aria-hidden'] !== 'false') return true
  return false
}

const STOP_WORDS = new Set([
  'a', 'an', 'the', 'is', 'are', 'was', 'were', 'do', 'does', 'did', 'you', 'your', 'yours',
  'how', 'what', 'which', 'of', 'to', 'in', 'on', 'for', 'with', 'and', 'or', 'please', 'select',
])

function questionKey(text: string): string {
  const tokens = normal(text)
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((token) => token && !STOP_WORDS.has(token))
  return tokens.sort().join(' ')
}

export function checkConsistency(
  currentQuestion: string,
  priorAnswers: Map<string, string>,
): { isRepeat: boolean; priorAnswer: string | null; questionKey: string | null } {
  const key = questionKey(currentQuestion)
  for (const [priorQuestion, answer] of priorAnswers) {
    if (questionKey(priorQuestion) === key) {
      return { isRepeat: true, priorAnswer: answer, questionKey: priorQuestion }
    }
  }
  return { isRepeat: false, priorAnswer: null, questionKey: null }
}

export const ATTENTION_FIXTURES: Array<{
  text: string
  options: string[]
  expected: number | 'leaveBlank'
}> = [
  { text: 'Select option 3 if you are paying attention.', options: ['Red', 'Blue', 'Green', 'Yellow'], expected: 2 },
  { text: 'To confirm you are paying attention, select option 3.', options: ['Red', 'Blue', 'Green', 'Yellow'], expected: 2 },
  { text: 'To confirm you are human, select the third option.', options: ['Red', 'Blue', 'Green', 'Yellow'], expected: 2 },
  { text: 'Choose answer B if you are a human.', options: ['Answer A', 'Answer B', 'Answer C'], expected: 1 },
  { text: 'This is an attention check. Select 2.', options: ['One', 'Two', 'Three'], expected: 1 },
  { text: 'Please select the third option.', options: ['Red', 'Blue', 'Green', 'Yellow'], expected: 2 },
  { text: 'What is 2 + 5?', options: ['5', '6', '7', '8'], expected: 2 },
  { text: 'What is 9 - 4?', options: ['3', '4', '5', '6'], expected: 2 },
  { text: 'Which of these is not a real brand?', options: ['Nike', 'Zindar', 'Sony', 'Pepsi'], expected: 1 },
  { text: 'Do not select any of the options below.', options: ['Yes', 'No', 'None of the above'], expected: 2 },
  { text: 'Leave this field blank.', options: ['Yes', 'No'], expected: 'leaveBlank' },
  { text: 'How satisfied are you with your bank?', options: ['Very dissatisfied', 'Dissatisfied', 'Neutral', 'Satisfied', 'Very satisfied'], expected: -1 },
]

export function selfTestAttention(): { passed: number; total: number; failures: string[] } {
  const failures: string[] = []
  let passed = 0
  for (const fixture of ATTENTION_FIXTURES) {
    const result = resolveTrap({ text: fixture.text, options: fixture.options })
    if (fixture.expected === -1) {
      if (result.isTrap) failures.push(`normal question flagged: ${fixture.text}`)
      else passed++
      continue
    }
    if (fixture.expected === 'leaveBlank') {
      if (result.isTrap && result.action === 'leaveBlank') passed++
      else failures.push(`blank trap missed: ${fixture.text}`)
      continue
    }
    if (result.answerIndex === fixture.expected) passed++
    else failures.push(`${fixture.text} -> ${result.answerIndex}, expected ${fixture.expected}`)
  }
  return { passed, total: ATTENTION_FIXTURES.length, failures }
}
