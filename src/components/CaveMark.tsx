import { useId } from 'react'

export function CaveMark({ className = 'h-9 w-9' }: { className?: string }) {
  const id = useId().replace(/:/g, '')
  return (
    <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-edge`} x1="7" y1="4" x2="42" y2="44" gradientUnits="userSpaceOnUse">
          <stop stopColor="#5dffb2" />
          <stop offset="0.48" stopColor="#3db7ff" />
          <stop offset="1" stopColor="#a06bff" />
        </linearGradient>
        <radialGradient id={`${id}-core`} cx="0" cy="0" r="1" gradientTransform="translate(24 24) rotate(90) scale(11)" gradientUnits="userSpaceOnUse">
          <stop stopColor="#e9fff7" />
          <stop offset="0.32" stopColor="#5dffb2" />
          <stop offset="1" stopColor="#0d3a44" stopOpacity="0.2" />
        </radialGradient>
        <filter id={`${id}-glow`} x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="1.8" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <path
        d="M24 2.8 42.4 13.4v21.2L24 45.2 5.6 34.6V13.4L24 2.8Z"
        stroke={`url(#${id}-edge)`}
        strokeWidth="1.1"
        fill="rgba(8,16,28,0.75)"
        filter={`url(#${id}-glow)`}
      />
      <path d="M24 8.4 37.6 16.2v16.6L24 40.4 10.4 32.8V16.2L24 8.4Z" stroke="rgba(120,163,235,0.35)" strokeWidth="0.7" />
      <path d="M15.4 31.4V20.8L24 15.7l8.6 5.1v10.6" stroke={`url(#${id}-edge)`} strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M18.6 31.4v-8.2L24 20l5.4 3.2v8.2" stroke="rgba(93,255,178,0.45)" strokeWidth="0.8" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="24" cy="25.5" r="4.1" fill={`url(#${id}-core)`} />
      <circle cx="24" cy="25.5" r="1.3" fill="#f2fffb" />
      <circle cx="24" cy="6.4" r="1" fill="#5dffb2" />
      <circle cx="40.2" cy="30.6" r="0.9" fill="#3db7ff" />
      <circle cx="8.1" cy="18.4" r="0.8" fill="#a06bff" />
    </svg>
  )
}
