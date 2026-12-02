import { requireVendor } from '@/lib/supabase/require-vendor'
import VendorDashboardLayout from '@/components/vendor/VendorDashboardLayout'

export const dynamic = 'force-dynamic'

export default async function VendorDashboardRootLayout({ children }: { children: React.ReactNode }) {
  const { profile, user, vendor } = await requireVendor()
  return <VendorDashboardLayout identity={{
    name: profile.full_name || '',
    email: profile.email || user.email || '',
    avatarUrl: profile.avatar_url,
    storeName: vendor.store_name,
    logoUrl: vendor.logo_url,
    brandColor: vendor.brand_color || '#1d4ed8',
    status: vendor.status,
    statusReason: vendor.rejection_reason,
  }}>{children}</VendorDashboardLayout>
}
