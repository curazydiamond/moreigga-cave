import { RefreshCw } from 'lucide-react'
import { lazy } from 'react'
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
const Setup = lazy(() => import('./pages/Setup').then((module) => ({ default: module.Setup })))


function BootGate() {
  const { state, loading, error, refresh, refreshing } = useData()

  if (!state) {
    return (
      <div className="relative grid min-h-screen place-items-center px-6">
        <CaveBackground />
        <div className="relative z-10 flex flex-col items-center text-center">
          <CaveMark className="h-12 w-12" />
          <div className="brand-word mt-4 text-[1.55rem]">MOREIGGA</div>
          <div className="brand-cave mt-1 text-[0.62rem]">CAVE</div>
          <div className="mt-5 text-[0.72rem] text-[#7e93b5]">
            {loading ? 'Loading ledger…' : error ?? 'Ledger unavailable'}
          </div>
          {!loading && (
            <button type="button" className="button-ghost mt-4" onClick={refresh}>
              <RefreshCw size={12} className={refreshing ? 'animate-spin' : ''} /> Retry
            </button>
          )}
        </div>
      </div>
    )
  }

  return (
    <HashRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Command />} />
          <Route path="opportunities" element={<Opportunities />} />
          <Route path="missions" element={<Missions />} />
          <Route path="payouts" element={<Payouts />} />
          <Route path="analytics" element={<Analytics />} />
          <Route path="fleet" element={<Fleet />} />
          <Route path="profile" element={<Profile />} />
          <Route path="setup" element={<Setup />} />
          <Route
            path="*"
            element={
              <div className="panel mx-auto mt-20 max-w-md p-8 text-center">
                <div className="display text-[1.2rem] font-semibold text-[#eef6ff]">Page not found</div>
                <a href="#/" className="button-primary mt-4">
                  Back to command
                </a>
              </div>
            }
          />
        </Route>
      </Routes>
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
