'use client'

import { useEffect, useMemo, useState } from 'react'
import { Bell, CheckCheck, X } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import MiniSpinner from '@/components/admin/MiniSpinner'

type NotificationItem = { id: string; title: string; message: string; created_at: string; read_at: string | null }

export default function NotificationBell({ className = '' }: { className?: string }) {
  const supabase = useMemo(() => createClient(), [])
  const [unreadCount, setUnreadCount] = useState(0)
  const [items, setItems] = useState<NotificationItem[]>([])
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    let active = true
    async function refreshNotifications() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { if (active) { setUnreadCount(0); setItems([]) }; return }
      const [{ count }, { data }] = await Promise.all([
        supabase.from('notifications').select('id', { count: 'exact', head: true }).eq('user_id', user.id).is('read_at', null),
        supabase.from('notifications').select('id, title, message, created_at, read_at').eq('user_id', user.id).order('created_at', { ascending: false }).limit(12),
      ])
      if (active) { setUnreadCount(count || 0); setItems((data || []) as NotificationItem[]) }
    }
    void refreshNotifications()
    const interval = window.setInterval(() => void refreshNotifications(), 30000)
    window.addEventListener('focus', refreshNotifications)
    return () => { active = false; window.clearInterval(interval); window.removeEventListener('focus', refreshNotifications) }
  }, [supabase])

  async function markRead(item: NotificationItem) {
    if (item.read_at) return
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    const readAt = new Date().toISOString()
    const { error } = await supabase.from('notifications').update({ read_at: readAt }).eq('id', item.id).eq('user_id', user.id)
    if (error) return
    setItems((current) => current.map((row) => row.id === item.id ? { ...row, read_at: readAt } : row))
    setUnreadCount((count) => Math.max(0, count - 1))
  }

  async function markAllRead() {
    const unreadIds = items.filter((item) => !item.read_at).map((item) => item.id)
    if (!unreadIds.length) return
    setLoading(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setLoading(false); return }
    const readAt = new Date().toISOString()
    const { error } = await supabase.from('notifications').update({ read_at: readAt }).in('id', unreadIds).eq('user_id', user.id)
    setLoading(false)
    if (error) return
    setItems((current) => current.map((item) => item.read_at ? item : { ...item, read_at: readAt }))
    setUnreadCount((count) => Math.max(0, count - unreadIds.length))
  }

  return <div className="relative">
    <button type="button" aria-label={unreadCount ? `Notifications, ${unreadCount} unread` : 'Notifications'} aria-haspopup="dialog" aria-expanded={open} title="Notifications" onClick={() => setOpen((value) => !value)} className={`relative grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-slate-100 text-slate-500 transition hover:bg-slate-50 ${className}`}>
      <Bell size={17}/>
      {unreadCount > 0 && <span className="absolute -right-1 -top-1 grid min-h-4 min-w-4 place-items-center rounded-full bg-rose-500 px-1 text-[9px] font-bold leading-none text-white">{unreadCount > 99 ? '99+' : unreadCount}</span>}
    </button>
    {open && <>
      <button type="button" tabIndex={-1} aria-label="Close notifications" onClick={() => setOpen(false)} className="fixed inset-0 z-[70] cursor-default bg-slate-950/10"/>
      <section role="dialog" aria-label="Notifications" className="absolute right-0 top-11 z-[80] w-[min(92vw,390px)] overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-2xl">
        <header className="flex items-center justify-between border-b border-slate-100 px-4 py-3"><div><h2 className="text-sm font-extrabold text-[#0b1b3f]">Notifications</h2><p className="mt-0.5 text-[10px] text-slate-400">{unreadCount ? `${unreadCount} unread` : 'You’re all caught up'}</p></div><div className="flex items-center gap-1"><button type="button" disabled={loading || unreadCount === 0} onClick={() => void markAllRead()} title="Mark all as read" aria-label="Mark all as read" className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-50 disabled:opacity-40">{loading?<MiniSpinner size={15}/>:<CheckCheck size={15}/>}</button><button type="button" onClick={() => setOpen(false)} aria-label="Close notifications" className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-50"><X size={16}/></button></div></header>
        <div className="max-h-[min(65vh,520px)] overflow-y-auto">
          {items.length ? <div className="divide-y divide-slate-100">{items.map((item) => <button key={item.id} type="button" onClick={() => void markRead(item)} className={`flex w-full items-start gap-3 p-3.5 text-left transition hover:bg-slate-50 ${item.read_at ? '' : 'bg-blue-50/50'}`}><span className={`mt-0.5 h-2 w-2 shrink-0 rounded-full ${item.read_at ? 'bg-slate-200' : 'bg-blue-600'}`}/><span className="min-w-0 flex-1"><b className="block truncate text-xs font-bold text-slate-800">{item.title}</b><span className="mt-1 block text-[11px] leading-4 text-slate-600">{item.message}</span><span className="mt-1.5 block text-[9px] text-slate-400">{new Date(item.created_at).toLocaleString('en-NG')}</span></span></button>)}</div> : <div className="px-5 py-10 text-center"><Bell size={22} className="mx-auto text-slate-300"/><p className="mt-2 text-xs font-semibold text-slate-600">No notifications yet</p></div>}
        </div>
        <footer className="border-t border-slate-100 px-4 py-2"><p className="text-center text-[10px] text-slate-400">Click a notice to mark it as read. You’ll stay on this dashboard.</p></footer>
      </section>
    </>}
  </div>
}
