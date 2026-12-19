import { ArrowLeft, ArrowRight } from 'lucide-react'
import type { QueueItem } from '../types'

interface NewWordsPreviewProps {
  items: QueueItem[]
  reviewCount: number
  onStart: () => void
  onBack: () => void
}

export function NewWordsPreview({ items, reviewCount, onStart, onBack }: NewWordsPreviewProps) {
  return (
    <div className="min-h-dvh bg-[#f6f6fb] pb-32">
      <div className="mx-auto w-full max-w-md px-5 pt-8">
        <header className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-slate-500 shadow-sm ring-1 ring-slate-100"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <h1 className="text-lg font-semibold text-slate-800">今日新词</h1>
            <p className="text-xs text-slate-400">
              先混个脸熟，再去测试{reviewCount > 0 ? ` · 另有 ${reviewCount} 个到期复习` : ''}
            </p>
          </div>
        </header>

        <div className="mt-5 space-y-2.5">
          {items.map((item) => (
            <div
              key={item.word.id}
              className="rounded-2xl bg-white p-4 shadow-[0_8px_24px_-18px_rgba(15,23,42,0.35)] ring-1 ring-slate-100"
            >
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                <span className="text-lg font-semibold tracking-tight text-slate-900">
                  {item.word.word}
                </span>
                {item.word.phonetic && (
                  <span className="text-xs text-slate-400">{item.word.phonetic}</span>
                )}
              </div>
              <p className="mt-1 text-sm leading-relaxed text-slate-500">{item.word.meaning}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-20 bg-gradient-to-t from-[#f6f6fb] via-[#f6f6fb]/95 to-transparent px-5 pb-[max(env(safe-area-inset-bottom),1.25rem)] pt-6">
        <button
          type="button"
          onClick={onStart}
          data-testid="start-quiz"
          className="mx-auto flex h-12 w-full max-w-md items-center justify-center gap-1.5 rounded-2xl bg-brand-600 text-[15px] font-medium text-white shadow-lg shadow-brand-600/25 transition active:scale-[0.98]"
        >
          开始测试
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}
