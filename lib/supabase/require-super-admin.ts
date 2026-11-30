import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

/** Authenticate and authorize admin pages on the server before rendering. */
export async function requireSuperAdmin() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/super-admin/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, full_name, email, role, is_active, avatar_url')
    .eq('id', user.id)
    .maybeSingle()

  if (!profile || profile.role !== 'super_admin' || profile.is_active !== true) {
    redirect('/super-admin/login?error=unauthorized')
  }
  return { supabase, user, profile }
}
