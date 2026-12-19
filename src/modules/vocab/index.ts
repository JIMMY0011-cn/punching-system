import { registerModule } from '../registry'
import type { CheckinModule } from '../types'
import { ensureSelectedBook, fetchVocabData, getBooks, getTodayQueue } from './api'
import { summarize } from './srs'
import type { AnswerResult } from './types'
import VocabPage from './VocabPage'

export const vocabModule: CheckinModule = {
  type: 'vocab',
  name: '背单词',
  description: '多词本 + 间隔复习',
  prepare: async () => {
    const data = await fetchVocabData()
    const books = getBooks(data.customBooks)
    const state = ensureSelectedBook(data.state, books)
    return getTodayQueue(state, books)
  },
  validate: async (_ctx, evidence) => {
    const results = Array.isArray(evidence) ? (evidence as AnswerResult[]) : []
    const summary = summarize(results)
    return {
      pass: summary.pass,
      score: summary.score,
      feedback: summary.feedback,
      detail: summary,
    }
  },
  Page: VocabPage,
}

registerModule(vocabModule)
