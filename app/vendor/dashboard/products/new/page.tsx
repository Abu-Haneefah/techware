import { requireVendor } from '@/lib/supabase/require-vendor'
import ProductCreateForm from '@/app/super-admin/products/new/ProductCreateForm'
import { redirect } from 'next/navigation'

export const dynamic = 'force-dynamic'

export default async function VendorNewProductPage() {
  const { supabase, vendor } = await requireVendor()
  if (vendor.status !== 'approved') redirect('/vendor/dashboard')
  const [{ data: categories }, { data: brands }] = await Promise.all([
    supabase.from('categories').select('id, name').order('display_order').order('name'),
    supabase.from('brands').select('id, name').order('name'),
  ])

  return <ProductCreateForm categories={categories || []} brands={brands || []} mode="vendor" vendorId={vendor.id} vendorColor={vendor.brand_color || '#1d4ed8'}/>
}
