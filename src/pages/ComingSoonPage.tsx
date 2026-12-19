import { ArrowLeft, Sparkles } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { BottomNav } from '../components/BottomNav'

export default function ComingSoonPage({ title, description }: { title: string; description: string }) {
  const navigate = useNavigate()

  return (
    <div className="min-h-dvh bg-[#f6f6fb] pb-28">
      <div className="mx-auto w-full max-w-md px-5 pt-8">
        <header className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-slate-500 shadow-sm ring-1 ring-slate-100"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <h1 className="text-lg font-semibold text-slate-800">{title}</h1>
        </header>

        <div className="mt-24 flex flex-col items-center text-center">
          <span className="flex h-16 w-16 items-center justify-center rounded-3xl bg-brand-50 text-brand-500">
            <Sparkles className="h-7 w-7" />
          </span>
          <p className="mt-5 text-[15px] font-semibold text-slate-700">正在搭建中</p>
          <p className="mt-2 max-w-[260px] text-sm leading-relaxed text-slate-400">{description}</p>
        </div>
      </div>

      <BottomNav />
    </div>
  )
}
