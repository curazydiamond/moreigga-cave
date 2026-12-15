/**
 * Human-behavior simulator. Every interaction the bot performs is shaped
 * through this module so that timing, movement, and rhythm are statistically
 * indistinguishable from a real person.
 *
 * Reading dwell and mouse movement are the only behaviors the engine uses.
 */

interface TimingProfile {
  readingSpeedWpm: number
  mouseVelocity: number
  jitter: number
}

const DEFAULT_PROFILE: TimingProfile = {
  readingSpeedWpm: 240,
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
