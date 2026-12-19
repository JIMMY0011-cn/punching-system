import { useState, type FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { AtSign, KeyRound, ShieldCheck } from 'lucide-react'
import { LogoMark } from '../components/Logo'
import { Input } from '../components/Input'
import { Button } from '../components/Button'
import { ServerGate } from '../components/ServerGate'
import { useAuth } from '../context/AuthContext'

type Mode = 'login' | 'register'

export default function LoginPage() {
  const { user, loading: checkingAuth, error: connectionError, login, register } = useAuth()
  const navigate = useNavigate()

  const [mode, setMode] = useState<Mode>('login')
  const [name, setName] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  if (checkingAuth) return <ServerGate message="正在连接服务器…" />
  if (user) return <Navigate to="/" replace />

  const switchMode = (next: Mode) => {
    setMode(next)
    setError('')
    setConfirm('')
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setError('')

    if (name.trim().length < 2) {
      setError('昵称至少 2 个字符')
      return
    }
    if (password.length < 6) {
      setError('密码至少 6 位')
      return
    }
    if (mode === 'register' && password !== confirm) {
      setError('两次输入的密码不一致')
      return
    }

    setLoading(true)
    try {
      if (mode === 'login') await login(name, password)
      else await register(name, password)
      navigate('/', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : '操作失败，请稍后再试')
    } finally {
      setLoading(false)
    }
  }

  const demoLogin = async () => {
    setError('')
    setLoading(true)
    try {
      await login('小拱', '123456')
      navigate('/', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : '演示账号登录失败')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="relative min-h-dvh overflow-hidden bg-[#f7f7fc]">
      <div className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 animate-blob rounded-full bg-brand-300/40 blur-3xl" />
      <div className="pointer-events-none absolute -right-28 top-40 h-80 w-80 animate-blob rounded-full bg-sky-200/50 blur-3xl [animation-delay:2s]" />
      <div className="pointer-events-none absolute -bottom-24 left-10 h-64 w-64 animate-blob rounded-full bg-orange-200/40 blur-3xl [animation-delay:4s]" />

      <div className="relative z-10 mx-auto flex min-h-dvh w-full max-w-md flex-col px-6 pb-8 pt-12">
        <div className="animate-rise">
          <LogoMark className="h-14 w-14" />
          <h1 className="mt-5 text-[28px] font-bold tracking-tight text-slate-900">日拱</h1>
          <p className="mt-1.5 text-sm text-slate-500">日拱一卒，功不唐捐</p>
        </div>

        <div className="animate-rise mt-9 rounded-[28px] bg-white/80 p-6 shadow-[0_24px_70px_-30px_rgba(70,57,196,0.45)] ring-1 ring-white/70 backdrop-blur-xl [animation-delay:80ms]">
          <div className="grid grid-cols-2 gap-1 rounded-2xl bg-slate-100 p-1">
            {(['login', 'register'] as const).map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => switchMode(item)}
                className={`h-10 rounded-xl text-sm font-medium transition ${
                  mode === item ? 'bg-white text-brand-700 shadow-sm' : 'text-slate-500'
                }`}
              >
                {item === 'login' ? '登录' : '注册'}
              </button>
            ))}
          </div>

          <form onSubmit={submit} noValidate className="mt-6 space-y-4">
            <Input
              label="昵称"
              icon={AtSign}
              placeholder="给自己起个名字"
              value={name}
              onChange={(event) => setName(event.target.value)}
              autoComplete="username"
              maxLength={16}
            />
            <Input
              label="密码"
              icon={KeyRound}
              type="password"
              placeholder="至少 6 位"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            />
            {mode === 'register' && (
              <Input
                label="确认密码"
                icon={ShieldCheck}
                type="password"
                placeholder="再输入一次"
                value={confirm}
                onChange={(event) => setConfirm(event.target.value)}
                autoComplete="new-password"
              />
            )}

            {(error || connectionError) && (
              <p className="animate-rise whitespace-pre-line rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-600">
                {error || connectionError}
              </p>
            )}

            <Button type="submit" loading={loading}>
              {mode === 'login' ? '进入日拱' : '创建账号'}
            </Button>
          </form>

          <div className="mt-5 flex items-center justify-between gap-3 rounded-2xl bg-brand-50/80 px-4 py-3">
            <span className="text-xs text-brand-800/70">演示账号：小拱 / 123456</span>
            <button
              type="button"
              onClick={demoLogin}
              disabled={loading}
              className="shrink-0 text-xs font-semibold text-brand-700 transition hover:text-brand-800 disabled:opacity-50"
            >
              一键体验
            </button>
          </div>
        </div>

        <p className="mt-auto pt-8 text-center text-xs text-slate-400">
          计科概论 · 课程项目 · 数据保存在局域网服务器
        </p>
      </div>
    </div>
  )
}
