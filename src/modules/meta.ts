import { BookOpen, Footprints, Languages, type LucideIcon } from 'lucide-react'
import type { HabitType } from '../lib/types'

export interface ModuleMeta {
  type: HabitType
  label: string
  tint: string
  text: string
  Icon: LucideIcon
}

export const MODULE_META: Record<HabitType, ModuleMeta> = {
  vocab: {
    type: 'vocab',
    label: '背单词',
    tint: 'bg-violet-50',
    text: 'text-violet-500',
    Icon: Languages,
  },
  steps: {
    type: 'steps',
    label: '运动打卡',
    tint: 'bg-orange-50',
    text: 'text-orange-500',
    Icon: Footprints,
  },
  reading: {
    type: 'reading',
    label: '阅读',
    tint: 'bg-emerald-50',
    text: 'text-emerald-500',
    Icon: BookOpen,
  },
}
