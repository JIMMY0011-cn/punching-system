import { toDateKey } from '../../lib/date'
import type { AnswerResult, Word, WordProgress } from './types'

/** 每天最多学多少个新词 */
export const DAILY_NEW_LIMIT = 10
/** 正确率达到这个值才算打卡通过 */
export const PASS_ACCURACY = 0.8

/**
 * 复习等级 → 下次复习间隔（天）。
 * 下标就是复习后的等级：答对一次升一级，间隔依次拉长。
 */
const INTERVALS = [0, 1, 2, 4, 7, 15, 30]

export function wordKey(word: string): string {
  return word.trim().toLowerCase()
}

export function todayKey(): string {
  return toDateKey(new Date())
}

export function addDaysToKey(dateKey: string, days: number): string {
  const [year, month, day] = dateKey.split('-').map(Number)
  const date = new Date(year, month - 1, day)
  date.setDate(date.getDate() + days)
  return toDateKey(date)
}

export function isDue(progress: WordProgress | undefined, today: string = todayKey()): boolean {
  if (!progress) return false
  return progress.nextReview <= today
}

export function applyAnswer(
  progress: WordProgress | undefined,
  correct: boolean,
  today: string = todayKey(),
): WordProgress {
  const currentLevel = progress?.level ?? 0

  if (correct) {
    const nextLevel = Math.min(currentLevel + 1, INTERVALS.length - 1)
    return {
      level: nextLevel,
      nextReview: addDaysToKey(today, INTERVALS[nextLevel]),
      lastReviewed: today,
      wrongCount: progress?.wrongCount ?? 0,
    }
  }

  return {
    level: Math.max(currentLevel - 1, 0),
    // 答错的词留在今天，方便立刻重练
    nextReview: today,
    lastReviewed: today,
    wrongCount: (progress?.wrongCount ?? 0) + 1,
  }
}

export interface SessionSummary {
  pass: boolean
  score: number
  correct: number
  total: number
  accuracy: number
  feedback: string
}

export function summarize(results: AnswerResult[]): SessionSummary {
  const total = results.length
  const correct = results.filter((item) => item.correct).length
  const accuracy = total === 0 ? 0 : correct / total
  const pass = total > 0 && accuracy >= PASS_ACCURACY
  const score = Math.round(accuracy * 100)

  let feedback: string
  if (pass) {
    feedback = accuracy === 1 ? '全对！今日打卡成功' : '达标啦，今日打卡成功'
  } else {
    feedback = '正确率不到 80%，把错词再练一遍就能打卡'
  }

  return { pass, score, correct, total, accuracy, feedback }
}

/** 为一道题生成 4 个释义选项 */
export function buildOptions(word: Word, pool: Word[]): string[] {
  const correct = word.meaning
  const seen = new Set([correct])

  const candidates = pool
    .filter((item) => wordKey(item.word) !== wordKey(word.word))
    .map((item) => item.meaning)
    .filter((meaning) => {
      if (seen.has(meaning)) return false
      seen.add(meaning)
      return true
    })

  for (let i = candidates.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[candidates[i], candidates[j]] = [candidates[j], candidates[i]]
  }

  const options = [correct, ...candidates.slice(0, 3)]
  for (let i = options.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[options[i], options[j]] = [options[j], options[i]]
  }

  return options
}
