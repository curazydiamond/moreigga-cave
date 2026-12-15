import {
  CircleDollarSign,
  Clock3,
  Download,
  ExternalLink,
  Lock,
  Send,
  Wallet,
} from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { EmptyState } from '../components/EmptyState'
import { useToast } from '../components/Toast'
import {
  Badge,
  FadeIn,
  PageHeader,
  Panel,
  PlatformGlyph,
  SectionHeading,
} from '../components/ui'
import { cn, dateTime, money, num, shortDate } from '../lib/format'
import { useData } from '../lib/store'
import type { Platform } from '../lib/types'

function Kpi({ label, value, hint, icon: Icon }: { label: string; value: string; hint: string; icon: typeof Wallet }) {
  return (
    <Panel className="flex h-full flex-col p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="text-[0.68rem] font-medium text-[#7e93b5]">{label}</div>
        <Icon size={15} className="text-[#6f86a8]" />
      </div>
      <div className="num mt-2 text-[1.45rem] font-semibold tracking-tight text-[#f0f7ff]">{value}</div>
      <div className="mt-auto pt-2 text-[0.64rem] text-[#7e93b5]">{hint}</div>
    </Panel>
  )
}

function ClaimCard({ platform, onClaim }: { platform: Platform; onClaim: () => void }) {
  return (
    <div className="rounded-lg border border-white/[0.07] bg-white/[0.02] p-3.5">
      <div className="flex items-center gap-2.5">
        <PlatformGlyph short={platform.short} color={platform.color} size={30} />
        <div className="min-w-0 flex-1">
          <div className="truncate text-[0.74rem] font-medium text-[#d8e7fb]">{platform.name}</div>
          <div className="mt-0.5 text-[0.62rem] text-[#7e93b5]">
            {platform.methods[0]} · min {platform.minPayout}
          </div>
        </div>
        <div className="num text-[0.82rem] font-semibold text-mint">{money(platform.available)}</div>
      </div>
      <div className="mt-3 flex items-center justify-between gap-2">
        <span className="text-[0.62rem] text-[#7e93b5]">{platform.payoutWindow}</span>
        <button type="button" className="button-ghost !px-2.5 !py-1.5 !text-[0.62rem]" onClick={onClaim} aria-label={`Open ${platform.name} cashout`}>
          Open cashout <ExternalLink size={10} />
        </button>
      </div>
    </div>
  )
}

export function Payouts() {
  const { state } = useData()
  const { push } = useToast()
  const [showRails, setShowRails] = useState(false)
  if (!state) return null

  const { stats } = state
  const authenticated = state.system.cycle.authenticated
  const platformMap = new Map(state.platforms.map((platform) => [platform.id, platform]))
  const claimable = state.platforms.filter((platform) => platform.available > 0).sort((a, b) => b.available - a.available)
  const rails = [...state.platforms].sort((a, b) => b.trust - a.trust)
  const showTable = claimable.length > 0 || showRails
  const payouts = state.payouts

  const downloadClaimSheet = () => {
    if (claimable.length === 0) return
    const header = ['platform', 'available_usd', 'minimum', 'methods', 'payout_url']
    const rows = claimable.map((platform) => [
      platform.name,
      platform.available.toFixed(2),
      platform.minPayout,
      platform.methods.join(' / '),
      platform.payoutUrl,
    ])
    const csv = [header, ...rows].map((row) => row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(',')).join('\n')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = 'moreigga-claim-sheet.csv'
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    push('Claim sheet downloaded', `${claimable.length} rails · ${money(stats.availableToClaim)} ready.`, 'ok')
  }

  return (
    <div className="space-y-5">
      <FadeIn>
        <PageHeader
          eyebrow="Rewards"
          title="Payouts"
          description="Confirmed, pending, and claimable rewards across 28 provider rails. Withdrawals open on the official provider page."
          actions={
            <>
              {authenticated === 0 && (
                <Link to="/setup" className="button-primary">
                  Set up session
                </Link>
              )}
              <button
                type="button"
                disabled={claimable.length === 0}
                title={claimable.length === 0 ? 'Available after the first claimable balance' : 'Download claim sheet'}
                onClick={downloadClaimSheet}
                className={cn('button-ghost', claimable.length === 0 && 'cursor-not-allowed opacity-45')}
              >
                <Download size={13} /> Claim sheet
              </button>
            </>
          }
        />
      </FadeIn>

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <FadeIn delay={0.03}>
          <Kpi label="Available to claim" value={money(stats.availableToClaim)} hint={`${claimable.length} rails ready`} icon={Wallet} />
        </FadeIn>
        <FadeIn delay={0.05}>
          <Kpi label="Pending approval" value={money(stats.pendingApproval)} hint="Provider review" icon={Clock3} />
        </FadeIn>
        <FadeIn delay={0.07}>
          <Kpi label="Processing" value={money(stats.processingPayouts)} hint="In transit" icon={Send} />
        </FadeIn>
        <FadeIn delay={0.09}>
          <Kpi label="Lifetime earned" value={money(stats.lifetimeEarnings)} hint={`${num(stats.completedLifetime)} completed`} icon={CircleDollarSign} />
        </FadeIn>
      </div>

      <FadeIn delay={0.12}>
        <Panel className="p-4">
          <SectionHeading label="Cashout" title="Claim center" hint="Official provider cashout pages" />
          {claimable.length > 0 ? (
            <div className="mt-3 grid grid-cols-1 gap-2.5 md:grid-cols-2">
              {claimable.map((platform) => (
                <ClaimCard
                  key={platform.id}
                  platform={platform}
                  onClaim={() => {
                    window.open(platform.payoutUrl, '_blank', 'noopener,noreferrer')
                    push('Cashout page opened', `${platform.name} · ${money(platform.available)} available.`, 'info')
                  }}
                />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={Lock}
              title="Nothing to claim yet"
              body="Completed surveys move pending → approved → claimable. Cashouts open on the provider page."
            />
          )}
        </Panel>
      </FadeIn>

      <FadeIn delay={0.15}>
        <Panel className="overflow-hidden" id="rails">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/[0.06] p-4">
            <SectionHeading
              label="Payout rails"
              title="Provider payout terms"
              hint={`${state.platforms.length} adapters linked · link-checked in CI`}
            />
            <div className="flex items-center gap-2">
              <span className="chip chip-electric">{state.platforms.length} linked</span>
              {claimable.length === 0 && (
                <button type="button" className="button-ghost !px-2.5 !py-1 !text-[0.62rem]" onClick={() => setShowRails((value) => !value)}>
                  {showRails ? 'Hide terms' : 'View terms'}
                </button>
              )}
            </div>
          </div>
          {!showTable ? (
            <div className="px-4 py-5 text-[0.72rem] text-[#7e93b5]">
              All {state.platforms.length} providers linked · 0 with balances · cashouts locked until rewards are approved.
            </div>
          ) : (
          <>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px]">
              <thead>
                <tr className="border-b border-white/[0.06] text-left">
                  {['Platform', 'Available', 'Pending', 'Methods', 'Minimum', 'Window', 'Action'].map((header, index) => (
                    <th
                      key={header}
                      className={cn(
                        'px-4 py-2.5 text-[0.62rem] font-semibold uppercase tracking-[0.1em] text-[#7e93b5]',
                        (index === 1 || index === 2) && 'text-right',
                      )}
                    >
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rails.map((platform) => (
                  <tr key={platform.id} className="table-row border-b border-white/[0.04]">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <PlatformGlyph short={platform.short} color={platform.color} size={24} />
                        <div>
                          <div className="text-[0.7rem] font-medium text-[#d8e7fb]">{platform.name}</div>
                          <div className="mt-0.5 text-[0.6rem] text-[#7e93b5]">{platform.focus}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right num text-[0.7rem] font-semibold text-mint">{money(platform.available)}</td>
                    <td className="px-4 py-3 text-right num text-[0.68rem] text-amber">{money(platform.pending)}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {platform.methods.map((method) => (
                          <span key={method} className="chip !px-1.5 !py-0.5 !text-[0.56rem]">{method}</span>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-[0.62rem] text-[#8ea3c2]">{platform.minPayout}</td>
                    <td className="px-4 py-3 font-mono text-[0.6rem] text-[#7e93b5]">{platform.payoutWindow}</td>
                    <td className="px-4 py-3">
                      {platform.available > 0 ? (
                        <a
                          href={platform.payoutUrl}
                          target="_blank"
                          rel="noreferrer noopener"
                          className="inline-flex items-center gap-1 text-[0.64rem] font-medium text-mint hover:text-[#c9ffe4]"
                        >
                          Cashout <ExternalLink size={10} />
                        </a>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[0.62rem] text-[#7e93b5]" title={`Minimum ${platform.minPayout}`}>
                          <Lock size={10} /> locked
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="border-t border-white/[0.06] px-4 py-2.5 text-[0.62rem] text-[#7e93b5]">
            Payout URLs are link-checked in CI. Terms are compiled from provider pages; re-check before cashout.
          </div>
          </>
          )}
        </Panel>
      </FadeIn>

      {payouts.length > 0 && (
        <FadeIn delay={0.18}>
          <Panel className="overflow-hidden">
            <div className="border-b border-white/[0.06] p-4">
              <SectionHeading label="Settlements" title="Payout history" hint="Recorded withdrawals" />
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px]">
                <thead>
                  <tr className="border-b border-white/[0.06] text-left">
                    {['Reference', 'Platform', 'Amount', 'Method', 'Destination', 'Requested', 'Status'].map((header, index) => (
                      <th
                        key={header}
                        className={cn(
                          'px-4 py-2.5 text-[0.62rem] font-semibold uppercase tracking-[0.1em] text-[#7e93b5]',
                          index === 2 && 'text-right',
                        )}
                      >
                        {header}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {payouts.map((payout) => {
                    const platform = platformMap.get(payout.platformId)
                    return (
                      <tr key={payout.id} className="table-row border-b border-white/[0.04]">
                        <td className="px-4 py-3 font-mono text-[0.62rem] text-[#8ea3c2]">{payout.reference}</td>
                        <td className="px-4 py-3 text-[0.68rem] text-[#c8d8ed]">{platform?.name}</td>
                        <td className="px-4 py-3 text-right num text-[0.7rem] font-semibold text-mint">{money(payout.amount)}</td>
                        <td className="px-4 py-3 text-[0.64rem] text-[#8ea3c2]">{payout.method}</td>
                        <td className="px-4 py-3 font-mono text-[0.6rem] text-[#7e93b5]">{payout.destination}</td>
                        <td className="px-4 py-3 text-[0.62rem] text-[#7e93b5]">{shortDate(payout.requestedAt)}</td>
                        <td className="px-4 py-3">
                          <Badge tone={payout.status === 'paid' ? 'mint' : payout.status === 'processing' ? 'electric' : payout.status === 'available' ? 'amber' : 'coral'}>
                            {payout.status}
                          </Badge>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            <div className="border-t border-white/[0.06] px-4 py-2.5 text-[0.62rem] text-[#7e93b5]">
              Latest payout: {payouts[0] ? dateTime(payouts[0].requestedAt) : '—'}
            </div>
          </Panel>
        </FadeIn>
      )}
    </div>
  )
}
