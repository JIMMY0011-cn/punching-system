import { RefreshCw } from 'lucide-react'

interface ServerGateProps {
  message: string
  onRetry?: () => void
}

/** 启动时等待服务器确认登录态，或连不上服务器时的占位页 */
export function ServerGate({ message, onRetry }: ServerGateProps) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-[#f6f6fb] px-8 text-center">
      <p className="whitespace-pre-line text-sm leading-relaxed text-slate-500">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="flex items-center gap-1.5 rounded-full bg-brand-50 px-4 py-2 text-sm font-medium text-brand-700 transition active:scale-[0.98]"
        >
          <RefreshCw className="h-4 w-4" /> 重试
        </button>
      )}
    </div>
  )
}
