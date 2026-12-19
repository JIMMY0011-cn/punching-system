import type { InputHTMLAttributes } from 'react'
import type { LucideIcon } from 'lucide-react'

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string
  icon: LucideIcon
  error?: string
}

export function Input({ label, icon: Icon, error, className = '', ...rest }: InputProps) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-slate-600">{label}</span>
      <span className="relative block">
        <Icon className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-slate-400" />
        <input
          {...rest}
          className={`h-12 w-full rounded-2xl border bg-white pl-10 pr-4 text-[15px] text-slate-800 outline-none transition focus:ring-4 ${
            error
              ? 'border-rose-300 focus:border-rose-400 focus:ring-rose-100'
              : 'border-slate-200 focus:border-brand-400 focus:ring-brand-100'
          } ${className}`}
        />
      </span>
      {error && <span className="mt-1.5 block text-xs text-rose-500">{error}</span>}
    </label>
  )
}
