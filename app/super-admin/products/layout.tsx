import { requireSuperAdmin } from '@/lib/supabase/require-super-admin'
import ProductAdminLayout from '@/components/admin/ProductAdminLayout'

export const dynamic = 'force-dynamic'

export default async function ProductsLayout({ children }: { children: React.ReactNode }) {
  const { profile, user } = await requireSuperAdmin()
  return <ProductAdminLayout name={profile.full_name || ''} email={profile.email || user.email || ''} avatarUrl={profile.avatar_url}>{children}</ProductAdminLayout>
}
