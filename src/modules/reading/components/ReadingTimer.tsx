import { CheckCircle2, LoaderCircle, Pause, Play, RotateCcw } from 'lucide-react'
import { ProgressRing } from '../../../components/ProgressRing'

interface ReadingTimerProps {
  targetMinutes: number
  elapsedMs: number
  running: boolean
  reached: boolean
  alreadyDone: boolean
  completing: boolean
  error: string
  onStart: () => void
  onPause: () => void
  onReset: () => void
  onCheckin: (minutes: number) => void
}

function formatTime(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000))
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

export function ReadingTimer({
  targetMinutes,
  elapsedMs,
  running,
  reached,
  alreadyDone,
  completing,
  error,
  onStart,
  onPause,
  onReset,
  onCheckin,
}: ReadingTimerProps) {
  const targetMs = Math.max(1, targetMinutes) * 60 * 1000
  const progress = Math.min(1, elapsedMs / targetMs)
  const remainingMinutes = Math.max(1, Math.ceil((targetMs - elapsedMs) / 60000))

  return (
    <section className="relative overflow-hidden rounded-[28px] bg-[linear-gradient(135deg,#047857_0%,#059669_55%,#34d399_100%)] p-5 text-white shadow-[0_20px_50px_-24px_rgba(5,150,105,0.8)]">
      <div className="pointer-events-none absolute -right-10 -top-12 h-40 w-40 rounded-full bg-white/10" />
      <div className="pointer-events-none absolute -bottom-16 left-8 h-36 w-36 rounded-full bg-white/5" />

      <div className="relative flex items-center justify-between gap-4">
        <div>
          <p className="text-xs text-white/75">
            {running ? '正在计时' : reached ? '已读满目标' : '阅读计时'}
          </p>
          <p className="mt-2 text-[38px] font-semibold leading-none tabular-nums tracking-tight">
            {formatTime(elapsedMs)}
          </p>
          <p className="mt-2 text-xs text-white/75">
            目标 {String(targetMinutes).padStart(2, '0')}:00 · 切到别的标签页也会继续
          </p>
        </div>
        <ProgressRing value={progress} size={104} stroke={8}>
          <span className="text-[11px] text-white/75">已读</span>
          <span className="text-lg font-semibold tabular-nums">
            {Math.floor(progress * 100)}%
          </span>
        </ProgressRing>
      </div>

      <div className="relative mt-5 grid grid-cols-2 gap-2">
        {running ? (
          <button
            type="button"
            onClick={onPause}
            className="flex h-11 items-center justify-center gap-2 rounded-2xl bg-white text-sm font-semibold text-emerald-700 transition active:scale-[0.98]"
          >
            <Pause className="h-4 w-4" />
            暂停计时
          </button>
        ) : (
          <button
            type="button"
            onClick={onStart}
            className="flex h-11 items-center justify-center gap-2 rounded-2xl bg-white text-sm font-semibold text-emerald-700 transition active:scale-[0.98]"
          >
            <Play className="h-4 w-4" />
            {elapsedMs > 0 ? '继续计时' : '开始计时'}
          </button>
        )}
        <button
          type="button"
          onClick={onReset}
          className="flex h-11 items-center justify-center gap-2 rounded-2xl border border-white/30 bg-white/10 text-sm font-medium text-white transition active:scale-[0.98]"
        >
          <RotateCcw className="h-4 w-4" />
          重置
        </button>
      </div>

      {alreadyDone ? (
        <div className="relative mt-3 flex items-center justify-center gap-1.5 rounded-2xl bg-white/15 py-2.5 text-sm font-medium text-white">
          <CheckCircle2 className="h-4 w-4" />
          今日阅读已打卡
        </div>
      ) : (
        <button
          type="button"
          onClick={() => onCheckin(Math.max(targetMinutes, Math.floor(elapsedMs / 60000)))}
          disabled={!reached || completing}
          className="relative mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-2xl bg-white text-sm font-semibold text-emerald-700 transition active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-white/30 disabled:text-white/75"
        >
          {completing && <LoaderCircle className="h-4 w-4 animate-spin" />}
          {completing
            ? '正在打卡…'
            : reached
              ? '完成阅读打卡'
              : `再读 ${remainingMinutes} 分钟`}
        </button>
      )}

      {error && <p className="relative mt-2 text-center text-xs text-white/90">{error}</p>}
    </section>
  )
}
