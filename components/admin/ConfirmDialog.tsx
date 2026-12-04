'use client'

import { AlertTriangle, X } from 'lucide-react'
import MiniSpinner from '@/components/admin/MiniSpinner'

export default function ConfirmDialog({ open, title, message, confirmLabel, loadingLabel = 'Working…', confirmClassName = 'bg-rose-600 hover:bg-rose-700', loading = false, onConfirm, onCancel }: {
  open: boolean
  title: string
  message: string
  confirmLabel: string
  loadingLabel?: string
  confirmClassName?: string
  loading?: boolean
  onConfirm: () => void
  onCancel: () => void
}) {
  if (!open) return null
  return <div className="fixed inset-0 z-[140] grid place-items-center bg-[#06132b]/60 p-4 backdrop-blur-sm" onMouseDown={event => { if (event.target === event.currentTarget && !loading) onCancel() }}>
    <section role="alertdialog" aria-modal="true" aria-labelledby="confirm-dialog-title" aria-describedby="confirm-dialog-description" className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-2xl">
      <div className="flex items-start gap-4 p-6"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-600"><AlertTriangle size={21}/></span><div className="min-w-0 flex-1"><h2 id="confirm-dialog-title" className="text-lg font-extrabold text-[#0b1b3f]">{title}</h2><p id="confirm-dialog-description" className="mt-2 text-sm leading-6 text-slate-500">{message}</p></div><button disabled={loading} onClick={onCancel} aria-label="Close confirmation" className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 disabled:opacity-40"><X size={18}/></button></div>
      <div className="flex justify-end gap-2 border-t border-slate-100 bg-slate-50/70 px-6 py-4"><button disabled={loading} onClick={onCancel} className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50">Cancel</button><button disabled={loading} onClick={onConfirm} className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60 ${confirmClassName}`}>{loading && <MiniSpinner size={15}/>} {loading ? loadingLabel : confirmLabel}</button></div>
    </section>
  </div>
}
