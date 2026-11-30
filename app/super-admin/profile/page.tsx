import { requireSuperAdmin } from '@/lib/supabase/require-super-admin'
import ProductAdminLayout from '@/components/admin/ProductAdminLayout'
import SuperAdminProfileForm from '@/components/admin/SuperAdminProfileForm'

export const dynamic = 'force-dynamic'

export default async function SuperAdminProfilePage() {
  const { supabase, profile, user } = await requireSuperAdmin()
  const { data: profileExtras } = await supabase.from('profiles').select('gender').eq('id', user.id).maybeSingle()
  const name = profile.full_name || 'Super Admin'
  const email = profile.email || user.email || ''
  return <ProductAdminLayout name={name} email={email} avatarUrl={profile.avatar_url}>
    <div className="mb-6"><p className="text-sm text-slate-400">Account details</p><h2 className="mt-1 text-2xl font-black text-[#0b1b3f]">Profile settings</h2><p className="mt-2 max-w-xl text-sm leading-6 text-slate-500">Personal details for the super admin who operates Techware, the marketplace’s first vendor.</p></div>
    <div className="max-w-3xl"><SuperAdminProfileForm userId={user.id} initialName={name} email={email} initialGender={profileExtras?.gender || null} initialAvatarUrl={profile.avatar_url || null} /></div>
  </ProductAdminLayout>
}
