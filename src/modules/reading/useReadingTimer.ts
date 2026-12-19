import { useEffect, useState } from 'react'
import { readJson, writeJson } from '../../lib/storage'
import { toDateKey } from '../../lib/date'

interface SavedTimer {
  date: string
  accumulatedMs: number
  startedAt: number | null
  running: boolean
  lastTickAt: number
}

/**
 * 页面关闭超过这个时间，就不再补算中间的离线时间。
 * 30 分钟足够覆盖浏览器后台挂起标签页的情况。
 */
const RESUME_GAP_MS = 30 * 60 * 1000

export function useReadingTimer(userId: string, targetMinutes: number) {
  const today = toDateKey(new Date())
  const targetMs = Math.max(1, targetMinutes) * 60 * 1000
  const storageKey = `reading:timer:${userId}`

  const [loaded, setLoaded] = useState(false)
  const [accumulatedMs, setAccumulatedMs] = useState(0)
  const [startedAt, setStartedAt] = useState<number | null>(null)
  const [running, setRunning] = useState(false)
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const saved = readJson<SavedTimer | null>(storageKey, null)
    if (saved && saved.date === today) {
      const lastTick = saved.lastTickAt ?? saved.startedAt ?? Date.now()
      if (saved.running && saved.startedAt) {
        const gap = Date.now() - lastTick
        if (gap <= RESUME_GAP_MS) {
          setAccumulatedMs(saved.accumulatedMs)
          setStartedAt(saved.startedAt)
          setRunning(true)
        } else {
          // 页面关闭太久：结算到最后一次心跳，保持暂停，避免把离线时间也算进去
          const settled = saved.accumulatedMs + Math.max(0, lastTick - saved.startedAt)
          setAccumulatedMs(settled)
          setStartedAt(null)
          setRunning(false)
        }
      } else {
        setAccumulatedMs(saved.accumulatedMs)
        setStartedAt(null)
        setRunning(false)
      }
    } else {
      setAccumulatedMs(0)
      setStartedAt(null)
      setRunning(false)
    }
    setNow(Date.now())
    setLoaded(true)
  }, [storageKey, today])

  useEffect(() => {
    if (!running) return
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [running])

  useEffect(() => {
    if (!loaded) return
    writeJson(storageKey, {
      date: today,
      accumulatedMs,
      startedAt,
      running,
      lastTickAt: Date.now(),
    } satisfies SavedTimer)
  }, [accumulatedMs, startedAt, running, now, loaded, storageKey, today])

  const start = () => {
    if (running) return
    const current = Date.now()
    setNow(current)
    setStartedAt(current)
    setRunning(true)
  }

  const pause = () => {
    if (!running || startedAt === null) return
    const elapsed = Date.now() - startedAt
    setAccumulatedMs((value) => value + Math.max(0, elapsed))
    setStartedAt(null)
    setRunning(false)
    setNow(Date.now())
  }

  const reset = () => {
    setAccumulatedMs(0)
    setStartedAt(null)
    setRunning(false)
    setNow(Date.now())
  }

  const elapsedMs = accumulatedMs + (running && startedAt ? Math.max(0, now - startedAt) : 0)
  const reached = elapsedMs >= targetMs

  return {
    elapsedMs,
    running,
    reached,
    minutes: Math.floor(elapsedMs / 60000),
    start,
    pause,
    reset,
  }
}
