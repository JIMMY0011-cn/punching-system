import { Clock3 } from 'lucide-react'
import type { ReadingRecord } from '../types'

interface ReadingHistoryProps {
  records: ReadingRecord[]
  loading: boolean
}

export function ReadingHistory({ records, loading }: ReadingHistoryProps) {
  const recent = records.slice(0, 5)

  return (
    <section className="mt-4 rounded-3xl bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-slate-900">最近阅读</h2>
        {records.length > 0 && (
          <span className="text-[11px] text-slate-400">共 {records.length} 条</span>
        )}
      </div>

      {loading ? (
        <p className="mt-3 text-xs text-slate-400">加载中…</p>
      ) : recent.length === 0 ? (
        <p className="mt-3 text-xs leading-relaxed text-slate-400">
          还没有阅读记录，读完一本书记得打卡。
        </p>
      ) : (
        <ul className="mt-3 space-y-2">
          {recent.map((record) => (
            <li key={record.id} className="rounded-2xl bg-slate-50 px-3.5 py-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-800">
                    {record.bookTitle}
                    {record.author && (
                      <span className="font-normal text-slate-400"> · {record.author}</span>
                    )}
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 text-[11px] text-slate-400">
                    <Clock3 className="h-3 w-3" />
                    {record.source === 'online' ? '在线阅读' : '手动记录'}
                    <span>·</span>
                    {record.minutes > 0 ? `${record.minutes} 分钟` : '未计时'}
                  </p>
                </div>
                <span className="shrink-0 text-[11px] tabular-nums text-slate-400">
                  {record.date.slice(5)}
                </span>
              </div>
              {record.notes && (
                <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-500">
                  {record.notes}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
