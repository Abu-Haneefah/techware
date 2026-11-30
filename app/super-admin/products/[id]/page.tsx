import { notFound } from 'next/navigation'
import { requireSuperAdmin } from '@/lib/supabase/require-super-admin'
import ProductEditor, { type ProductRecord } from './product-editor'

export const dynamic = 'force-dynamic'

export default async function ProductDetailPage({ params }: { params: { id: string } }) {
  const { supabase } = await requireSuperAdmin()
  const [{ data: product, error }, { data: categories }, { data: brands }, { data: images }] = await Promise.all([
    supabase.from('products').select('id,title,slug,brand_id,category_id,price,compare_at_price,stock_quantity,condition,custom_condition,warranty_info,description,specifications,status,created_at,updated_at,approved_by,approved_at').eq('id', params.id).maybeSingle(),
    supabase.from('categories').select('id,name').order('name'),
    supabase.from('brands').select('id,name').order('name'),
    supabase.from('product_images').select('id,url,display_order,is_primary').eq('product_id', params.id).order('display_order'),
  ])
  if (!product && !error) notFound()
  return <ProductEditor initial={product as ProductRecord | null} images={images || []} categories={categories || []} brands={brands || []} loadError={error?.message || ''} />
}
