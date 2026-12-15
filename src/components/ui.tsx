import { motion } from 'framer-motion'
import type { ReactNode } from 'react'
import { useEffect, useId, useRef, useState } from 'react'
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react'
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
    <div
      id={id}
      className={cn(
        flat ? 'panel-flat' : 'panel',
        interactive && 'panel-interactive',
        className,
      )}
    >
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
        <div className="flex items-center gap-2">
          <span className="live-dot" />
          <span className="hud-label hud-label-mint">{eyebrow}</span>
        </div>
        <h1 className="display mt-2 text-[1.85rem] font-semibold leading-[1.06] text-[#edf5ff] sm:text-[2.3rem]">
          {title}
        </h1>
        {description && (
          <p className="mt-2 max-w-2xl text-[0.82rem] leading-relaxed text-[#8ea3c2]">{description}</p>
        )}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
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
        {label && <div className="hud-label">{label}</div>}
        <h2 className="display mt-1 text-[0.95rem] font-semibold tracking-tight text-[#dce8fa]">{title}</h2>
        {hint && <p className="mt-0.5 text-[0.7rem] text-[#7186a6]">{hint}</p>}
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

export function Badge({
  children,
  tone,
  className,
}: {
  children: ReactNode
  tone?: string
  className?: string
}) {
  const resolved = tone ?? statusTone(String(children))
  return <span className={cn('chip', toneClass[resolved] ?? 'chip-steel', className)}>{children}</span>
}

export function StatusDot({ tone = 'mint', pulse = false }: { tone?: string; pulse?: boolean }) {
  const colors: Record<string, string> = {
    mint: 'bg-mint shadow-[0_0_10px_rgba(93,255,178,0.8)]',
    electric: 'bg-electric shadow-[0_0_10px_rgba(61,183,255,0.8)]',
    amber: 'bg-amber shadow-[0_0_10px_rgba(255,209,102,0.8)]',
    coral: 'bg-coral shadow-[0_0_10px_rgba(255,122,144,0.8)]',
    steel: 'bg-steel',
  }
  return (
    <span className="relative inline-flex h-1.5 w-1.5 shrink-0">
      <span className={cn('h-1.5 w-1.5 rounded-full', colors[tone] ?? colors.steel)} />
      {pulse && (
        <span
          className={cn(
            'absolute inset-0 animate-ping rounded-full opacity-60',
            colors[tone] ?? colors.steel,
          )}
        />
      )}
    </span>
  )
}

export function Sparkline({
  data,
  color = '#5dffb2',
  width = 132,
  height = 38,
  fill = true,
  className,
}: {
  data: number[]
  color?: string
  width?: number
  height?: number
  fill?: boolean
  className?: string
}) {
  const id = useId().replace(/:/g, '')
  if (data.length < 2) return null
  const min = Math.min(...data)
  const max = Math.max(...data)
  const hasSignal = data.some((value) => value !== 0)
  const span = max - min || 1
  const points = data.map((value, index) => {
    const x = (index / (data.length - 1)) * width
    const y = hasSignal ? height - 3 - ((value - min) / span) * (height - 7) : height / 2
    return [x, y] as const
  })
  const line = points.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ')
  const area = `${line} L${width},${height} L0,${height} Z`
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className={cn('overflow-visible', className)} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-fill`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.22" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      {fill && <path d={area} fill={`url(#${id}-fill)`} />}
      <path d={line} fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      {hasSignal && (
        <circle
          cx={points[points.length - 1][0]}
          cy={points[points.length - 1][1]}
          r="2.1"
          fill={color}
          stroke="#050a12"
          strokeWidth="1"
        />
      )}
    </svg>
  )
}

export function MiniBars({ data, color = '#3db7ff' }: { data: number[]; color?: string }) {
  const max = Math.max(...data, 1)
  return (
    <div className="flex h-9 items-end gap-[3px]" aria-hidden="true">
      {data.map((value, i) => (
        <span
          key={i}
          className="w-[3px] rounded-sm"
          style={{
            height: `${Math.max(8, (value / max) * 100)}%`,
            background: `linear-gradient(to top, ${color}22, ${color}aa)`,
            boxShadow: i === data.length - 1 ? `0 0 8px ${color}88` : undefined,
          }}
        />
      ))}
    </div>
  )
}

export function Ring({
  value,
  size = 92,
  stroke = 5,
  color = '#5dffb2',
  track = 'rgba(90,122,170,0.18)',
  children,
}: {
  value: number
  size?: number
  stroke?: number
  color?: string
  track?: string
  children?: ReactNode
}) {
  const id = useId().replace(/:/g, '')
  const radius = (size - stroke) / 2
  const circumference = 2 * Math.PI * radius
  const offset = circumference * (1 - Math.min(100, Math.max(0, value)) / 100)
  return (
    <div className="relative inline-grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <defs>
          <linearGradient id={`${id}-ring`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={color} />
            <stop offset="100%" stopColor={color === '#5dffb2' ? '#3db7ff' : color} stopOpacity="0.55" />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke={track} strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={`url(#${id}-ring)`}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 900ms cubic-bezier(0.22,1,0.36,1)' }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center">{children}</div>
    </div>
  )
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
          background: `linear-gradient(90deg, ${color}88, ${color})`,
          boxShadow: `0 0 12px ${color}66`,
        }}
      />
    </div>
  )
}

export function Delta({ value, suffix = '%' }: { value: number; suffix?: string }) {
  const positive = value > 0.05
  const negative = value < -0.05
  const Icon = positive ? ArrowUpRight : negative ? ArrowDownRight : Minus
  return (
    <span
      className={cn(
        'inline-flex items-center gap-0.5 text-[0.68rem] font-bold',
        positive ? 'text-mint' : negative ? 'text-coral' : 'text-steel',
      )}
    >
      <Icon size={12} strokeWidth={2.4} />
      {Math.abs(value).toFixed(1)}
      {suffix}
    </span>
  )
}

export function AnimatedNumber({
  value,
  prefix = '',
  suffix = '',
  decimals = 0,
  compact = false,
  className,
}: {
  value: number
  prefix?: string
  suffix?: string
  decimals?: number
  compact?: boolean
  className?: string
}) {
  const [display, setDisplay] = useState(value)
  const fromRef = useRef(value)
  const rafRef = useRef(0)

  useEffect(() => {
    const from = fromRef.current
    const start = performance.now()
    const duration = 850
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / duration)
      const eased = 1 - Math.pow(1 - p, 3)
      setDisplay(from + (value - from) * eased)
      if (p < 1) rafRef.current = requestAnimationFrame(tick)
      else fromRef.current = value
    }
    rafRef.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafRef.current)
  }, [value])

  const formatted = new Intl.NumberFormat('en-US', {
    notation: compact ? 'compact' : 'standard',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(display)

  return (
    <span className={className}>
      {prefix}
      {formatted}
      {suffix}
    </span>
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
      className={cn('inline-grid shrink-0 place-items-center rounded-[9px] border font-bold', className)}
      style={{
        width: size,
        height: size,
        fontSize: size * 0.32,
        color,
        borderColor: `${color}44`,
        background: `linear-gradient(145deg, ${color}22, ${color}0a)`,
        boxShadow: `inset 0 1px 0 rgba(255,255,255,0.08), 0 0 18px -8px ${color}aa`,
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
    <div className="inline-flex items-center gap-1 rounded-xl border border-[rgba(130,163,220,0.13)] bg-[rgba(11,17,28,0.65)] p-1">
      {tabs.map((tab) => (
        <button
          key={tab.value}
          type="button"
          onClick={() => onChange(tab.value)}
          className={cn(
            'rounded-lg px-3 py-1.5 text-[0.7rem] font-bold uppercase tracking-[0.08em] transition-colors',
            value === tab.value
              ? 'bg-[rgba(93,255,178,0.12)] text-[#cbffe7] shadow-[inset_0_0_0_1px_rgba(93,255,178,0.16)]'
              : 'text-[#7e93b5] hover:text-[#d8e7fb]',
          )}
        >
          {tab.label}
          {typeof tab.count === 'number' && (
            <span className="ml-1.5 font-mono text-[0.7rem] text-[#6e83a2]">{tab.count}</span>
          )}
        </button>
      ))}
    </div>
  )
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('shimmer rounded-lg', className)} />
}

export function FadeIn({
  children,
  delay = 0,
  className,
}: {
  children: ReactNode
  delay?: number
  className?: string
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  )
}

export function ExternalLink({
  href,
  children,
  className,
}: {
  href: string
  children: ReactNode
  className?: string
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer noopener"
      className={cn('group inline-flex items-center gap-1 text-[#9ab0cf] transition-colors hover:text-mint', className)}
    >
      {children}
      <ArrowUpRight size={12} className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
    </a>
  )
}
