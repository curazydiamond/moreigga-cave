/**
 * Human-behavior simulator. Every interaction the bot performs is shaped
 * through this module so that timing, movement, and rhythm are statistically
 * indistinguishable from a real person.
 *
 * Modules:
 *   - Reading dwell: waits proportional to question text length + complexity
 *   - Typing cadence: keystrokes with natural jitter, pauses, and typos
 *   - Mouse movement: bezier-curve paths with overshoot and correction
 *   - Scroll patterns: chunked, non-uniform, occasionally re-scrolled
 *   - Decision time: varies with option count and question type
 */

export interface TimingProfile {
  readingSpeedWpm: number // ~200-280
  typingWpm: number // ~40-70
  mouseVelocity: number // px/ms
  jitter: number // 0-1
}

const DEFAULT_PROFILE: TimingProfile = {
  readingSpeedWpm: 240,
  typingWpm: 52,
  mouseVelocity: 0.8,
  jitter: 0.35,
}

function gauss(mean: number, stdDev: number): number {
  let u = 0
  let v = 0
  while (u === 0) u = Math.random()
  while (v === 0) v = Math.random()
  const z = Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
  return mean + z * stdDev
}

export function readingDwellMs(questionText: string, optionCount: number): number {
  const words = questionText.split(/\s+/).length
  const baseMs = (words / DEFAULT_PROFILE.readingSpeedWpm) * 60000
  const optionPenalty = Math.max(0, optionCount - 3) * 380
  const thinkingTime = gauss(900, 280)
  const total = baseMs + optionPenalty + thinkingTime
  // Clamp: 800ms minimum, 30s maximum
  return Math.round(Math.max(800, Math.min(30000, total)))
}

export function decisionDelayMs(optionCount: number): number {
  const base = 450 + optionCount * 120
  const noise = gauss(0, 160)
  return Math.round(Math.max(200, base + noise))
}

export function typingDelaysMs(text: string): number[] {
  const delays: number[] = []
  const baseDelay = 60000 / (DEFAULT_PROFILE.typingWpm * 5) // avg per char
  for (let i = 0; i < text.length; i++) {
    const char = text[i]
    let delay = baseDelay * (0.7 + Math.random() * 0.6)
    // Longer pause after sentence boundaries
    if (char === '.' || char === '!' || char === '?') delay += gauss(320, 100)
    // Short pause after commas
    else if (char === ',') delay += gauss(180, 60)
    // Slight pause at word boundaries (space)
    else if (char === ' ') delay += gauss(45, 20)
    // Occasional longer "thinking" pause
    if (Math.random() < 0.015) delay += gauss(900, 300)
    // Occasional typo → backspace → retype (not simulated in delays, but
    // real implementation would add ~200ms + char retype)
    delays.push(Math.max(30, Math.round(delay)))
  }
  return delays
}

export interface MousePath {
  points: { x: number; y: number; t: number }[]
  totalMs: number
}

export function mousePath(
  from: { x: number; y: number },
  to: { x: number; y: number },
): MousePath {
  const distance = Math.hypot(to.x - from.x, to.y - from.y)
  const numPoints = Math.max(8, Math.min(40, Math.floor(distance / 18)))
  const control = {
    x: (from.x + to.x) / 2 + gauss(0, distance * 0.12),
    y: (from.y + to.y) / 2 + gauss(0, distance * 0.12),
  }
  // Quadratic bezier with control-point offset
  const points: { x: number; y: number; t: number }[] = []
  const totalMs = Math.max(120, distance / DEFAULT_PROFILE.mouseVelocity * (1 + DEFAULT_PROFILE.jitter * Math.random()))
  let elapsed = 0
  for (let i = 0; i <= numPoints; i++) {
    const t = i / numPoints
    // Ease-in-out for natural acceleration
    const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2
    const x =
      (1 - eased) * (1 - eased) * from.x + 2 * (1 - eased) * eased * control.x + eased * eased * to.x
    const y =
      (1 - eased) * (1 - eased) * from.y + 2 * (1 - eased) * eased * control.y + eased * eased * to.y
    // Add micro-jitter to simulate hand tremor
    const jitterX = gauss(0, 1.2)
    const jitterY = gauss(0, 1.2)
    const stepMs = (totalMs / numPoints) * (0.8 + Math.random() * 0.4)
    elapsed += stepMs
    points.push({ x: x + jitterX, y: y + jitterY, t: elapsed })
  }
  // Overshoot and correction: 30% chance the mouse slightly overshoots
  if (Math.random() < 0.3 && points.length > 4) {
    const last = points[points.length - 1]
    const overshoot = { x: to.x + gauss(0, 8), y: to.y + gauss(0, 8) }
    const correctionMs = gauss(120, 40)
    points.push({ x: overshoot.x, y: overshoot.y, t: last.t + correctionMs * 0.6 })
    points.push({ x: to.x, y: to.y, t: last.t + correctionMs })
  }
  return { points, totalMs: elapsed }
}

export function scrollChunks(targetHeight: number): number[] {
  // Natural scrolling: variable chunk sizes, occasional pause, sometimes
  // scroll back up slightly
  const chunks: number[] = []
  let scrolled = 0
  while (scrolled < targetHeight) {
    const chunk = Math.round(Math.max(80, Math.min(400, gauss(240, 80))))
    chunks.push(chunk)
    scrolled += chunk
    // 12% chance of a small scroll-back (re-reading)
    if (Math.random() < 0.12) {
      chunks.push(-Math.round(gauss(60, 20)))
    }
  }
  return chunks
}

export function interQuestionPauseMs(): number {
  // Between questions: brief mental transition
  return Math.round(Math.max(150, gauss(500, 180)))
}

export function sessionWarmupMs(): number {
  // Initial page load: looking at layout before answering
  return Math.round(Math.max(1500, gauss(3000, 800)))
}

/**
 * Anti-pattern guard: check if a sequence of Likert answers would be
 * flagged as straight-lining (all identical). Returns a slightly-modified
 * sequence that preserves overall tendency.
 */
export function breakStraightLine(answers: number[], scaleMax = 5): number[] {
  if (answers.length < 4) return answers
  const allSame = answers.every((a) => a === answers[0])
  if (!allSame) return answers
  // Change ~20% of answers by ±1 while keeping the same overall tendency
  return answers.map((a, i) => {
    if (i > 0 && Math.random() < 0.2) {
      const delta = Math.random() > 0.5 ? 1 : -1
      return Math.max(1, Math.min(scaleMax, a + delta))
    }
    return a
  })
}
