export function CaveMark({ className = 'h-9 w-9' }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} fill="none" aria-hidden="true">
      <rect x="0.75" y="0.75" width="38.5" height="38.5" rx="11" fill="#0c1524" stroke="#2a3a55" strokeWidth="1.5" />
      <path
        d="M11 28.5V20.5C11 15.8 15 12 20 12C25 12 29 15.8 29 20.5V28.5"
        stroke="#9db9ff"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <circle cx="20" cy="24.5" r="3" fill="#5dffb2" />
    </svg>
  )
}
