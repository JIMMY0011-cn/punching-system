import { useMemo, useState } from 'react'
import { Check, X } from 'lucide-react'
import { buildOptions } from '../srs'
import type { AnswerResult, QueueItem, Word } from '../types'

interface QuizViewProps {
  items: QueueItem[]
  pool: Word[]
  onFinish: (results: AnswerResult[]) => void
  onExit: () => void
}

export function QuizView({ items, pool, onFinish, onExit }: QuizViewProps) {
  const [index, setIndex] = useState(0)
  const [selected, setSelected] = useState<string | null>(null)
  const [results, setResults] = useState<AnswerResult[]>([])

  const item = items[index]
  const options = useMemo(() => (item ? buildOptions(item.word, pool) : []), [item, pool])

  if (!item) return null

  const isLast = index === items.length - 1
  const isCorrect = selected === item.word.meaning

  const choose = (option: string) => {
    if (selected) return
    setSelected(option)
    setResults((previous) => [
      ...previous,
      { word: item.word, correct: option === item.word.meaning },
    ])
  }

  const next = () => {
    if (isLast) {
      onFinish(results)
      return
    }
    setIndex((previous) => previous + 1)
    setSelected(null)
  }

  return (
    <div className="min-h-dvh bg-[#f6f6fb] pb-12">
      <div className="mx-auto w-full max-w-md px-5 pt-8">
        <header className="flex items-center justify-between">
          <button
            type="button"
            onClick={onExit}
            className="rounded-full px-3 py-1.5 text-xs font-medium text-slate-400 transition hover:bg-white"
          >
            退出
          </button>
          <p className="text-xs font-medium tabular-nums text-slate-400">
            {index + 1} / {items.length}
          </p>
          <span className="w-12" />
        </header>

        <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-slate-200/80">
          <div
            className="h-full rounded-full bg-brand-500 transition-all duration-300"
            style={{ width: `${((index + 1) / items.length) * 100}%` }}
          />
        </div>

        <div className="mt-9 text-center">
          <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-slate-400">
            {item.isNew ? '新词' : '到期复习'}
          </p>
          <h1
            data-testid="quiz-word"
            className="mt-3 text-[34px] font-bold tracking-tight text-slate-900"
          >
            {item.word.word}
          </h1>
          {item.word.phonetic && (
            <p className="mt-1.5 text-sm text-slate-400">{item.word.phonetic}</p>
          )}
        </div>

        <p className="mt-8 text-sm font-medium text-slate-600">选择正确的释义</p>
        <div className="mt-3 space-y-2.5">
          {options.map((option) => {
            const optionIsCorrect = option === item.word.meaning
            const optionIsChosen = option === selected
            let tone = 'border-slate-200 bg-white hover:border-brand-300 hover:bg-brand-50/40'
            if (selected) {
              if (optionIsCorrect) {
                tone = 'border-emerald-400 bg-emerald-50 text-emerald-700'
              } else if (optionIsChosen) {
                tone = 'border-rose-300 bg-rose-50 text-rose-600'
              } else {
                tone = 'border-slate-100 bg-white text-slate-400'
              }
            }

            return (
              <button
                key={option}
                type="button"
                data-testid="quiz-option"
                onClick={() => choose(option)}
                disabled={selected !== null}
                className={`flex w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3.5 text-left text-[15px] leading-snug transition active:scale-[0.99] disabled:cursor-default ${tone}`}
              >
                <span>{option}</span>
                {selected && optionIsCorrect && <Check className="h-5 w-5 shrink-0" />}
                {selected && optionIsChosen && !optionIsCorrect && (
                  <X className="h-5 w-5 shrink-0" />
                )}
              </button>
            )
          })}
        </div>

        {selected && (
          <div className="animate-rise mt-5 rounded-2xl bg-white p-4 shadow-[0_8px_24px_-18px_rgba(15,23,42,0.35)] ring-1 ring-slate-100">
            <p className={`text-sm font-semibold ${isCorrect ? 'text-emerald-600' : 'text-rose-600'}`}>
              {isCorrect ? '答对了' : '答错了'}
            </p>
            <p className="mt-1 text-sm leading-relaxed text-slate-500">
              <span className="font-medium text-slate-700">{item.word.word}</span>
              {item.word.phonetic && <span className="ml-1.5 text-slate-400">{item.word.phonetic}</span>}
              <span className="mt-0.5 block">{item.word.meaning}</span>
            </p>
            <button
              type="button"
              onClick={next}
              data-testid="quiz-next"
              className="mt-4 flex h-11 w-full items-center justify-center rounded-2xl bg-brand-600 text-sm font-medium text-white transition active:scale-[0.98]"
            >
              {isLast ? '查看结果' : '下一题'}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
