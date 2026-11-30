'use client'

import { CheckCircle2, CircleAlert, X } from 'lucide-react'
import type { AdminToastMessage } from './useAdminToast'

export default function AdminToast({ toast, onDismiss }: { toast: AdminToastMessage | null; onDismiss: () => void }) {
  if (!toast) return null
  const success = toast.kind === 'success'
  const Icon = success ? CheckCircle2 : CircleAlert
  return <div className="fixed bottom-5 right-5 z-[130] w-[min(360px,calc(100vw-2.5rem))] animate-[toast-enter_.2s_ease-out] rounded-2xl border border-slate-200 bg-white p-3.5 shadow-[0_18px_55px_rgba(11,27,63,.18)]" role={success ? 'status' : 'alert'} aria-live={success ? 'polite' : 'assertive'}>
    <div className="flex items-start gap-3"><span className={`mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl ${success ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}><Icon size={19}/></span><div className="min-w-0 flex-1"><p className={`text-sm font-extrabold ${success ? 'text-emerald-800' : 'text-rose-800'}`}>{success ? 'Done' : 'Action failed'}</p><p className="mt-1 break-words text-xs leading-5 text-slate-600">{toast.message}</p><span className={`mt-3 block h-0.5 origin-left animate-[toast-life_4.2s_linear_forwards] rounded-full ${success ? 'bg-emerald-400' : 'bg-rose-400'}`} /></div><button type="button" onClick={onDismiss} aria-label="Dismiss notification" className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"><X size={16}/></button></div>
    <style jsx>{`@keyframes toast-enter { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } } @keyframes toast-life { from { transform: scaleX(1); } to { transform: scaleX(0); } }`}</style>
  </div>
}
