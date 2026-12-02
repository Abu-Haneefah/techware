import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import NotificationsInbox, { type NotificationRow } from '@/components/notifications/NotificationsInbox'

export const dynamic = 'force-dynamic'

export default async function NotificationsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/account?next=%2Fnotifications')

  const [{ data: profile }, { data: notifications }] = await Promise.all([
    supabase.from('profiles').select('role').eq('id', user.id).maybeSingle(),
    supabase.from('notifications').select('id, title, message, href, created_at, read_at').eq('user_id', user.id).order('created_at', { ascending: false }).limit(100),
  ])
  const backHref = profile?.role === 'super_admin' ? '/super-admin' : profile?.role === 'vendor' ? '/vendor/dashboard' : '/account'
  return <NotificationsInbox initialNotifications={(notifications || []) as NotificationRow[]} backHref={backHref}/>
}
