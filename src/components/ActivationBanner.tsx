import { ArrowRight, CheckCircle2, Circle, Rocket } from 'lucide-react'
import { Link } from 'react-router-dom'
import { BOT_WORKFLOW_URL } from '../lib/config'
import { Panel } from './ui'

export function ActivationBanner({ railsLinked, authenticated }: { railsLinked: number; authenticated: number }) {
  if (authenticated > 0) return null
  return (
    <Panel className="relative overflow-hidden p-4 sm:p-5">
      <div className="pointer-events-none absolute -right-16 -top-20 h-52 w-52 rounded-full bg-mint/[0.07] blur-3xl" />
      <div className="relative flex flex-col gap-4 lg:flex-row lg:items-center">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-mint/25 bg-mint/[0.07] text-mint">
          <Rocket size={19} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="hud-label hud-label-mint">Ignition sequence</div>
          <h2 className="display mt-1 text-[1.05rem] font-semibold text-[#eef6ff] sm:text-[1.18rem]">
            Connect one session to go live.
          </h2>
          <p className="mt-1 hidden max-w-2xl text-[0.72rem] leading-relaxed text-[#8ea3c2] sm:block">
            The engine is in dry-run. A Playwright storage state authenticates a rail, and the next 30-minute cycle
            takes over from there.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link to="/setup" className="button-primary">
            Connect session <ArrowRight size={13} />
          </Link>
          <a href={BOT_WORKFLOW_URL} target="_blank" rel="noreferrer noopener" className="button-ghost">
            Bot workflow
          </a>
        </div>
      </div>
      <div className="relative mt-4 hidden grid-cols-1 gap-2 sm:grid sm:grid-cols-3">
        {[
          { label: `${railsLinked} rails linked`, done: true, detail: 'adapters aligned' },
          { label: 'Authenticate a session', done: false, detail: 'storage state + secret' },
          { label: 'First live cycle', done: false, detail: 'runs in 30 minutes' },
        ].map((step, index) => (
          <div key={step.label} className="flex items-center gap-2 rounded-lg border border-white/6 bg-white/[0.015] px-2.5 py-2">
            {step.done ? (
              <CheckCircle2 size={13} className="shrink-0 text-mint" />
            ) : (
              <Circle size={13} className="shrink-0 text-[#6f86a8]" />
            )}
            <div className="min-w-0">
              <div className={`text-[0.72rem] font-semibold ${step.done ? 'text-[#c9ffe4]' : 'text-[#a9bdd8]'}`}>
                {index + 1}. {step.label}
              </div>
              <div className="text-[0.72rem] text-[#7e93b5]">{step.detail}</div>
            </div>
          </div>
        ))}
      </div>
    </Panel>
  )
}
