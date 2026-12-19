import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Check, ChevronRight, Flame, Trophy } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { getHabits, getLeaderboard } from '../lib/api'
import { formatCnDate, getWeekDays, greeting, startOfDay, toDateKey } from '../lib/date'
import { MODULE_META } from '../modules/meta'
import type { Habit, LeaderboardEntry } from '../lib/types'
import { ProgressRing } from '../components/ProgressRing'
import { Avatar } from '../components/Avatar'
import { BottomNav } from '../components/BottomNav'

export default function HomePage() {
  const { user } = useAuth()
  const navigate = useNavigate()

  const [habits, setHabits] = useState<Habit[]>([])
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [leaderboardLoading, setLeaderboardLoading] = useState(true)

  useEffect(() => {
    if (!user) return
    let cancelled = false
    getHabits()
      .then((data) => {
        if (cancelled) return
        setHabits(data)
      })
      .catch(() => {
        // 登录态还在但请求失败时，保留空列表，页面仍可操作
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [user])

  useEffect(() => {
    if (!user) return
    let cancelled = false
    setLeaderboardLoading(true)
    getLeaderboard()
      .then((data) => {
        if (!cancelled) setLeaderboard(data)
      })
      .catch(() => {
        // 排行榜失败不影响今日任务
      })
      .finally(() => {
        if (!cancelled) setLeaderboardLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [user])

  const week = useMemo(() => getWeekDays(), [])
  const today = toDateKey(new Date())
  const todayStart = startOfDay().getTime()

  const doneCount = habits.filter((habit) => habit.doneDates.includes(today)).length
  const total = habits.length || 3
  const streak = user?.streak ?? 0

  const isDayDone = (date: Date) => {
    const daysAgo = Math.round((todayStart - date.getTime()) / 86400000)
    if (daysAgo < 0) return false
    if (daysAgo === 0) return doneCount > 0
    return daysAgo < streak
  }
  const weekDone = week.filter((day) => isDayDone(day.date)).length

  if (!user) return null

  return (
    <div className="min-h-dvh bg-[#f6f6fb] pb-28">
      <div className="mx-auto w-full max-w-md px-5 pt-8">
        <header className="flex items-start justify-between">
          <div>
            <p className="text-sm text-slate-400">{formatCnDate()}</p>
            <h1 className="mt-1 text-[26px] font-bold tracking-tight text-slate-900">
              {greeting()}，{user.name}
            </h1>
          </div>
          <button type="button" onClick={() => navigate('/me')} className="mt-1 rounded-full">
            <Avatar name={user.name} color={user.avatarColor} size="md" />
          </button>
        </header>

        <section className="animate-rise mt-6">
          <div className="relative overflow-hidden rounded-[28px] bg-[linear-gradient(135deg,#4639c4_0%,#5b4ff0_55%,#8b86ff_100%)] p-5 text-white shadow-[0_20px_50px_-24px_rgba(70,57,196,0.8)]">
            <div className="pointer-events-none absolute -right-10 -top-12 h-40 w-40 rounded-full bg-white/10" />
            <div className="pointer-events-none absolute -bottom-16 left-8 h-36 w-36 rounded-full bg-white/5" />

            <div className="relative flex items-center justify-between gap-4">
              <div>
                <p className="flex items-center gap-1.5 text-xs text-white/70">
                  <Flame className="h-3.5 w-3.5" /> 连续打卡
                </p>
                <p className="mt-2 flex items-baseline gap-1">
                  <span data-testid="streak-value" className="text-[44px] font-bold leading-none tabular-nums">{streak}</span>
                  <span className="text-sm text-white/80">天</span>
                </p>
                <p className="mt-2 text-xs text-white/70">本周已坚持 {weekDone} 天，继续保持</p>
              </div>
              <ProgressRing value={total ? doneCount / total : 0} size={82} stroke={7}>
                <span className="text-lg font-bold tabular-nums">
                  {doneCount}/{total}
                </span>
                <span className="mt-0.5 text-[10px] text-white/70">今日</span>
              </ProgressRing>
            </div>

            <div className="relative mt-5 grid grid-cols-7 gap-1">
              {week.map((day) => {
                const done = isDayDone(day.date)
                return (
                  <div key={day.label} className="flex flex-col items-center gap-1.5">
                    <span className={`text-[10px] ${day.isToday ? 'text-white' : 'text-white/50'}`}>
                      {day.label}
                    </span>
                    <span
                      className={`flex h-7 w-7 items-center justify-center rounded-full text-[10px] font-medium ${
                        done
                          ? 'bg-white text-brand-700'
                          : day.isToday
                            ? 'bg-white/20 text-white ring-1 ring-white/60'
                            : 'bg-white/10 text-white/50'
                      }`}
                    >
                      {done ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : day.date.getDate()}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>
        </section>

        <section className="mt-7">
          <div className="flex items-center justify-between">
            <h2 className="text-[15px] font-semibold text-slate-800">今日任务</h2>
            <span className="text-xs text-slate-400">
              {doneCount}/{total} 已完成
            </span>
          </div>

          <div className="mt-3 space-y-3">
            {loading
              ? [0, 1, 2].map((index) => (
                  <div
                    key={index}
                    className="h-[76px] animate-pulse rounded-2xl bg-white ring-1 ring-slate-100"
                  />
                ))
              : habits.map((habit, index) => {
                  const meta = MODULE_META[habit.type]
                  const done = habit.doneDates.includes(today)
                  return (
                    <button
                      key={habit.id}
                      type="button"
                      onClick={() => navigate(`/module/${habit.type}`)}
                      style={{ animationDelay: `${120 + index * 60}ms` }}
                      className={`animate-rise flex w-full items-center gap-3.5 rounded-2xl bg-white p-4 text-left shadow-[0_8px_24px_-18px_rgba(15,23,42,0.35)] ring-1 transition active:scale-[0.99] ${
                        done ? 'ring-emerald-100' : 'ring-slate-100'
                      }`}
                    >
                      <span
                        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${meta.tint}`}
                      >
                        <meta.Icon className={`h-6 w-6 ${meta.text}`} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2">
                          <span className="truncate text-[15px] font-semibold text-slate-800">
                            {habit.title}
                          </span>
                          {done && (
                            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-600">
                              已完成
                            </span>
                          )}
                        </span>
                        <span className="mt-1 block truncate text-xs text-slate-400">{habit.subtitle}</span>
                      </span>
                      {done ? (
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white">
                          <Check className="h-4 w-4" strokeWidth={3} />
                        </span>
                      ) : (
                        <span className="flex shrink-0 items-center gap-0.5 rounded-full bg-brand-50 py-1.5 pl-3 pr-2 text-xs font-semibold text-brand-700">
                          去打卡
                          <ChevronRight className="h-3.5 w-3.5" />
                        </span>
                      )}
                    </button>
                  )
                })}
          </div>
        </section>

        <section className="mt-7">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-1.5 text-[15px] font-semibold text-slate-800">
              <Trophy className="h-4 w-4 text-amber-500" /> 小组排行
            </h2>
            <button type="button" onClick={() => navigate('/rank')} className="text-xs text-slate-400">
              查看全部
            </button>
          </div>

          <div className="mt-3 overflow-hidden rounded-2xl bg-white shadow-[0_8px_24px_-18px_rgba(15,23,42,0.35)] ring-1 ring-slate-100">
            {leaderboardLoading ? (
              [0, 1, 2].map((index) => (
                <div
                  key={index}
                  className="h-[52px] animate-pulse border-t border-slate-50 bg-white first:border-t-0"
                />
              ))
            ) : leaderboard.length === 0 ? (
              <p className="px-4 py-6 text-center text-xs text-slate-400">暂无排行数据</p>
            ) : (
              leaderboard.slice(0, 4).map((entry, index) => (
                <div
                  key={entry.id}
                  className={`flex items-center gap-3 px-4 py-3 ${entry.isMe ? 'bg-brand-50/60' : ''} ${
                    index > 0 ? 'border-t border-slate-50' : ''
                  }`}
                >
                  <span
                    className={`w-5 text-center text-sm font-bold tabular-nums ${
                      index === 0
                        ? 'text-amber-500'
                        : index === 1
                          ? 'text-slate-400'
                          : index === 2
                            ? 'text-orange-400'
                            : 'text-slate-300'
                    }`}
                  >
                    {index + 1}
                  </span>
                  <Avatar name={entry.name} color={entry.avatarColor} size="sm" />
                  <span className="flex-1 truncate text-sm font-medium text-slate-700">
                    {entry.name}
                    {entry.isMe && (
                      <span className="ml-1.5 rounded-full bg-brand-100 px-1.5 py-0.5 text-[10px] font-medium text-brand-700">
                        我
                      </span>
                    )}
                  </span>
                  <span className="text-sm font-semibold tabular-nums text-slate-700">
                    {entry.streak}
                    <span className="ml-0.5 text-[11px] font-normal text-slate-400">天</span>
                  </span>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      <BottomNav />
    </div>
  )
}
