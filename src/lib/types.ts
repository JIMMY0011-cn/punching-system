export type HabitType = 'vocab' | 'steps' | 'reading'

export interface User {
  id: string
  name: string
  avatarColor: string
  /** ISO 时间字符串 */
  joinedAt: string
  /** 连续打卡天数 */
  streak: number
  /** 累计打卡次数 */
  totalCheckins: number
  /** 最近一次完成任意打卡的日期 YYYY-MM-DD */
  lastCheckinDate?: string | null
}

export interface Habit {
  id: string
  userId: string
  type: HabitType
  title: string
  subtitle: string
  target: number
  unit: string
  /** 已打卡的日期，格式 YYYY-MM-DD */
  doneDates: string[]
}

export interface LeaderboardEntry {
  id: string
  name: string
  avatarColor: string
  streak: number
  isMe?: boolean
}
