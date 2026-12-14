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
import type { State } from './types'

const REMOTE_URL =
  'https://raw.githubusercontent.com/curazydiamond/moreigga-cave/main/data/state.json'
const LOCAL_URL = `${import.meta.env.BASE_URL}data/state.json`

interface DataContextValue {
  state: State | null
  loading: boolean
  refreshing: boolean
  error: string | null
  lastFetch: number | null
  refresh: () => void
}

const DataContext = createContext<DataContextValue | null>(null)

async function loadState(): Promise<State> {
  const local = `${LOCAL_URL}?t=${Date.now()}`
  if (import.meta.env.DEV) {
    const res = await fetch(local, { cache: 'no-store' })
    if (!res.ok) throw new Error(`Local state ${res.status}`)
    return (await res.json()) as State
  }
  try {
    const res = await fetch(`${REMOTE_URL}?t=${Date.now()}`, { cache: 'no-store' })
    if (!res.ok) throw new Error(`Remote state ${res.status}`)
    return (await res.json()) as State
  } catch {
    const res = await fetch(local, { cache: 'no-store' })
    if (!res.ok) throw new Error(`Bundled state ${res.status}`)
    return (await res.json()) as State
  }
}

export function DataProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State | null>(null)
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
      setState(next)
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
    void refresh()
    const timer = window.setInterval(() => void refresh(), 45_000)
    return () => window.clearInterval(timer)
  }, [refresh])

  const value = useMemo(
    () => ({ state, loading, refreshing, error, lastFetch, refresh }),
    [state, loading, refreshing, error, lastFetch, refresh],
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
