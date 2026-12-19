import { CheckCircle2, NotebookPen } from 'lucide-react'
import { Button } from '../../../components/Button'

interface BookCheckinProps {
  bookTitle: string
  author: string
  notes: string
  onNotesChange: (value: string) => void
  submitting: boolean
  error: string
  success: string
  alreadyDone: boolean
  onSubmit: () => void
}

export function BookCheckin({
  bookTitle,
  author,
  notes,
  onNotesChange,
  submitting,
  error,
  success,
  alreadyDone,
  onSubmit,
}: BookCheckinProps) {
  const title = bookTitle.trim()
  const authorName = author.trim()

  return (
    <section className="rounded-3xl bg-white p-5 shadow-sm">
      <div className="flex items-center gap-2">
        <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
          <NotebookPen className="h-4 w-4" />
        </span>
        <h2 className="text-sm font-semibold text-slate-900">记录这本书</h2>
      </div>

      <p className="mt-2 text-xs text-slate-400">
        {title
          ? `《${title}》${authorName ? ` · ${authorName}` : ''}`
          : '先在上面填写书名，再记录这本书。'}
      </p>

      <label className="mt-4 block">
        <span className="text-xs text-slate-500">读书笔记（可选）</span>
        <textarea
          value={notes}
          onChange={(event) => onNotesChange(event.target.value)}
          maxLength={1000}
          rows={3}
          placeholder="记一句想留下的话，或者一个还没想明白的问题…"
          className="mt-1.5 w-full resize-none rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-emerald-400 focus:bg-white focus:ring-2 focus:ring-emerald-100"
        />
      </label>

      <Button
        type="button"
        loading={submitting}
        disabled={!title}
        onClick={onSubmit}
        className="mt-4"
      >
        {alreadyDone ? '再记录一本' : '打卡这本书'}
      </Button>

      {alreadyDone && (
        <p className="mt-2 text-[11px] text-slate-400">
          今日阅读已打卡，仍可以继续记录今天读过的书。
        </p>
      )}

      {success && (
        <p className="mt-3 flex items-center gap-1.5 text-xs text-emerald-600">
          <CheckCircle2 className="h-3.5 w-3.5" />
          {success}
        </p>
      )}
      {error && <p className="mt-3 text-xs text-rose-600">{error}</p>}
    </section>
  )
}
