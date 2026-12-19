import { RotateCcw } from 'lucide-react'
import type { SessionSummary } from '../srs'
import type { AnswerResult } from '../types'

interface ResultViewProps {
  results: AnswerResult[]
  summary: SessionSummary
  checkedIn: boolean
  onRetryWrong: () => void
  onBack: () => void
  onHome: () => void
}

export function ResultView({
  results,
  summary,
  checkedIn,
  onRetryWrong,
  onBack,
  onHome,
}: ResultViewProps) {
  const wrong = results.filter((item) => !item.correct)

  return (
    <div className="min-h-dvh bg-[#f6f6fb] pb-12">
      <div className="mx-auto w-full max-w-md px-5 pt-10">
        <div
          className={`rounded-[28px] p-6 text-center text-white shadow-[0_20px_50px_-24px_rgba(70,57,196,0.8)] ${
            summary.pass
              ? 'bg-[linear-gradient(135deg,#10b981_0%,#059669_100%)]'
              : 'bg-[linear-gradient(135deg,#f59e0b_0%,#ea580c_100%)]'
          }`}
        >
          <p className="text-sm text-white/80">
            {summary.pass ? (checkedIn ? '今日打卡成功' : '本轮通过') : '还差一点'}
          </p>
          <p
            data-testid="result-score"
            className="mt-2 text-[56px] font-bold leading-none tabular-nums"
          >
            {summary.score}
            <span className="text-2xl">%</span>
          </p>
          <p className="mt-2 text-sm text-white/80">
            答对 {summary.correct} / {summary.total} 题
          </p>
          <p className="mt-4 text-sm leading-relaxed text-white/90">{summary.feedback}</p>
        </div>

        {wrong.length > 0 && (
          <section className="mt-5 rounded-2xl bg-white p-4 shadow-[0_8px_24px_-18px_rgba(15,23,42,0.35)] ring-1 ring-slate-100">
            <p className="text-sm font-semibold text-slate-700">需要再记一下的词</p>
            <div className="mt-3 space-y-2.5">
              {wrong.map((item) => (
                <div key={item.word.id} className="text-sm leading-relaxed">
                  <span className="font-medium text-slate-800">{item.word.word}</span>
                  {item.word.phonetic && (
                    <span className="ml-1.5 text-xs text-slate-400">{item.word.phonetic}</span>
                  )}
                  <span className="mt-0.5 block text-slate-500">{item.word.meaning}</span>
                </div>
              ))}
            </div>
            <p className="mt-3 text-xs text-slate-400">答错的词会留在今天的复习队列里。</p>
          </section>
        )}

        <div className="mt-6 space-y-3">
          {wrong.length > 0 && (
            <button
              type="button"
              onClick={onRetryWrong}
              data-testid="retry-wrong"
              className="flex h-12 w-full items-center justify-center gap-1.5 rounded-2xl bg-brand-600 text-[15px] font-medium text-white shadow-lg shadow-brand-600/25 transition active:scale-[0.98]"
            >
              <RotateCcw className="h-4 w-4" />
              再练错词
            </button>
          )}
          <button
            type="button"
            onClick={onBack}
            data-testid="back-to-books"
            className="h-12 w-full rounded-2xl bg-brand-50 text-[15px] font-medium text-brand-700 transition active:scale-[0.98]"
          >
            回到词本
          </button>
          <button
            type="button"
            onClick={onHome}
            className="h-12 w-full rounded-2xl text-[15px] font-medium text-slate-500 transition hover:bg-white"
          >
            返回首页
          </button>
        </div>
      </div>
    </div>
  )
}
