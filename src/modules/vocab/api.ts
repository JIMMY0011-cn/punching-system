import { request } from '../../lib/api'
import { BUILTIN_BOOKS } from './data'
import { DAILY_NEW_LIMIT, applyAnswer, isDue, todayKey, wordKey } from './srs'
import type { QueueItem, VocabState, Word, WordBook } from './types'

export interface VocabData {
  state: VocabState
  customBooks: WordBook[]
}

export async function fetchVocabData(): Promise<VocabData> {
  const data = await request<VocabData>('/vocab')
  return {
    state: data.state ?? { selectedBookId: null, records: {} },
    customBooks: Array.isArray(data.customBooks) ? data.customBooks : [],
  }
}

export async function saveVocabState(state: VocabState): Promise<void> {
  await request('/vocab/state', {
    method: 'PUT',
    body: JSON.stringify(state),
  })
}

export async function createCustomBook(input: {
  name: string
  description: string
  words: { word: string; meaning: string }[]
}): Promise<WordBook> {
  const data = await request<{ book: WordBook }>('/vocab/books', {
    method: 'POST',
    body: JSON.stringify(input),
  })
  return data.book
}

export async function deleteCustomBook(bookId: string): Promise<void> {
  await request(`/vocab/books/${encodeURIComponent(bookId)}`, { method: 'DELETE' })
}

export function getBooks(customBooks: WordBook[]): WordBook[] {
  return [...BUILTIN_BOOKS, ...customBooks]
}

/** 保证选中的词本仍然存在，否则回落到第一个词本 */
export function ensureSelectedBook(state: VocabState, books: WordBook[]): VocabState {
  if (!state.selectedBookId || !books.some((book) => book.id === state.selectedBookId)) {
    return { ...state, selectedBookId: books[0]?.id ?? null }
  }
  return state
}

export function getBook(books: WordBook[], bookId: string | null): WordBook | undefined {
  return books.find((book) => book.id === bookId)
}

/** 今日队列：先放新词，再放到期复习词 */
export function getTodayQueue(
  state: VocabState,
  books: WordBook[],
  bookId?: string | null,
): QueueItem[] {
  const book = getBook(books, bookId ?? state.selectedBookId)
  if (!book) return []

  const today = todayKey()
  const fresh: QueueItem[] = []
  const due: QueueItem[] = []

  for (const word of book.words) {
    const progress = state.records[wordKey(word.word)]
    if (!progress) {
      fresh.push({ word, isNew: true })
    } else if (isDue(progress, today)) {
      due.push({ word, isNew: false })
    }
  }

  due.sort((a, b) => {
    const pa = state.records[wordKey(a.word.word)]?.nextReview ?? ''
    const pb = state.records[wordKey(b.word.word)]?.nextReview ?? ''
    return pa.localeCompare(pb)
  })

  return [...fresh.slice(0, DAILY_NEW_LIMIT), ...due]
}

/** 把一次答题结果写入间隔复习计划 */
export function applySessionResults(
  state: VocabState,
  results: { word: string; correct: boolean }[],
): VocabState {
  const today = todayKey()
  const records = { ...state.records }
  for (const result of results) {
    const key = wordKey(result.word)
    records[key] = applyAnswer(records[key], result.correct, today)
  }
  return { ...state, records }
}

export interface BookProgress {
  learned: number
  total: number
  due: number
  percent: number
}

export function getBookProgress(state: VocabState, book: WordBook): BookProgress {
  const today = todayKey()
  let learned = 0
  let due = 0
  for (const word of book.words) {
    const progress = state.records[wordKey(word.word)]
    if (progress) {
      learned += 1
      if (isDue(progress, today)) due += 1
    }
  }
  const total = book.words.length
  return {
    learned,
    total,
    due,
    percent: total === 0 ? 0 : Math.round((learned / total) * 100),
  }
}

/** 所有词本的单词去重后合并，用于生成干扰项 */
export function getAllWords(books: WordBook[]): Word[] {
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
}
