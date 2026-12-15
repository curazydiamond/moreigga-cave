import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { DATA_URL } from './config'
import type { State } from './types'

const LOCAL_URL = `${import.meta.env.BASE_URL}data/state.json`

export type DataSource = 'remote' | 'bundled'

interface DataContextValue {
  state: State | null
  source: DataSource | null
  loading: boolean
  refreshing: boolean
  error: string | null
  lastFetch: number | null
  refresh: () => void
}

const DataContext = createContext<DataContextValue | null>(null)

function isCurrentState(value: unknown): value is State {
  if (!value || typeof value !== 'object') return false
  const state = value as { system?: { cycle?: unknown; status?: unknown }; stats?: { workersConfigured?: unknown } }
  return Boolean(state.system?.cycle && state.system?.status && typeof state.stats?.workersConfigured === 'number')
}

async function readState(url: string): Promise<State> {
  const res = await fetch(url, { cache: 'no-store' })
  if (!res.ok) throw new Error(`State ${res.status}`)
  const value: unknown = await res.json()
  if (!isCurrentState(value)) throw new Error('State schema is older than this build')
  return value
}

async function loadState(): Promise<{ state: State; source: DataSource }> {
  const local = `${LOCAL_URL}?t=${Date.now()}`
  if (import.meta.env.DEV) {
    return { state: await readState(local), source: 'bundled' }
  }
  try {
    return { state: await readState(`${DATA_URL}?t=${Date.now()}`), source: 'remote' }
  } catch {
    return { state: await readState(local), source: 'bundled' }
  }
}

export function DataProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State | null>(null)
  const [source, setSource] = useState<DataSource | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [lastFetch, setLastFetch] = useState<number | null>(null)
  const inFlight = useRef(false)

  const refresh = useCallback(async () => {
    if (inFlight.current) return
    inFlight.current = true
    setRefreshing(true)
    try {
      const next = await loadState()
      setState(next.state)
      setSource(next.source)
      setError(null)
      setLastFetch(Date.now())
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach the cave ledger')
    } finally {
      setLoading(false)
      setRefreshing(false)
      inFlight.current = false
    }
  }, [])

  useEffect(() => {
    const initial = window.setTimeout(() => void refresh(), 0)
    const timer = window.setInterval(() => {
      if (!document.hidden) void refresh()
    }, 120_000)
    const onVisible = () => {
      if (!document.hidden) void refresh()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      window.clearTimeout(initial)
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [refresh])

  const value = useMemo(
    () => ({ state, source, loading, refreshing, error, lastFetch, refresh }),
    [state, source, loading, refreshing, error, lastFetch, refresh],
  )

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>
}

export function useData() {
  const value = useContext(DataContext)
  if (!value) throw new Error('useData must be used inside DataProvider')
  return value
}

export function useNow(intervalMs = 1000) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), intervalMs)
    return () => window.clearInterval(timer)
  }, [intervalMs])
  return now
}
