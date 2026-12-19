import { readJson, removeKey, writeJson } from './storage'
import type { Habit, LeaderboardEntry, User } from './types'

const TOKEN_KEY = 'token'

export class ApiError extends Error {
  status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export function getToken(): string | null {
  return readJson<string | null>(TOKEN_KEY, null)
}

function setToken(token: string): void {
  writeJson(TOKEN_KEY, token)
}

function clearToken(): void {
  removeKey(TOKEN_KEY)
}

/** 所有接口都走同源的 /api，开发时由 Vite 代理到后端 */
export async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken()
  const headers = new Headers(options.headers)

  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`)
  }

  let response: Response
  try {
    response = await fetch(`/api${path}`, { ...options, headers })
  } catch {
    throw new ApiError('无法连接服务器，请确认后端已启动', 0)
  }

  const data = (await response.json().catch(() => null)) as { error?: string } | null
  if (!response.ok) {
    if (response.status === 401) clearToken()
    throw new ApiError(data?.error ?? '请求失败，请稍后再试', response.status)
  }

  return data as T
}

interface AuthResponse {
  token: string
  user: User
}

export async function login(name: string, password: string): Promise<User> {
  const data = await request<AuthResponse>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ name, password }),
  })
  setToken(data.token)
  return data.user
}

export async function register(name: string, password: string): Promise<User> {
  const data = await request<AuthResponse>('/auth/register', {
    method: 'POST',
    body: JSON.stringify({ name, password }),
  })
  setToken(data.token)
  return data.user
}

export async function logout(): Promise<void> {
  try {
    await request('/auth/logout', { method: 'POST' })
  } catch {
    // 即使服务器暂时连不上，也清掉本地登录态
  } finally {
    clearToken()
  }
}

export async function getCurrentUser(): Promise<User | null> {
  if (!getToken()) return null
  try {
    const data = await request<{ user: User }>('/auth/me')
    return data.user
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null
    throw error
  }
}

export async function getHabits(): Promise<Habit[]> {
  const data = await request<{ habits: Habit[] }>('/habits')
  return data.habits
}

/** 完成某个习惯的今日打卡，返回更新后的用户信息 */
export async function completeHabit(habitId: string): Promise<User | null> {
  const data = await request<{ user: User }>(
    `/habits/${encodeURIComponent(habitId)}/complete`,
    { method: 'POST' },
  )
  return data.user
}

export async function getLeaderboard(): Promise<LeaderboardEntry[]> {
  const data = await request<{ entries: LeaderboardEntry[] }>('/leaderboard')
  return data.entries
}
