import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function money(value: number, options: { cents?: boolean; compact?: boolean } = {}) {
  const { cents = true, compact = false } = options
  if (compact && Math.abs(value) >= 1000) {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      notation: 'compact',
      maximumFractionDigits: 1,
    }).format(value)
  }
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: cents ? 2 : 0,
    maximumFractionDigits: cents ? 2 : 0,
  }).format(value)
}

export function num(value: number) {
  return new Intl.NumberFormat('en-US').format(value)
}

export function pct(value: number, digits = 1) {
  return `${value.toFixed(digits)}%`
}

export function timeAgo(iso: string, now = Date.now()) {
  const diff = Math.max(0, now - new Date(iso).getTime())
  const sec = Math.floor(diff / 1000)
  if (sec < 45) return `${Math.max(1, sec)}s ago`
  const min = Math.floor(sec / 60)
  if (min < 60) return `${min}m ago`
  const hr = Math.floor(min / 60)
  if (hr < 24) return `${hr}h ago`
  const day = Math.floor(hr / 24)
  return `${day}d ago`
}

export function clock(date = new Date()) {
  return date.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  })
}

export function shortDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  })
}

export function dateTime(iso: string) {
  return new Date(iso).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
}

export function initials(name: string) {
  return name
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
}

export function clamp(n: number, min = 0, max = 100) {
  return Math.min(max, Math.max(min, n))
}

export function statusTone(status: string) {
  switch (status) {
    case 'authenticated':
    case 'approved':
    case 'paid':
    case 'operational':
      return 'mint'
    case 'running':
    case 'completing':
    case 'processing':
    case 'syncing':
    case 'linked':
      return 'electric'
    case 'pending':
    case 'standby':
    case 'throttled':
      return 'amber'
    case 'disqualified':
    case 'paused':
    case 'error':
      return 'coral'
    default:
      return 'steel'
  }
}


export function cycleMinutes(iso: string, authenticated: number, now = Date.now()): number | null {
  if (authenticated === 0) return null
  return Math.max(0, Math.ceil((new Date(iso).getTime() - now) / 60_000))
}

export function cycleLabel(iso: string, authenticated: number, now = Date.now()): string {
  if (authenticated === 0) return 'waiting for session'
  const minutes = cycleMinutes(iso, authenticated, now)
  return minutes === null || minutes <= 0 ? 'cycle due' : `next cycle in ${minutes}m`
}
