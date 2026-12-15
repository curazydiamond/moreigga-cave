import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

export function EmptyState({
  icon: Icon,
  title,
  body,
  action,
  compact = false,
}: {
  icon: LucideIcon
  title: string
  body: string
  action?: ReactNode
  compact?: boolean
}) {
  return (
    <div className={`flex flex-col items-center justify-center text-center ${compact ? 'py-8' : 'py-12'}`}>
      <span className="grid h-11 w-11 place-items-center rounded-xl border border-white/8 bg-white/[0.025] text-[#8fa5c4]">
        <Icon size={19} />
      </span>
      <div className="mt-3 text-[0.78rem] font-semibold text-[#cfe0f6]">{title}</div>
      <p className="mt-1 max-w-sm text-[0.64rem] leading-relaxed text-[#7e93b5]">{body}</p>
      {action && <div className="mt-3 flex flex-wrap items-center justify-center gap-2">{action}</div>}
    </div>
  )
}
