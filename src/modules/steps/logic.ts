export interface StepsSummary {
  pass: boolean
  score: number
  feedback: string
}

/** 步数达到目标即通过；score 为完成度（最高 100） */
export function summarizeSteps(steps: number, target: number): StepsSummary {
  const pass = steps >= target
  const score = target > 0 ? Math.min(100, Math.round((steps / target) * 100)) : 0
  const feedback = pass
    ? '今日步数已达标，打卡成功'
    : `还差 ${Math.max(0, target - steps)} 步，继续加油`

  return { pass, score, feedback }
}
