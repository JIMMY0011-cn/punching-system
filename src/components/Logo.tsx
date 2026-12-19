import { useId } from 'react'

export function LogoMark({ className = 'h-14 w-14' }: { className?: string }) {
  const rawId = useId()
  const gradientId = `rigong-logo-${rawId.replace(/[^a-zA-Z0-9]/g, '')}`

  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={gradientId} x1="4" y1="2" x2="44" y2="46" gradientUnits="userSpaceOnUse">
          <stop stopColor="#7b76ff" />
          <stop offset="1" stopColor="#4639c4" />
        </linearGradient>
      </defs>
      <rect width="48" height="48" rx="14" fill={`url(#${gradientId})`} />
      <circle cx="24" cy="22" r="7" fill="white" fillOpacity="0.95" />
      <path d="M11 33h26" stroke="white" strokeOpacity="0.55" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M17 38h14" stroke="white" strokeOpacity="0.3" strokeWidth="3.2" strokeLinecap="round" />
    </svg>
  )
}
