import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  Camera,
  CheckCircle2,
  HeartPulse,
  Smartphone,
  Watch,
  type LucideIcon,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { toDateKey } from '../../lib/date'
import { completeHabit, getHabits } from '../../lib/api'
import type { Habit } from '../../lib/types'
import { StepsResult } from './components/StepsResult'
import { detectDevice } from './device'
import { summarizeSteps } from './logic'
import { addStepsRecord } from './api'
import type { StepsSource } from './types'

interface SourceMeta {
  label: string
  shortLabel: string
  description: string
  icon: LucideIcon
  /** 演示模式下的同步 / 识别结果 */
  simulatedSteps: number
}

const SOURCE_META: Record<StepsSource, SourceMeta> = {
  huawei: {
    label: '华为运动健康',
    shortLabel: '华为健康',
    description: '授权后同步今日步数',
    icon: Watch,
    simulatedSteps: 8432,
  },
  apple: {
    label: 'Apple 健康',
    shortLabel: 'Apple 健康',
    description: '授权后同步今日步数',
    icon: HeartPulse,
    simulatedSteps: 9120,
  },
  wechat: {
    label: '微信运动截图',
    shortLabel: '微信运动',
    description: '上传截图识别步数',
    icon: Camera,
    simulatedSteps: 9865,
  },
}

const SOURCE_ORDER: StepsSource[] = ['huawei', 'apple', 'wechat']
const DEFAULT_STEPS = 8000

interface StepsResultState {
  steps: number
  target: number
  passed: boolean
  feedback: string
  source: StepsSource
}

export default function StepsPage() {
  const { user, refreshUser } = useAuth()
  const navigate = useNavigate()

  const [device] = useState(() => detectDevice())
  const [source, setSource] = useState<StepsSource>(() =>
    device.kind === 'huawei' ? 'huawei' : device.kind === 'apple' ? 'apple' : 'wechat',
  )

  const [habit, setHabit] = useState<Habit | null>(null)
  const [stepsInput, setStepsInput] = useState(String(DEFAULT_STEPS))

  // 华为 / Apple 模拟同步
  const [connected, setConnected] = useState(false)
  const [syncing, setSyncing] = useState(false)
  const [syncedSteps, setSyncedSteps] = useState<number | null>(null)

  // 微信运动截图
  const [screenshot, setScreenshot] = useState<{ name: string; dataUrl: string } | null>(null)
  const [recognizing, setRecognizing] = useState(false)
  const [recognized, setRecognized] = useState(false)
  const [recognizedSteps, setRecognizedSteps] = useState<number | null>(null)

  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [view, setView] = useState<'form' | 'result'>('form')
  const [result, setResult] = useState<StepsResultState | null>(null)

  const fileInputRef = useRef<HTMLInputElement>(null)

  const target = habit?.target ?? DEFAULT_STEPS
  const displaySteps = Number(stepsInput) || 0
  const sourceMeta = SOURCE_META[source]
  const SourceIcon = sourceMeta.icon
  const evidenceReady = source === 'wechat' ? screenshot !== null : connected

  useEffect(() => {
    if (!user) return
    let cancelled = false
    getHabits().then((habits) => {
      if (cancelled) return
      setHabit(habits.find((item) => item.type === 'steps') ?? null)
    }).catch(() => {
      // 习惯没加载出来时仍使用默认 8000 步目标
    })
    return () => {
      cancelled = true
    }
  }, [user?.id])

  // 模拟“授权 → 同步”：真实接入需要原生 App / HMS SDK / HealthKit
  useEffect(() => {
    if (!syncing || source === 'wechat') return
    const timer = window.setTimeout(() => {
      const value = SOURCE_META[source].simulatedSteps
      setStepsInput(String(value))
      setSyncedSteps(value)
      setConnected(true)
      setSyncing(false)
    }, 900)
    return () => window.clearTimeout(timer)
  }, [syncing, source])

  // 模拟“截图 → 识别”：真实接入需要后端视觉模型
  useEffect(() => {
    if (!recognizing) return
    const timer = window.setTimeout(() => {
      const value = SOURCE_META.wechat.simulatedSteps
      setStepsInput(String(value))
      setRecognizedSteps(value)
      setRecognized(true)
      setRecognizing(false)
    }, 800)
    return () => window.clearTimeout(timer)
  }, [recognizing])

  const resetEvidence = () => {
    setConnected(false)
    setSyncing(false)
    setSyncedSteps(null)
    setScreenshot(null)
    setRecognizing(false)
    setRecognized(false)
    setRecognizedSteps(null)
    setError('')
    setStepsInput(String(DEFAULT_STEPS))
  }

  const handleSourceChange = (next: StepsSource) => {
    if (next === source) return
    setSource(next)
    resetEvidence()
  }

  const handleSync = () => {
    if (source === 'wechat') return
    setError('')
    setSyncing(true)
  }

  const handleRecognize = () => {
    if (!screenshot) return
    setError('')
    setRecognizing(true)
  }

  const handleFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    setError('')
    if (!file.type.startsWith('image/')) {
      setError('请选择图片文件（微信运动截图）')
      return
    }
    if (file.size > 8 * 1024 * 1024) {
      setError('图片太大了，请选择 8MB 以内的截图')
      return
    }

    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result !== 'string') return
      setScreenshot({ name: file.name, dataUrl: reader.result })
      setRecognized(false)
      setRecognizedSteps(null)
      setRecognizing(false)
      setStepsInput(String(DEFAULT_STEPS))
    }
    reader.onerror = () => setError('图片读取失败，请重试')
    reader.readAsDataURL(file)
  }

  const handleSubmit = async () => {
    if (!user) return
    if (!evidenceReady) {
      setError(source === 'wechat' ? '请先上传微信运动截图' : '请先授权并同步数据')
      return
    }

    const steps = Number(stepsInput)
    if (!Number.isFinite(steps) || steps <= 0) {
      setError('请输入大于 0 的步数')
      return
    }
    if (steps > 100000) {
      setError('步数好像不太对，请检查一下')
      return
    }

    setError('')
    setSubmitting(true)

    const summary = summarizeSteps(steps, target)
    try {
      await addStepsRecord({
        date: toDateKey(new Date()),
        steps,
        target,
        source,
        evidence: source === 'wechat' ? screenshot?.name ?? '微信运动截图' : '模拟同步',
        passed: summary.pass,
      })

      if (summary.pass) {
        await completeHabit(habit?.id ?? `${user.id}-steps`)
        await refreshUser()
      }

      setResult({
        steps,
        target,
        passed: summary.pass,
        feedback: summary.feedback,
        source,
      })
      setView('result')
    } catch {
      setError('保存打卡失败，请检查网络后重试')
    } finally {
      setSubmitting(false)
    }
  }

  if (view === 'result' && result) {
    return (
      <StepsResult
        steps={result.steps}
        target={result.target}
        passed={result.passed}
        feedback={result.feedback}
        sourceLabel={SOURCE_META[result.source].label}
        evidenceLabel={result.source === 'wechat' ? screenshot?.name ?? '微信运动截图' : '模拟同步'}
        onBack={() => setView('form')}
        onHome={() => navigate('/')}
      />
    )
  }

  return (
    <div className="min-h-dvh bg-[#f6f6fb] pb-12">
      <div className="mx-auto w-full max-w-md px-5 pt-8">
        <header className="flex items-center gap-3">
          <button
            type="button"
            data-testid="steps-back"
            onClick={() => navigate('/')}
            aria-label="返回首页"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-slate-600 shadow-[0_8px_24px_-18px_rgba(15,23,42,0.35)] ring-1 ring-slate-100 transition active:scale-95"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div className="min-w-0">
            <h1 className="text-lg font-semibold text-slate-800">运动打卡</h1>
            <p className="text-xs text-slate-400">同步步数，完成 {target.toLocaleString()} 步目标</p>
          </div>
        </header>

        <p className="mt-5 flex items-center gap-2 text-xs text-slate-400">
          <Smartphone className="h-3.5 w-3.5 shrink-0" />
          <span>
            检测到：{device.label} · 当前来源：{sourceMeta.label}
          </span>
        </p>

        <section className="mt-3 grid grid-cols-3 gap-2" aria-label="数据来源">
          {SOURCE_ORDER.map((key) => {
            const meta = SOURCE_META[key]
            const Icon = meta.icon
            const selected = key === source
            return (
              <button
                key={key}
                type="button"
                data-testid={`source-${key}`}
                onClick={() => handleSourceChange(key)}
                className={`rounded-2xl border p-3 text-center transition active:scale-[0.98] ${
                  selected
                    ? 'border-brand-400 bg-brand-50 text-brand-700'
                    : 'border-slate-200 bg-white text-slate-500'
                }`}
              >
                <Icon
                  className={`mx-auto h-5 w-5 ${selected ? 'text-brand-600' : 'text-slate-400'}`}
                />
                <span className="mt-1.5 block text-[11px] font-medium leading-tight">
                  {meta.shortLabel}
                </span>
              </button>
            )
          })}
        </section>

        <section className="mt-3 rounded-2xl bg-white p-4 shadow-[0_8px_24px_-18px_rgba(15,23,42,0.35)] ring-1 ring-slate-100">
          {source === 'wechat' ? (
            <>
              <div className="flex items-center gap-2">
                <Camera className="h-4 w-4 text-orange-400" />
                <p className="text-sm font-semibold text-slate-800">上传微信运动截图</p>
              </div>
              <p className="mt-1 text-xs text-slate-400">截图只在本机预览，不会上传；服务器只记录文件名和步数。</p>

              {screenshot ? (
                <div className="mt-3">
                  <img
                    src={screenshot.dataUrl}
                    alt="微信运动截图"
                    className="max-h-64 w-full rounded-2xl object-contain ring-1 ring-slate-100"
                  />
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <span className="truncate text-xs text-slate-400">{screenshot.name}</span>
                    <div className="flex shrink-0 gap-2">
                      <button
                        type="button"
                        data-testid="recognize-button"
                        onClick={handleRecognize}
                        disabled={recognizing}
                        className="rounded-full bg-brand-50 px-3 py-1.5 text-xs font-medium text-brand-700 disabled:opacity-50"
                      >
                        {recognizing ? '识别中…' : recognized ? '重新识别' : '识别步数'}
                      </button>
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="rounded-full bg-slate-100 px-3 py-1.5 text-xs text-slate-500"
                      >
                        重新上传
                      </button>
                    </div>
                  </div>
                  {recognized && (
                    <p className="mt-2 text-xs text-emerald-600">
                      已识别：{recognizedSteps?.toLocaleString()} 步（可手动调整）
                    </p>
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  data-testid="upload-button"
                  onClick={() => fileInputRef.current?.click()}
                  className="mt-3 flex h-32 w-full flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-slate-300 bg-slate-50 text-slate-400 transition active:scale-[0.99]"
                >
                  <Camera className="h-6 w-6" />
                  <span className="text-xs">点击上传截图</span>
                </button>
              )}

              <input
                ref={fileInputRef}
                data-testid="file-input"
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleFile}
              />
            </>
          ) : (
            <>
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
                  <SourceIcon className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-800">{sourceMeta.label}</p>
                  <p className="text-xs text-slate-400">{sourceMeta.description}</p>
                </div>
              </div>

              {connected ? (
                <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl bg-emerald-50 px-4 py-3">
                  <div className="flex min-w-0 items-center gap-2 text-sm font-medium text-emerald-700">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span className="truncate">
                      已同步 {syncedSteps?.toLocaleString() ?? '--'} 步
                    </span>
                  </div>
                  <button
                    type="button"
                    data-testid="sync-button"
                    onClick={handleSync}
                    disabled={syncing}
                    className="shrink-0 text-xs font-medium text-emerald-700 disabled:opacity-50"
                  >
                    {syncing ? '同步中…' : '重新同步'}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  data-testid="sync-button"
                  onClick={handleSync}
                  disabled={syncing}
                  className="mt-4 flex h-11 w-full items-center justify-center rounded-2xl bg-brand-600 text-sm font-medium text-white shadow-lg shadow-brand-600/20 transition active:scale-[0.98] disabled:opacity-60"
                >
                  {syncing ? '正在连接…' : '授权并同步'}
                </button>
              )}
            </>
          )}
        </section>

        {error && (
          <p className="mt-3 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-600">{error}</p>
        )}

        <section className="mt-4 rounded-[28px] bg-white p-5 shadow-[0_8px_24px_-18px_rgba(15,23,42,0.35)] ring-1 ring-slate-100">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs text-slate-400">今日步数</p>
              <p className="mt-1 flex items-baseline gap-1">
                <span
                  data-testid="steps-value"
                  className="text-[40px] font-bold leading-none tabular-nums text-slate-900"
                >
                  {displaySteps.toLocaleString()}
                </span>
                <span className="text-sm text-slate-400">步</span>
              </p>
            </div>
            <span
              className={`mt-1 shrink-0 rounded-full px-3 py-1 text-xs font-medium ${
                displaySteps >= target
                  ? 'bg-emerald-50 text-emerald-600'
                  : 'bg-amber-50 text-amber-600'
              }`}
            >
              {displaySteps >= target ? '已达标' : `还差 ${target - displaySteps} 步`}
            </span>
          </div>

          <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-brand-500 transition-all"
              style={{
                width: `${target > 0 ? Math.min(100, (displaySteps / target) * 100) : 0}%`,
              }}
            />
          </div>

          <div className="mt-4 flex items-center gap-2">
            <input
              data-testid="steps-input"
              type="number"
              inputMode="numeric"
              min={0}
              max={100000}
              value={stepsInput}
              onChange={(event) =>
                setStepsInput(event.target.value.replace(/[^\d]/g, '').slice(0, 6))
              }
              onBlur={() => {
                if (stepsInput === '') setStepsInput('0')
              }}
              className="h-12 w-full rounded-2xl border border-slate-200 px-4 text-center text-lg font-semibold tabular-nums text-slate-800 outline-none transition focus:border-brand-400 focus:ring-4 focus:ring-brand-100"
            />
            <span className="shrink-0 text-sm text-slate-400">步</span>
          </div>

          <div className="mt-2 grid grid-cols-4 gap-2">
            {[-1000, -100, 100, 1000].map((delta) => (
              <button
                key={delta}
                type="button"
                onClick={() => {
                  const current = Number(stepsInput) || 0
                  const next = Math.min(100000, Math.max(0, current + delta))
                  setStepsInput(String(next))
                }}
                className="h-9 rounded-xl bg-slate-100 text-xs font-medium text-slate-600 transition active:scale-[0.97]"
              >
                {delta > 0 ? `+${delta}` : delta}
              </button>
            ))}
          </div>

          <div className="mt-2 flex items-center justify-between">
            <span className="text-xs text-slate-400">目标 {target} 步 · 可手动调整</span>
            <button
              type="button"
              onClick={() => setStepsInput(String(target))}
              className="text-xs font-medium text-brand-600"
            >
              恢复默认
            </button>
          </div>
        </section>

        <button
          type="button"
          data-testid="submit-steps"
          onClick={handleSubmit}
          disabled={!evidenceReady || submitting || recognizing}
          className="mt-5 flex h-12 w-full items-center justify-center rounded-2xl bg-brand-600 text-[15px] font-medium text-white shadow-lg shadow-brand-600/25 transition active:scale-[0.98] disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none"
        >
          {recognizing ? '识别中…' : submitting ? '正在提交…' : '提交打卡'}
        </button>

        {!evidenceReady && (
          <p className="mt-2 text-center text-xs text-slate-400">
            {source === 'wechat' ? '请先上传微信运动截图' : '请先授权并同步数据'}
          </p>
        )}

        <p className="mt-5 text-xs leading-relaxed text-slate-400">
          后端已接入，但网页无法直接读取系统健康数据，华为 / Apple 同步与截图识别仍为模拟；真实接入需要原生
          App 或后端。步数可手动调整。
        </p>
      </div>
    </div>
  )
}
