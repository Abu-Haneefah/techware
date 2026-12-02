import { requireVendor } from '@/lib/supabase/require-vendor'
import VendorInventoryTable from '@/components/vendor/VendorInventoryTable'

export const dynamic = 'force-dynamic'

export default async function VendorInventoryPage() {
  const { supabase, vendor } = await requireVendor()
  const { data } = await supabase.from('products').select('id, title, stock_quantity, status').eq('vendor_id', vendor.id).eq('status', 'approved').order('title')
  return <VendorInventoryTable products={data || []} vendorStatus={vendor.status}/>
}
