'use client'

import MiniSpinner from '@/components/admin/MiniSpinner'

export default function MiniLoadingOverlay({ message = 'Please wait…', progress }: { message?: string; progress?: number }) {
  return <div role="status" aria-live="polite" className="fixed inset-0 z-[145] grid place-items-center bg-slate-950/35 p-4 backdrop-blur-[2px]">
    <div className="w-full max-w-xs rounded-2xl border border-white/70 bg-white p-5 text-center shadow-2xl">
      <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-blue-50 text-blue-700"><MiniSpinner size={24}/></span>
      <p className="mt-3 text-sm font-bold text-[#0b1b3f]">{message}</p>
      {typeof progress === 'number' && <><div className="mt-3 h-1.5 overflow-hidden rounded-full bg-blue-50"><div className="h-full rounded-full bg-blue-600 transition-all duration-300" style={{ width: `${progress}%` }}/></div><p className="mt-1 text-[10px] font-semibold text-slate-400">{progress}%</p></>}
    </div>
  </div>
}
