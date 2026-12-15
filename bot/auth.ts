import { existsSync, readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { PLATFORMS } from '../scripts/registry.ts'

export interface StorageState {
  cookies: Array<Record<string, unknown>>
  origins?: Array<Record<string, unknown>>
}

const PREFIX = 'MOREIGGA_SESSION_'

export function sessionEnvKey(id: string): string {
  return `${PREFIX}${id.toUpperCase().replace(/[^A-Z0-9]/g, '_')}`
}

function isCookie(value: unknown): value is Record<string, unknown> {
  if (!value || typeof value !== 'object') return false
  const cookie = value as Record<string, unknown>
  return (
    typeof cookie.name === 'string' &&
    cookie.name.length > 0 &&
    typeof cookie.value === 'string' &&
    typeof cookie.domain === 'string' &&
    cookie.domain.length > 0 &&
    typeof cookie.path === 'string' &&
    cookie.path.length > 0
  )
}

function isStorageEntry(value: unknown): boolean {
  if (!value || typeof value !== 'object') return false
  const entry = value as Record<string, unknown>
  return typeof entry.name === 'string' && typeof entry.value === 'string'
}

function isOrigin(value: unknown): value is Record<string, unknown> {
  if (!value || typeof value !== 'object') return false
  const origin = value as Record<string, unknown>
  return (
    typeof origin.origin === 'string' &&
    origin.origin.length > 0 &&
    Array.isArray(origin.localStorage) &&
    origin.localStorage.every(isStorageEntry)
  )
}

function parseStorageState(raw: string, source: string): StorageState | null {
  try {
    const json = raw.startsWith('gz:') ? gunzipSync(Buffer.from(raw.slice(3), 'base64')).toString('utf8') : raw
    const parsed = JSON.parse(json) as { cookies?: unknown; origins?: unknown }
    if (!Array.isArray(parsed.cookies)) return null
    if (parsed.origins !== undefined && !Array.isArray(parsed.origins)) return null
    const cookies = parsed.cookies.filter(isCookie)
    if (cookies.length === 0) return null
    const origins = ((parsed.origins as unknown[] | undefined) ?? []).filter(isOrigin)
    return { cookies, origins }
  } catch {
    console.warn(`[auth] invalid storage state for ${source}`)
    return null
  }
}

export function readStorageState(id: string): StorageState | null {
  const env = process.env[sessionEnvKey(id)]
  if (env) return parseStorageState(env, `env:${id}`)

  const path = `.sessions/${id}.json`
  if (existsSync(path)) {
    try {
      return parseStorageState(readFileSync(path, 'utf-8'), path)
    } catch {
      console.warn(`[auth] unreadable storage state for ${path}`)
      return null
    }
  }

  return null
}

export function getAuthenticatedPlatformIds(): string[] {
  return PLATFORMS.filter((platform) => readStorageState(platform.id) !== null).map((platform) => platform.id)
}

export function hasAuthenticatedSession(id: string): boolean {
  return readStorageState(id) !== null
}
