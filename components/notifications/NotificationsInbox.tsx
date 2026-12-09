'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { Bell, CheckCheck, ChevronRight } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import AdminToast from '@/components/admin/AdminToast'
import { useAdminToast } from '@/components/admin/useAdminToast'

export type NotificationRow = { id: string; title: string; message: string; href: string; created_at: string; read_at: string | null }

export default function NotificationsInbox({ initialNotifications, backHref }: { initialNotifications: NotificationRow[]; backHref: string }) {
  const [items, setItems] = useState(initialNotifications)
  const [busy, setBusy] = useState(false)
  const supabase = useMemo(() => createClient(), [])
  const router = useRouter()
  const { toast, showToast, dismissToast } = useAdminToast()

  async function markAllRead() {
    const unreadIds = items.filter((item) => !item.read_at).map((item) => item.id)
    if (!unreadIds.length) return
    setBusy(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setBusy(false); showToast('error', 'Sign in again to update your notifications.'); return }
    const now = new Date().toISOString()
    const { error } = await supabase.from('notifications').update({ read_at: now }).in('id', unreadIds).eq('user_id', user.id)
    setBusy(false)
    if (error) { showToast('error', error.message || 'Could not mark notifications as read.'); return }
    setItems((current) => current.map((item) => item.read_at ? item : { ...item, read_at: now }))
    showToast('success', 'Notifications marked as read.')
  }

  async function openNotification(item: NotificationRow) {
    if (!item.read_at) {
      const { data: { user } } = await supabase.auth.getUser()
      if (user) await supabase.from('notifications').update({ read_at: new Date().toISOString() }).eq('id', item.id).eq('user_id', user.id)
    }
    router.push(item.href.startsWith('/') && !item.href.startsWith('//') ? item.href : '/notifications')
    router.refresh()
  }

  return <>
    <main className="min-h-screen bg-[#f4f7fb] px-4 py-8 text-[#17243d] sm:px-7">
      <div className="mx-auto max-w-3xl">
        <Link href={backHref} className="text-sm font-semibold text-blue-700">← Back to dashboard</Link>
        <div className="mt-5 flex items-end justify-between gap-3">
          <div><p className="text-[10px] font-bold uppercase tracking-[.16em] text-blue-600">Your account</p><h1 className="mt-1 text-2xl font-black text-[#0b1b3f]">Notifications</h1><p className="mt-1 text-sm text-slate-500">Updates about your account, products, and review conversations.</p></div>
          <button type="button" disabled={busy || items.every((item) => item.read_at)} onClick={() => void markAllRead()} className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-bold text-slate-600 disabled:opacity-50"><CheckCheck size={14}/>Mark all read</button>
        </div>
        <section className="mt-5 overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
          {items.length ? <div className="divide-y divide-slate-100">{items.map((item) => <button key={item.id} type="button" onClick={() => void openNotification(item)} className={`flex w-full items-start gap-3 p-4 text-left transition hover:bg-slate-50 sm:p-5 ${item.read_at ? '' : 'bg-blue-50/50'}`}><span className={`mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl ${item.read_at ? 'bg-slate-100 text-slate-500' : 'bg-blue-100 text-blue-700'}`}><Bell size={16}/></span><span className="min-w-0 flex-1"><span className="flex items-center gap-2"><b className="truncate text-sm text-[#0b1b3f]">{item.title}</b>{!item.read_at && <i className="h-2 w-2 shrink-0 rounded-full bg-blue-600"/>}</span><span className="mt-1 block text-xs leading-5 text-slate-600">{item.message}</span><span className="mt-2 block text-[10px] text-slate-400">{new Date(item.created_at).toLocaleString('en-NG')}</span></span><ChevronRight size={16} className="mt-2 shrink-0 text-slate-300"/></button>)}</div> : <div className="px-5 py-14 text-center"><Bell size={26} className="mx-auto text-slate-300"/><p className="mt-3 text-sm font-bold text-slate-700">You’re all caught up</p><p className="mt-1 text-xs text-slate-400">New account and product updates will appear here.</p></div>}
        </section>
      </div>
    </main>
    <AdminToast toast={toast} onDismiss={dismissToast}/>
  </>
}
