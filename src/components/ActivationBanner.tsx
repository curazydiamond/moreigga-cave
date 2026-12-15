import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Panel } from './ui'

export function ActivationBanner() {
  return (
    <Panel className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <div className="text-[0.66rem] font-semibold uppercase tracking-[0.12em] text-[#8ea3c2]">Engine standby</div>
        <div className="mt-0.5 text-[0.86rem] font-semibold text-[#eef6ff]">Set up a session to go live</div>
        <p className="mt-0.5 text-[0.72rem] text-[#7e93b5]">
          All 28 adapters are linked. The cycle stays in dry-run until a Playwright storage state is added.
        </p>
      </div>
      <Link to="/setup" className="button-primary shrink-0">
        Set up session <ArrowRight size={13} />
      </Link>
    </Panel>
  )
}
