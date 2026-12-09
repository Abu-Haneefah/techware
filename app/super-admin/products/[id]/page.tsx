import { notFound } from 'next/navigation'
import { requireSuperAdmin } from '@/lib/supabase/require-super-admin'
import ProductEditor, { type ProductRecord } from './product-editor'

export const dynamic = 'force-dynamic'

export default async function ProductDetailPage({ params }: { params: { id: string } }) {
  const { supabase } = await requireSuperAdmin()
  const [{ data: product, error }, { data: categories }, { data: brands }, { data: images }, { data: collections }, { data: productCollections }] = await Promise.all([
    supabase.from('products').select('id,vendor_id,title,slug,brand_id,category_id,price,compare_at_price,stock_quantity,condition,custom_condition,warranty_info,pss_available,description,specifications,status,rejection_reason,created_at,updated_at,approved_by,approved_at').eq('id', params.id).maybeSingle(),
    supabase.from('categories').select('id,name').order('name'),
    supabase.from('brands').select('id,name').order('name'),
    supabase.from('product_images').select('id,url,storage_path,display_order,is_primary').eq('product_id', params.id).order('display_order'),
    supabase.from('collections').select('id,name,auto_new_arrivals').order('display_order'),
    supabase.from('product_collections').select('collection_id').eq('product_id', params.id),
  ])
  if (!product && !error) notFound()
  const { data: vendor } = product?.vendor_id
    ? await supabase.from('vendors').select('status, store_name').eq('id', product.vendor_id).maybeSingle()
    : { data: null }
  return <ProductEditor initial={product as ProductRecord | null} images={images || []} categories={categories || []} brands={brands || []} collections={collections || []} selectedCollectionIds={(productCollections || []).map((row) => row.collection_id)} vendorStatus={vendor?.status || null} vendorName={vendor?.store_name || null} loadError={error?.message || ''} />
}
