export interface Word {
  id: string
  word: string
  phonetic: string
  meaning: string
  example?: string
}

export interface WordBook {
  id: string
  name: string
  description: string
  color: string
  isCustom?: boolean
  words: Word[]
}

export interface WordProgress {
  /** 复习等级，越高间隔越长 */
  level: number
  /** 下次复习日期 YYYY-MM-DD */
  nextReview: string
  lastReviewed: string
  wrongCount: number
}

export interface VocabState {
  selectedBookId: string | null
  /** key 为单词小写，跨词本共享同一单词的学习进度 */
  records: Record<string, WordProgress>
}

export interface QueueItem {
  word: Word
  isNew: boolean
}

export interface AnswerResult {
  word: Word
  correct: boolean
}
