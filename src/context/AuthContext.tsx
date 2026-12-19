import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import * as api from '../lib/api'
import { clearSessionKeys } from '../lib/storage'
import type { User } from '../lib/types'

interface AuthContextValue {
  user: User | null
  /** 首次向服务器确认登录态时为 true */
  loading: boolean
  /** 连不上服务器时的提示 */
  error: string
  login: (name: string, password: string) => Promise<void>
  register: (name: string, password: string) => Promise<void>
  logout: () => Promise<void>
  /** 打卡后刷新用户信息（连续天数、累计次数） */
  refreshUser: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    api
      .getCurrentUser()
      .then((nextUser) => {
        if (cancelled) return
        setUser(nextUser)
        setError('')
      })
      .catch((err) => {
        if (cancelled) return
        setError(err instanceof Error ? err.message : '无法连接服务器，请确认后端已启动')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      error,
      login: async (name, password) => {
        const nextUser = await api.login(name, password)
        setUser(nextUser)
        setError('')
      },
      register: async (name, password) => {
        const nextUser = await api.register(name, password)
        setUser(nextUser)
        setError('')
      },
      logout: async () => {
        await api.logout()
        clearSessionKeys()
        setUser(null)
      },
      refreshUser: async () => {
        try {
          const nextUser = await api.getCurrentUser()
          setUser(nextUser)
        } catch {
          // 保留当前用户信息，下次操作再刷新
        }
      },
    }),
    [user, loading, error],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth 必须在 AuthProvider 内使用')
  return context
}
