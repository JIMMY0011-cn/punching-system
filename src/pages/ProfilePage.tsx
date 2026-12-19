import { LogOut } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Avatar } from '../components/Avatar'
import { BottomNav } from '../components/BottomNav'
import { Button } from '../components/Button'

function Stat({ label, value, unit }: { label: string; value: number; unit: string }) {
  return (
    <div className="rounded-2xl bg-white p-4 text-center shadow-[0_8px_24px_-18px_rgba(15,23,42,0.35)] ring-1 ring-slate-100">
      <p className="text-xl font-bold tabular-nums text-slate-800">{value}</p>
      <p className="mt-1 text-[11px] text-slate-400">
        {label}（{unit}）
      </p>
    </div>
  )
}

export default function ProfilePage() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  if (!user) return null

  const joinedDays = Math.max(
    1,
    Math.round((Date.now() - new Date(user.joinedAt).getTime()) / 86400000),
  )

  return (
    <div className="min-h-dvh bg-[#f6f6fb] pb-28">
      <div className="mx-auto w-full max-w-md px-5 pt-10">
        <h1 className="text-lg font-semibold text-slate-800">我的</h1>

        <section className="animate-rise mt-5 flex items-center gap-4 rounded-[28px] bg-white p-5 shadow-[0_8px_24px_-18px_rgba(15,23,42,0.35)] ring-1 ring-slate-100">
          <Avatar name={user.name} color={user.avatarColor} size="lg" />
          <div className="min-w-0">
            <p className="truncate text-lg font-bold text-slate-900">{user.name}</p>
            <p className="mt-1 text-xs text-slate-400">已加入 {joinedDays} 天</p>
          </div>
        </section>

        <section className="mt-4 grid grid-cols-3 gap-3">
          <Stat label="连续打卡" value={user.streak} unit="天" />
          <Stat label="累计打卡" value={user.totalCheckins} unit="次" />
          <Stat label="加入" value={joinedDays} unit="天" />
        </section>

        <section className="mt-4 rounded-2xl bg-white p-4 shadow-[0_8px_24px_-18px_rgba(15,23,42,0.35)] ring-1 ring-slate-100">
          <p className="text-xs leading-relaxed text-slate-400">
            账号与打卡数据保存在服务器，换设备登录同一个账号也能看到。
            同一个 Wi-Fi 下的同学可以访问你的局域网地址一起使用。
          </p>
        </section>

        <div className="mt-6">
          <Button
            variant="soft"
            onClick={async () => {
              await logout()
              navigate('/login', { replace: true })
            }}
          >
            <LogOut className="h-[18px] w-[18px]" /> 退出登录
          </Button>
        </div>
      </div>

      <BottomNav />
    </div>
  )
}
