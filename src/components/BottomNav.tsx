import { CalendarCheck, Home, Trophy, UserRound } from 'lucide-react'
import { NavLink } from 'react-router-dom'

const ITEMS = [
  { to: '/', label: '首页', icon: Home, end: true },
  { to: '/checkin', label: '打卡', icon: CalendarCheck, end: false },
  { to: '/rank', label: '排行', icon: Trophy, end: false },
  { to: '/me', label: '我的', icon: UserRound, end: false },
]

export function BottomNav() {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 mx-auto w-full max-w-md px-4 pb-[max(env(safe-area-inset-bottom),0.75rem)]">
      <div className="flex items-center gap-1 rounded-[26px] border border-white/70 bg-white/85 p-1.5 shadow-[0_18px_40px_-18px_rgba(15,23,42,0.35)] backdrop-blur-xl">
        {ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              `flex flex-1 flex-col items-center gap-1 rounded-2xl py-2 text-[11px] font-medium transition ${
                isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-400 hover:text-slate-600'
              }`
            }
          >
            <item.icon className="h-[18px] w-[18px]" />
            {item.label}
          </NavLink>
        ))}
      </div>
    </nav>
  )
}
