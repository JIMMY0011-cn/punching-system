import { registerModule } from '../registry'
import type { CheckinModule } from '../types'
import ReadingPage from './ReadingPage'

export const readingModule: CheckinModule = {
  type: 'reading',
  name: '阅读',
  description: '在线阅读计时 + 读书记录 + AI 伴读',
  validate: async (_ctx, evidence) => {
    const payload = (evidence ?? {}) as { minutes?: number; target?: number }
    const minutes = Number(payload.minutes ?? 0)
    const target = Number(payload.target ?? 20)
    const pass = minutes >= target
    return {
      pass,
      score: pass ? 100 : Math.min(99, Math.round((minutes / Math.max(1, target)) * 100)),
      feedback: pass ? '阅读时长已达标。' : `还差 ${Math.max(0, target - minutes)} 分钟。`,
      detail: { minutes, target },
    }
  },
  Page: ReadingPage,
}

registerModule(readingModule)
