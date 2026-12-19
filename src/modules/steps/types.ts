export type StepsSource = 'huawei' | 'apple' | 'wechat'

export interface StepsRecord {
  id: string
  /** YYYY-MM-DD */
  date: string
  steps: number
  target: number
  source: StepsSource
  /** 截图文件名 / 模拟同步 */
  evidence: string
  passed: boolean
  createdAt: string
}
