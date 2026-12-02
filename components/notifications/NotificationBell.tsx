'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import { Bell } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

export default function NotificationBell({ className = '' }: { className?: string }) {
  const supabase = useMemo(() => createClient(), [])
  const [unreadCount, setUnreadCount] = useState(0)

  useEffect(() => {
    let active = true
    async function refreshCount() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { if (active) setUnreadCount(0); return }
      const { count } = await supabase.from('notifications').select('id', { count: 'exact', head: true }).eq('user_id', user.id).is('read_at', null)
      if (active) setUnreadCount(count || 0)
    }
    void refreshCount()
    const interval = window.setInterval(() => void refreshCount(), 30000)
    window.addEventListener('focus', refreshCount)
    return () => { active = false; window.clearInterval(interval); window.removeEventListener('focus', refreshCount) }
  }, [supabase])

  return <Link href="/notifications" aria-label={unreadCount ? `Notifications, ${unreadCount} unread` : 'Notifications'} title="Notifications" className={`relative grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-slate-100 text-slate-500 transition hover:bg-slate-50 ${className}`}>
    <Bell size={17}/>
    {unreadCount > 0 && <span className="absolute -right-1 -top-1 grid min-h-4 min-w-4 place-items-center rounded-full bg-rose-500 px-1 text-[9px] font-bold leading-none text-white">{unreadCount > 99 ? '99+' : unreadCount}</span>}
  </Link>
}
