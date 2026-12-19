import { ArrowLeft, Plug } from 'lucide-react'
import { useNavigate, useParams } from 'react-router-dom'
import { MODULE_META } from '../modules/meta'
import type { HabitType } from '../lib/types'

export default function ModulePlaceholderPage() {
  const { type } = useParams()
  const navigate = useNavigate()
  const meta = type && type in MODULE_META ? MODULE_META[type as HabitType] : null

  return (
    <div className="min-h-dvh bg-[#f6f6fb]">
      <div className="mx-auto w-full max-w-md px-5 pt-8">
        <header className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-slate-500 shadow-sm ring-1 ring-slate-100"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <h1 className="text-lg font-semibold text-slate-800">{meta ? meta.label : '打卡模块'}</h1>
        </header>

        <div className="mt-20 flex flex-col items-center text-center">
          <span className="flex h-16 w-16 items-center justify-center rounded-3xl bg-brand-50 text-brand-500">
            <Plug className="h-7 w-7" />
          </span>
          <p className="mt-5 text-[15px] font-semibold text-slate-700">模块接口已预留</p>
          <p className="mt-2 max-w-[280px] text-sm leading-relaxed text-slate-400">
            {meta ? `「${meta.label}」` : '该模块'}的负责人实现 CheckinModule 接口后，这个入口就会自动接通，
            平台侧不需要改代码。
          </p>
        </div>
      </div>
    </div>
  )
}
