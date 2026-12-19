import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  Globe2,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { getHabits } from '../../lib/api'
import { toDateKey } from '../../lib/date'
import { readJson, writeJson } from '../../lib/storage'
import type { Habit } from '../../lib/types'
import { checkinReading, getReadingRecords } from './api'
import { DEFAULT_READING_URL } from './ai'
import { AiChat } from './components/AiChat'
import { BookCheckin } from './components/BookCheckin'
import { ReadingHistory } from './components/ReadingHistory'
import { ReadingTimer } from './components/ReadingTimer'
import type { ReadingRecord } from './types'
import { useReadingTimer } from './useReadingTimer'

export default function ReadingPage() {
  const { user, refreshUser } = useAuth()
  const navigate = useNavigate()
  const userId = user?.id ?? 'guest'
  const today = toDateKey(new Date())

  const [tab, setTab] = useState<'online' | 'ai'>('online')
  const [habit, setHabit] = useState<Habit | null>(null)
  const [records, setRecords] = useState<ReadingRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  const [bookTitle, setBookTitle] = useState(() => {
    const saved = readJson<{ bookTitle?: string; author?: string } | null>(
      `reading:book:${userId}`,
      null,
    )
    return typeof saved?.bookTitle === 'string' ? saved.bookTitle : ''
  })
  const [author, setAuthor] = useState(() => {
    const saved = readJson<{ bookTitle?: string; author?: string } | null>(
      `reading:book:${userId}`,
      null,
    )
    return typeof saved?.author === 'string' ? saved.author : ''
  })
  const [notes, setNotes] = useState('')

  const [readingUrl, setReadingUrl] = useState(() => {
    const saved = readJson<unknown>('reading:url', DEFAULT_READING_URL)
    return typeof saved === 'string' ? saved : DEFAULT_READING_URL
  })
  const [urlError, setUrlError] = useState('')

  const [onlineSubmitting, setOnlineSubmitting] = useState(false)
  const [onlineError, setOnlineError] = useState('')
  const [onlineSuccess, setOnlineSuccess] = useState('')

  const [bookSubmitting, setBookSubmitting] = useState(false)
  const [bookError, setBookError] = useState('')
  const [bookSuccess, setBookSuccess] = useState('')

  const targetMinutes = habit?.target ?? 20
  const alreadyDone = habit?.doneDates.includes(today) ?? false
  const timer = useReadingTimer(userId, targetMinutes)

  const loadReadingData = useCallback(async () => {
    setLoading(true)
    try {
      const [habits, nextRecords] = await Promise.all([getHabits(), getReadingRecords()])
      setHabit(habits.find((item) => item.type === 'reading') ?? null)
      setRecords(nextRecords)
      setLoadError('')
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : '阅读数据加载失败')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!user) return
    void loadReadingData()
  }, [user?.id, loadReadingData])

  useEffect(() => {
    if (userId === 'guest') return
    writeJson(`reading:book:${userId}`, { bookTitle, author })
  }, [bookTitle, author, userId])

  const handleReadingUrlChange = (value: string) => {
    setReadingUrl(value)
    setUrlError('')
    writeJson('reading:url', value)
  }

  const handleRestoreDefault = () => {
    setReadingUrl(DEFAULT_READING_URL)
    setUrlError('')
    writeJson('reading:url', DEFAULT_READING_URL)
  }

  const handleOpenReading = () => {
    const url = readingUrl.trim()
    if (!/^https?:\/\//i.test(url)) {
      setUrlError('请输入以 http:// 或 https:// 开头的阅读网址')
      return
    }
    setUrlError('')
    window.open(url, '_blank', 'noopener,noreferrer')
    timer.start()
  }

  const handleOnlineCheckin = async (minutes: number) => {
    if (onlineSubmitting) return
    setOnlineSubmitting(true)
    setOnlineError('')
    setOnlineSuccess('')
    try {
      await checkinReading({
        bookTitle: bookTitle.trim() || '在线阅读',
        author: author.trim(),
        notes: '',
        minutes,
        source: 'online',
      })
      await refreshUser()
      await loadReadingData()
      setOnlineSuccess('阅读打卡成功，今日阅读已完成')
    } catch (error) {
      setOnlineError(error instanceof Error ? error.message : '阅读打卡失败，请稍后再试')
    } finally {
      setOnlineSubmitting(false)
    }
  }

  const handleBookCheckin = async () => {
    const title = bookTitle.trim()
    if (!title) {
      setBookError('请先填写书名')
      return
    }
    if (bookSubmitting) return
    setBookSubmitting(true)
    setBookError('')
    setBookSuccess('')
    try {
      await checkinReading({
        bookTitle: title,
        author: author.trim(),
        notes: notes.trim(),
        minutes: 0,
        source: 'book',
      })
      await refreshUser()
      await loadReadingData()
      setBookSuccess(alreadyDone ? '已保存这本书的阅读记录' : '阅读打卡成功，今日阅读已完成')
    } catch (error) {
      setBookError(error instanceof Error ? error.message : '阅读打卡失败，请稍后再试')
    } finally {
      setBookSubmitting(false)
    }
  }

  if (!user) return null

  return (
    <div className="min-h-dvh bg-[#f6f6fb] pb-16">
      <div className="mx-auto w-full max-w-md px-5 pt-8">
        <header className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-slate-600 shadow-sm"
            aria-label="返回首页"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div>
            <h1 className="text-[22px] font-bold tracking-tight text-slate-900">阅读</h1>
            <p className="text-xs text-slate-400">20 分钟 · 记录在读的书 · AI 伴读</p>
          </div>
        </header>

        {loadError && (
          <div className="mt-4 rounded-2xl bg-rose-50 px-4 py-3 text-xs text-rose-600">
            {loadError}
            <button
              type="button"
              onClick={() => void loadReadingData()}
              className="ml-2 font-medium underline"
            >
              重试
            </button>
          </div>
        )}

        <section className="mt-5 rounded-3xl bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <BookOpen className="h-4 w-4 text-emerald-500" />
              今天在读
            </h2>
            {alreadyDone && (
              <span className="flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-600">
                <CheckCircle2 className="h-3.5 w-3.5" />
                今日已打卡
              </span>
            )}
          </div>

          <div className="mt-4 space-y-3">
            <label className="block">
              <span className="text-xs text-slate-500">书名</span>
              <input
                value={bookTitle}
                onChange={(event) => setBookTitle(event.target.value)}
                maxLength={120}
                placeholder="例如：活着"
                className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-emerald-400 focus:bg-white focus:ring-2 focus:ring-emerald-100"
              />
            </label>
            <label className="block">
              <span className="text-xs text-slate-500">作者（可选）</span>
              <input
                value={author}
                onChange={(event) => setAuthor(event.target.value)}
                maxLength={80}
                placeholder="例如：余华"
                className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-emerald-400 focus:bg-white focus:ring-2 focus:ring-emerald-100"
              />
            </label>
          </div>

          <p className="mt-3 text-[11px] leading-relaxed text-slate-400">
            书名会用于阅读记录和 AI 对话；在线阅读时可以不填，记录会显示为「在线阅读」。
          </p>
        </section>

        <div className="mt-5 grid grid-cols-2 rounded-2xl bg-slate-200/60 p-1">
          <button
            type="button"
            onClick={() => setTab('online')}
            className={`h-10 rounded-xl text-sm font-medium transition ${
              tab === 'online' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
            }`}
          >
            在线阅读
          </button>
          <button
            type="button"
            onClick={() => setTab('ai')}
            className={`h-10 rounded-xl text-sm font-medium transition ${
              tab === 'ai' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
            }`}
          >
            读一本书
          </button>
        </div>

        {tab === 'online' ? (
          <div className="mt-4 space-y-4">
            <section className="rounded-3xl bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between gap-3">
                <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <Globe2 className="h-4 w-4 text-emerald-500" />
                  在线阅读网址
                </h2>
                <button
                  type="button"
                  onClick={handleRestoreDefault}
                  className="shrink-0 text-xs text-slate-400 hover:text-slate-600"
                >
                  恢复默认
                </button>
              </div>

              <div className="mt-3 flex gap-2">
                <input
                  value={readingUrl}
                  onChange={(event) => handleReadingUrlChange(event.target.value)}
                  placeholder="https://..."
                  className="h-11 min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-emerald-400 focus:bg-white focus:ring-2 focus:ring-emerald-100"
                />
                <button
                  type="button"
                  onClick={handleOpenReading}
                  className="flex h-11 shrink-0 items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 text-sm font-medium text-white shadow-lg shadow-emerald-600/20 transition active:scale-[0.97]"
                >
                  <ExternalLink className="h-4 w-4" />
                  打开
                </button>
              </div>

              <p className="mt-2 text-[11px] leading-relaxed text-slate-400">
                默认是 Project Gutenberg（公版书），可换成你常用的阅读网站；请使用你有权访问的站点。打开后会开始计时，切到别的标签页也会继续。
              </p>
              {urlError && <p className="mt-2 text-xs text-rose-600">{urlError}</p>}
            </section>

            <ReadingTimer
              targetMinutes={targetMinutes}
              elapsedMs={timer.elapsedMs}
              running={timer.running}
              reached={timer.reached}
              alreadyDone={alreadyDone}
              completing={onlineSubmitting}
              error={onlineError}
              onStart={timer.start}
              onPause={timer.pause}
              onReset={timer.reset}
              onCheckin={handleOnlineCheckin}
            />

            {onlineSuccess && (
              <p className="flex items-center gap-1.5 rounded-2xl bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-700">
                <CheckCircle2 className="h-4 w-4" />
                {onlineSuccess}
              </p>
            )}
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            <BookCheckin
              bookTitle={bookTitle}
              author={author}
              notes={notes}
              onNotesChange={setNotes}
              submitting={bookSubmitting}
              error={bookError}
              success={bookSuccess}
              alreadyDone={alreadyDone}
              onSubmit={handleBookCheckin}
            />
            <AiChat bookTitle={bookTitle} author={author} />
          </div>
        )}

        <ReadingHistory records={records} loading={loading} />
      </div>
    </div>
  )
}
