import type { ComponentType } from 'react'

/**
 * 打卡模块统一接口 —— 这是 A（平台）与 B / C（模块负责人）之间的契约。
 *
 * 平台只负责：读取 habit.type → 找到模块 → 渲染页面 / 任务卡 → 调用 validate → 存结果。
 * 模块负责人只需实现这个接口，不需要改平台代码。
 *
 * 两种接入方式：
 * - 简单模块：提供 TaskCard + ResultCard，由平台外壳承载；
 * - 完整模块：提供 Page，自己管理整个流程（背单词 / 运动打卡模块用的这种）。
 */

export interface CheckinContext {
  userId: string
  /** YYYY-MM-DD */
  date: string
  habitId: string
}

export interface CheckinResult {
  /** 本次打卡是否通过 */
  pass: boolean
  /** 0-100，用于展示与统计 */
  score: number
  /** 展示给用户的一句话反馈 */
  feedback: string
  /** 模块自定义的附加数据（题目、识别出的步数等） */
  detail?: unknown
}

export interface CheckinModule {
  type: string
  name: string
  description: string
  /** 生成今日任务，例如背单词出题；运动打卡可以为空 */
  prepare?(ctx: CheckinContext): Promise<unknown>
  /** 校验用户提交的证据 */
  validate(ctx: CheckinContext, evidence: unknown): Promise<CheckinResult>
  /** 模块自己的任务卡（简单模块使用） */
  TaskCard?: ComponentType<{ ctx: CheckinContext }>
  /** 模块自己的结果卡（简单模块使用） */
  ResultCard?: ComponentType<{ result: CheckinResult }>
  /** 模块完整页面（完整模块使用，平台路由优先渲染它） */
  Page?: ComponentType
}
