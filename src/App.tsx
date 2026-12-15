import { motion } from 'framer-motion'
import { RefreshCw } from 'lucide-react'
import { lazy, Suspense } from 'react'
import { HashRouter, Route, Routes } from 'react-router-dom'
import { CaveBackground } from './components/CaveBackground'
import { CaveMark } from './components/CaveMark'
import { Layout } from './components/Layout'
import { ToastProvider } from './components/Toast'
import { DataProvider, useData } from './lib/store'

const Command = lazy(() => import('./pages/Command').then((module) => ({ default: module.Command })))
const Opportunities = lazy(() => import('./pages/Opportunities').then((module) => ({ default: module.Opportunities })))
const Missions = lazy(() => import('./pages/Missions').then((module) => ({ default: module.Missions })))
const Payouts = lazy(() => import('./pages/Payouts').then((module) => ({ default: module.Payouts })))
const Analytics = lazy(() => import('./pages/Analytics').then((module) => ({ default: module.Analytics })))
const Fleet = lazy(() => import('./pages/Fleet').then((module) => ({ default: module.Fleet })))
const Profile = lazy(() => import('./pages/Profile').then((module) => ({ default: module.Profile })))

function RouteFallback() {
  return (
    <div className="space-y-4">
      <div className="panel h-28 animate-pulse p-5">
        <div className="h-2 w-28 rounded bg-white/10" />
        <div className="mt-4 h-5 w-64 rounded bg-white/10" />
        <div className="mt-3 h-2 w-96 max-w-full rounded bg-white/5" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="panel h-24 animate-pulse p-4">
            <div className="h-2 w-20 rounded bg-white/10" />
            <div className="mt-3 h-6 w-28 rounded bg-white/10" />
          </div>
        ))}
      </div>
      <div className="panel h-72 animate-pulse" />
    </div>
  )
}

function BootGate() {
  const { state, loading, error, refresh, refreshing } = useData()

  if (!state) {
    return (
      <div className="relative grid min-h-screen place-items-center overflow-hidden px-6">
        <CaveBackground />
        <div className="relative z-10 flex flex-col items-center text-center">
          <div className="relative grid h-28 w-28 place-items-center">
            <span className="absolute inset-0 rounded-full border border-mint/20" />
            <span className="absolute inset-2 rounded-full border border-dashed border-electric/25 [animation:spin-slow_18s_linear_infinite]" />
            <span className="absolute inset-6 rounded-full border border-plasma/20" />
            <CaveMark className="h-14 w-14" />
          </div>
          <div className="brand-word mt-6 text-[1.7rem]">MOREIGGA</div>
          <div className="brand-cave mt-1.5 text-[0.6rem]">CAVE</div>
          <div className="mt-5 flex items-center gap-2">
            {loading ? <span className="live-dot" /> : <span className="h-1.5 w-1.5 rounded-full bg-coral" />}
            <span className="hud-label">
              {loading ? 'Synchronizing cave ledger' : error ?? 'Ledger unavailable'}
            </span>
          </div>
          {!loading && (
            <button type="button" className="button-ghost mt-4" onClick={refresh}>
              <RefreshCw size={12} className={refreshing ? 'animate-spin' : ''} /> Retry sync
            </button>
          )}
          <div className="mt-8 flex items-center gap-3 font-mono text-[0.52rem] uppercase tracking-[0.16em] text-[#6f86a8]">
            <span>28 adapters</span>
            <span>·</span>
            <span>14 configured</span>
            <span>·</span>
            <span>dry-run</span>
          </div>
        </div>
      </div>
    )
  }

  return (
    <HashRouter>
      <Suspense fallback={<RouteFallback />}>
        <Routes>
        <Route element={<Layout />}>
          <Route index element={<Command />} />
          <Route path="opportunities" element={<Opportunities />} />
          <Route path="missions" element={<Missions />} />
          <Route path="payouts" element={<Payouts />} />
          <Route path="analytics" element={<Analytics />} />
          <Route path="fleet" element={<Fleet />} />
          <Route path="profile" element={<Profile />} />
          <Route
            path="*"
            element={
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="panel mx-auto mt-20 max-w-lg p-8 text-center"
              >
                <div className="hud-label">Signal lost</div>
                <div className="display mt-2 text-[1.4rem] font-semibold text-[#eef6ff]">This deck does not exist.</div>
                <a href="#/" className="button-primary mt-5">
                  Return to command
                </a>
              </motion.div>
            }
          />
          </Route>
        </Routes>
      </Suspense>
    </HashRouter>
  )
}

export default function App() {
  return (
    <DataProvider>
      <ToastProvider>
        <BootGate />
      </ToastProvider>
    </DataProvider>
  )
}
