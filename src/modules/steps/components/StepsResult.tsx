import { Footprints } from 'lucide-react'

interface StepsResultProps {
  steps: number
  target: number
  passed: boolean
  feedback: string
  sourceLabel: string
  evidenceLabel: string
  onBack: () => void
  onHome: () => void
}

export function StepsResult({
  steps,
  target,
  passed,
  feedback,
  sourceLabel,
  evidenceLabel,
  onBack,
  onHome,
}: StepsResultProps) {
  return (
    <div className="min-h-dvh bg-[#f6f6fb] pb-12">
      <div className="mx-auto w-full max-w-md px-5 pt-10">
        <div
          className={`rounded-[28px] p-6 text-center text-white shadow-[0_20px_50px_-24px_rgba(70,57,196,0.8)] ${
            passed
              ? 'bg-[linear-gradient(135deg,#10b981_0%,#059669_100%)]'
              : 'bg-[linear-gradient(135deg,#f59e0b_0%,#ea580c_100%)]'
          }`}
        >
          <p data-testid="steps-result-status" className="text-sm text-white/80">
            {passed ? '今日打卡成功' : '未完成打卡'}
          </p>
          <p
            data-testid="steps-result-value"
            className="mt-2 flex items-baseline justify-center gap-1.5"
          >
            <span className="text-[52px] font-bold leading-none tabular-nums">
              {steps.toLocaleString()}
            </span>
            <span className="text-lg text-white/80">步</span>
          </p>
          <p className="mt-2 text-sm text-white/80">目标 {target.toLocaleString()} 步</p>
          <p className="mt-4 text-sm leading-relaxed text-white/90">{feedback}</p>
        </div>

        <div className="mt-5 rounded-2xl bg-white p-4 shadow-[0_8px_24px_-18px_rgba(15,23,42,0.35)] ring-1 ring-slate-100">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Footprints className="h-4 w-4 text-orange-400" />
            数据来源：{sourceLabel}
          </div>
          <p className="mt-1.5 text-xs text-slate-400">凭证：{evidenceLabel}</p>
        </div>

        <div className="mt-6 space-y-3">
          <button
            type="button"
            onClick={onBack}
            data-testid="steps-result-back"
            className="h-12 w-full rounded-2xl bg-brand-50 text-[15px] font-medium text-brand-700 transition active:scale-[0.98]"
          >
            返回修改
          </button>
          <button
            type="button"
            onClick={onHome}
            data-testid="steps-result-home"
            className="h-12 w-full rounded-2xl bg-brand-600 text-[15px] font-medium text-white shadow-lg shadow-brand-600/25 transition active:scale-[0.98]"
          >
            返回首页
          </button>
        </div>
      </div>
    </div>
  )
}
