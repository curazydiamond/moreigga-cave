import { motion } from 'framer-motion'
import type { ReactNode } from 'react'
import { cn, statusTone } from '../lib/format'

export function Panel({
  children,
  className,
  interactive = false,
  flat = false,
  id,
}: {
  children: ReactNode
  className?: string
  interactive?: boolean
  flat?: boolean
  id?: string
}) {
  return (
    <div id={id} className={cn(flat ? 'panel-flat' : 'panel', interactive && 'panel-interactive', className)}>
      {children}
    </div>
  )
}

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow: string
  title: string
  description?: string
  actions?: ReactNode
}) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <div className="text-[0.66rem] font-semibold uppercase tracking-[0.12em] text-[#8ea3c2]">{eyebrow}</div>
        <h1 className="display mt-1.5 text-[1.85rem] font-semibold leading-none text-[#eef6ff] sm:text-[2.1rem]">{title}</h1>
        {description && <p className="mt-2 max-w-2xl text-[0.78rem] leading-relaxed text-[#7e93b5]">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

export function SectionHeading({
  label,
  title,
  hint,
  actions,
}: {
  label?: string
  title: string
  hint?: string
  actions?: ReactNode
}) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div>
        {label && <div className="text-[0.62rem] font-semibold uppercase tracking-[0.12em] text-[#8ea3c2]">{label}</div>}
        <h2 className="display mt-1 text-[0.95rem] font-semibold text-[#dce8fa]">{title}</h2>
        {hint && <p className="mt-0.5 text-[0.68rem] text-[#7e93b5]">{hint}</p>}
      </div>
      {actions}
    </div>
  )
}

const toneClass: Record<string, string> = {
  mint: 'chip-mint',
  electric: 'chip-electric',
  amber: 'chip-amber',
  coral: 'chip-coral',
  steel: 'chip-steel',
}

export function Badge({ children, tone, className }: { children: ReactNode; tone?: string; className?: string }) {
  const resolved = tone ?? statusTone(String(children))
  return <span className={cn('chip', toneClass[resolved] ?? 'chip-steel', className)}>{children}</span>
}

export function Progress({
  value,
  color = '#5dffb2',
  height = 5,
  className,
}: {
  value: number
  color?: string
  height?: number
  className?: string
}) {
  return (
    <div className={cn('progress-track', className)} style={{ height }}>
      <div
        className="progress-fill"
        style={{
          width: `${Math.min(100, Math.max(0, value))}%`,
          background: color,
        }}
      />
    </div>
  )
}

export function PlatformGlyph({
  short,
  color,
  size = 30,
  className,
}: {
  short: string
  color: string
  size?: number
  className?: string
}) {
  return (
    <span
      className={cn('inline-grid shrink-0 place-items-center rounded-lg border font-semibold', className)}
      style={{
        width: size,
        height: size,
        fontSize: size * 0.32,
        color,
        borderColor: `${color}33`,
        background: `${color}12`,
      }}
      aria-hidden="true"
    >
      {short}
    </span>
  )
}

export function Tabs<T extends string>({
  tabs,
  value,
  onChange,
}: {
  tabs: { value: T; label: string; count?: number }[]
  value: T
  onChange: (value: T) => void
}) {
  return (
    <div className="inline-flex items-center gap-1 rounded-lg border border-white/[0.07] bg-white/[0.02] p-1">
      {tabs.map((tab) => (
        <button
          key={tab.value}
          type="button"
          onClick={() => onChange(tab.value)}
          className={cn(
            'rounded-md px-2.5 py-1.5 text-[0.66rem] font-semibold transition-colors',
            value === tab.value
              ? 'bg-white/[0.08] text-[#e6f1ff]'
              : 'text-[#7e93b5] hover:text-[#d8e7fb]',
          )}
        >
          {tab.label}
          {typeof tab.count === 'number' && <span className="ml-1.5 font-mono text-[0.58rem] text-[#7e93b5]">{tab.count}</span>}
        </button>
      ))}
    </div>
  )
}

export function FadeIn({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  )
}
