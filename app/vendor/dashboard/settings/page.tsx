import { requireVendor } from '@/lib/supabase/require-vendor'
import VendorSettingsForm from '@/components/vendor/VendorSettingsForm'

export const dynamic = 'force-dynamic'

export default async function VendorSettingsPage() {
  const { vendor } = await requireVendor()
  return <VendorSettingsForm vendor={{
    id: vendor.id,
    store_name: vendor.store_name,
    tagline: vendor.tagline || '',
    whatsapp_phone: vendor.whatsapp_phone || '',
    logo_url: vendor.logo_url || '',
    brand_color: vendor.brand_color || '#1d4ed8',
    status: vendor.status,
  }}/>
}
