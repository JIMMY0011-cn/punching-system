import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, ChevronRight, Plus, Trash2 } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { completeHabit, getHabits } from '../../lib/api'
import { NewBookModal } from './components/NewBookModal'
import { NewWordsPreview } from './components/NewWordsPreview'
import { QuizView } from './components/QuizView'
import { ResultView } from './components/ResultView'
import {
  applySessionResults,
  createCustomBook,
  deleteCustomBook,
  ensureSelectedBook,
  fetchVocabData,
  getBookProgress,
  getBooks,
  getTodayQueue,
  saveVocabState,
} from './api'
import { summarize, wordKey } from './srs'
import type { AnswerResult, QueueItem, VocabState, Word, WordBook } from './types'

type View = 'home' | 'preview' | 'quiz' | 'result'

interface NewBookInput {
  name: string
  description: string
  words: { word: string; meaning: string }[]
}

const EMPTY_STATE: VocabState = { selectedBookId: null, records: {} }

export default function VocabPage() {
  const { user, refreshUser } = useAuth()
  const navigate = useNavigate()

  const [state, setState] = useState<VocabState>(EMPTY_STATE)
  const [books, setBooks] = useState<WordBook[]>([])
  const [queue, setQueue] = useState<QueueItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [view, setView] = useState<View>('home')
  const [sessionItems, setSessionItems] = useState<QueueItem[]>([])
  const [results, setResults] = useState<AnswerResult[]>([])
  const [checkedIn, setCheckedIn] = useState(false)
  const [showNewBook, setShowNewBook] = useState(false)

  const currentBook = books.find((book) => book.id === state.selectedBookId)
  const currentProgress = currentBook ? getBookProgress(state, currentBook) : null
  const newCount = queue.filter((item) => item.isNew).length
  const reviewCount = queue.filter((item) => !item.isNew).length

  const pool = useMemo<Word[]>(() => {
    const seen = new Set<string>()
    const words: Word[] = []
    for (const book of books) {
      for (const word of book.words) {
        const key = wordKey(word.word)
        if (seen.has(key)) continue
        seen.add(key)
        words.push(word)
      }
    }
    return words
  }, [books])

  const load = async () => {
    const data = await fetchVocabData()
    const nextBooks = getBooks(data.customBooks)
    const nextState = ensureSelectedBook(data.state, nextBooks)
    if (nextState !== data.state) {
      await saveVocabState(nextState)
    }
    setBooks(nextBooks)
    setState(nextState)
    setQueue(getTodayQueue(nextState, nextBooks))
    setError('')
  }

  useEffect(() => {
    if (!user) return
    let cancelled = false
    setLoading(true)
    load()
      .catch(() => {
        if (!cancelled) setError('加载词本失败，请检查网络')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id])

  if (!user) return null

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#f6f6fb] text-sm text-slate-400">
        正在加载词本…
      </div>
    )
  }

  const retry = () => {
    setError('')
    setLoading(true)
    load()
      .catch(() => setError('加载词本失败，请检查网络'))
      .finally(() => setLoading(false))
  }

  const refresh = async () => {
    try {
      await load()
    } catch {
      setError('刷新词本失败，请稍后重试')
    }
  }

  const startSession = () => {
    if (queue.length === 0) return
    setSessionItems(queue)
    setResults([])
    setCheckedIn(false)
    setView(queue.some((item) => item.isNew) ? 'preview' : 'quiz')
  }

  const handleSelectBook = async (bookId: string) => {
    if (bookId === state.selectedBookId) return
    try {
      const nextState: VocabState = { ...state, selectedBookId: bookId }
      await saveVocabState(nextState)
      setState(nextState)
      setQueue(getTodayQueue(nextState, books))
      setError('')
    } catch {
      setError('切换词本失败，请稍后重试')
    }
  }

  const handleCreateBook = async (input: NewBookInput) => {
    await createCustomBook(input)
    setShowNewBook(false)
    await refresh()
  }

  const handleDeleteBook = async (book: WordBook) => {
    if (!window.confirm(`确定删除词本「${book.name}」吗？`)) return
    try {
      await deleteCustomBook(book.id)
      await refresh()
    } catch {
      setError('删除词本失败，请稍后重试')
    }
  }

  const handleFinish = async (answers: AnswerResult[]) => {
    try {
      const summary = summarize(answers)
      const nextState = applySessionResults(
        state,
        answers.map((item) => ({ word: item.word.word, correct: item.correct })),
      )
      await saveVocabState(nextState)
      setState(nextState)

      let done = summary.pass
      if (summary.pass) {
        const habits = await getHabits()
        const vocabHabit = habits.find((habit) => habit.type === 'vocab')
        if (vocabHabit) {
          await completeHabit(vocabHabit.id)
          await refreshUser()
        } else {
          done = false
        }
      }

      setResults(answers)
      setCheckedIn(done)
      setView('result')
      await refresh()
    } catch {
      setError('保存学习进度失败，请检查网络后重试')
      setView('home')
    }
  }

  const handleRetryWrong = () => {
    const wrongItems = results
      .filter((item) => !item.correct)
      .map((item) => ({ word: item.word, isNew: false }))
    if (wrongItems.length === 0) return
    setSessionItems(wrongItems)
    setResults([])
    setView('quiz')
  }

  if (view === 'preview') {
    return (
      <NewWordsPreview
        items={sessionItems.filter((item) => item.isNew)}
        reviewCount={sessionItems.filter((item) => !item.isNew).length}
        onStart={() => setView('quiz')}
        onBack={() => setView('home')}
      />
    )
  }

  if (view === 'quiz') {
    return (
      <QuizView
        items={sessionItems}
        pool={pool}
        onFinish={handleFinish}
        onExit={() => setView('home')}
      />
    )
  }

  if (view === 'result') {
    return (
      <ResultView
        results={results}
        summary={summarize(results)}
        checkedIn={checkedIn}
        onRetryWrong={handleRetryWrong}
        onBack={() => {
          setView('home')
          refresh()
        }}
        onHome={() => navigate('/')}
      />
    )
  }

  return (
    <div className="min-h-dvh bg-[#f6f6fb] pb-12">
      <div className="mx-auto w-full max-w-md px-5 pt-8">
        <header className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/')}
            data-testid="vocab-back"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-slate-500 shadow-sm ring-1 ring-slate-100"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <h1 className="text-lg font-semibold text-slate-800">背单词</h1>
            <p className="text-xs text-slate-400">选一个词本，按间隔复习</p>
          </div>
        </header>

        {error && (
          <div className="mt-4 flex items-center justify-between gap-3 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-600">
            <span>{error}</span>
            <button type="button" onClick={retry} className="shrink-0 font-medium">
              重试
            </button>
          </div>
        )}

        {currentBook && currentProgress && (
          <section className="animate-rise mt-6 overflow-hidden rounded-[28px] bg-white shadow-[0_20px_50px_-28px_rgba(70,57,196,0.5)] ring-1 ring-slate-100">
            <div
              className="relative p-5 text-white"
              style={{
                background: `linear-gradient(135deg, ${currentBook.color} 0%, ${currentBook.color}b3 100%)`,
              }}
            >
              <div className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full bg-white/10" />
              <div className="relative">
                <p className="text-xs text-white/70">当前词本</p>
                <h2 className="mt-1 text-xl font-bold">{currentBook.name}</h2>
                <p className="mt-1 text-xs text-white/80">{currentBook.description}</p>
                <div className="mt-4 flex items-center gap-3">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/25">
                    <div
                      className="h-full rounded-full bg-white transition-all"
                      style={{ width: `${currentProgress.percent}%` }}
                    />
                  </div>
                  <span className="text-xs tabular-nums text-white/80">
                    {currentProgress.learned}/{currentProgress.total}
                  </span>
                </div>
              </div>
            </div>

            <div className="p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs text-slate-400">待学</p>
                  <p className="mt-1 text-sm font-semibold text-slate-800">
                    {queue.length > 0 ? `新词 ${newCount} · 复习 ${reviewCount}` : '今日已学完'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={startSession}
                  disabled={queue.length === 0}
                  data-testid="start-study"
                  className="flex h-11 shrink-0 items-center gap-1 rounded-2xl bg-brand-600 px-4 text-sm font-medium text-white shadow-lg shadow-brand-600/20 transition active:scale-[0.98] disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none"
                >
                  {queue.length > 0 ? '开始学习' : '明天再来'}
                  {queue.length > 0 && <ChevronRight className="h-4 w-4" />}
                </button>
              </div>

              {queue.length === 0 && (
                <p className="mt-2 text-xs leading-relaxed text-slate-400">
                  这个词本的词都学完啦，明天再来复习；也可以切换其他词本。
                </p>
              )}
              {currentProgress.due > 0 && queue.length > 0 && (
                <p className="mt-2 text-xs text-slate-400">
                  其中有 {currentProgress.due} 个到期复习词，答错的词会留在当天重练。
                </p>
              )}
            </div>
          </section>
        )}

        <section className="mt-7">
          <div className="flex items-center justify-between">
            <h2 className="text-[15px] font-semibold text-slate-800">我的词本</h2>
            <button
              type="button"
              onClick={() => setShowNewBook(true)}
              data-testid="new-book"
              className="flex items-center gap-1 rounded-full bg-brand-50 px-3 py-1.5 text-xs font-medium text-brand-700 transition active:scale-[0.98]"
            >
              <Plus className="h-3.5 w-3.5" />
              新建词本
            </button>
          </div>

          <div className="mt-3 space-y-2.5">
            {books.map((book) => {
              const progress = getBookProgress(state, book)
              const selected = book.id === state.selectedBookId
              return (
                <div
                  key={book.id}
                  className={`flex items-center gap-3 rounded-2xl bg-white p-4 ring-1 transition ${
                    selected
                      ? 'shadow-[0_10px_28px_-20px_rgba(70,57,196,0.6)] ring-brand-300'
                      : 'ring-slate-100'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleSelectBook(book.id)}
                    className="flex min-w-0 flex-1 items-center gap-3 text-left"
                  >
                    <span
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-sm font-bold text-white"
                      style={{ backgroundColor: book.color }}
                    >
                      {book.name.slice(0, 1)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-1.5">
                        <span className="truncate text-sm font-semibold text-slate-800">
                          {book.name}
                        </span>
                        {selected && (
                          <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-medium text-brand-700">
                            使用中
                          </span>
                        )}
                        {book.isCustom && (
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] text-slate-500">
                            自定义
                          </span>
                        )}
                      </span>
                      <span className="mt-1 block truncate text-xs text-slate-400">
                        {progress.learned}/{progress.total} 已学
                        {progress.due > 0 ? ` · ${progress.due} 待复习` : ''}
                      </span>
                    </span>
                  </button>
                  {book.isCustom && (
                    <button
                      type="button"
                      onClick={() => handleDeleteBook(book)}
                      aria-label={`删除词本 ${book.name}`}
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-slate-300 transition hover:bg-rose-50 hover:text-rose-500"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              )
            })}
          </div>
        </section>

        <section className="mt-7 rounded-2xl bg-white p-4 ring-1 ring-slate-100">
          <p className="text-xs font-medium text-slate-500">间隔复习</p>
          <p className="mt-1 text-xs leading-relaxed text-slate-400">
            答对的词会按 1 → 2 → 4 → 7 → 15 → 30
            天逐步拉长复习间隔；答错的词留在当天，可以立刻重练。每次最多学 10 个新词。
          </p>
        </section>
      </div>

      {showNewBook && (
        <NewBookModal onClose={() => setShowNewBook(false)} onCreate={handleCreateBook} />
      )}
    </div>
  )
}
