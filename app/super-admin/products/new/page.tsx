import { requireSuperAdmin } from '@/lib/supabase/require-super-admin'
import ProductCreateForm from './ProductCreateForm'

export const dynamic = 'force-dynamic'

export default async function NewProductPage() {
  const { supabase } = await requireSuperAdmin()
  const [{ data: categories, error: categoryError }, { data: brands, error: brandError }] = await Promise.all([
    supabase.from('categories').select('id, name').order('display_order').order('name'),
    supabase.from('brands').select('id, name').order('name'),
  ])

  const loadError = categoryError || brandError
  return <>
    {loadError && <div role="alert" className="mb-4 rounded-xl border border-rose-100 bg-rose-50 p-4 text-sm text-rose-700">Could not load product categories and brands: {loadError.message}</div>}
    <ProductCreateForm categories={categories || []} brands={brands || []} />
  </>
}
