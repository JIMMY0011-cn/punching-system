const SIZES = {
  sm: 'h-8 w-8 text-xs',
  md: 'h-11 w-11 text-sm',
  lg: 'h-16 w-16 text-xl',
} as const

export function Avatar({
  name,
  color,
  size = 'md',
}: {
  name: string
  color: string
  size?: keyof typeof SIZES
}) {
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white shadow-sm ${SIZES[size]}`}
      style={{ backgroundColor: color }}
      aria-hidden="true"
    >
      {name.trim().slice(0, 1).toUpperCase()}
    </span>
  )
}
