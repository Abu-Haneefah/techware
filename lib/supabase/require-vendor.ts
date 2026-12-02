import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

export async function requireVendor() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/vendor/login')

  const [{ data: profile }, { data: vendor }] = await Promise.all([
    supabase.from('profiles').select('id, full_name, email, avatar_url, role').eq('id', user.id).maybeSingle(),
    supabase.from('vendors').select('id, profile_id, store_name, slug, status, logo_url, brand_color, tagline, whatsapp_phone, rejection_reason').eq('profile_id', user.id).maybeSingle(),
  ])

  if (!profile || !vendor || !['approved', 'suspended'].includes(vendor.status)) {
    redirect(vendor?.status === 'pending' || vendor?.status === 'rejected' ? '/vendor/register/apply' : '/vendor/login')
  }

  return { supabase, user, profile, vendor }
}
