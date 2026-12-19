import { registerModule } from '../registry'
import type { CheckinModule } from '../types'
import { summarizeSteps } from './logic'
import StepsPage from './StepsPage'

export const stepsModule: CheckinModule = {
  type: 'steps',
  name: '运动打卡',
  description: '华为 / Apple 健康同步 + 微信运动截图',
  validate: async (_ctx, evidence) => {
    const payload = (evidence ?? {}) as { steps?: number; target?: number }
    const steps = Number(payload.steps ?? 0)
    const target = Number(payload.target ?? 8000)
    const summary = summarizeSteps(steps, target)
    return {
      pass: summary.pass,
      score: summary.score,
      feedback: summary.feedback,
      detail: { steps, target },
    }
  },
  Page: StepsPage,
}

registerModule(stepsModule)
