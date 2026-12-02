import { requireSuperAdmin } from '@/lib/supabase/require-super-admin'
import ProductTable, { type ProductRow } from './ProductTable'
import Link from 'next/link'
import { Plus } from 'lucide-react'

export const dynamic = 'force-dynamic'

export default async function ProductsPage() {
  const { supabase } = await requireSuperAdmin()
  const [{ data: products, error }, { data: categories }] = await Promise.all([
    supabase.from('products').select('id,title,slug,price,stock_quantity,status,created_at,categories(name),vendors(store_name),product_images(url,is_primary,display_order)').order('created_at', { ascending: false }),
    supabase.from('categories').select('id,name').order('name'),
  ])
  return <>
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3"><div><p className="text-sm text-slate-400">Manage your marketplace product catalog.</p><h2 className="mt-1 text-2xl font-black text-[#0b1b3f]">Products</h2><p className="mt-2 text-xs text-slate-400">Collection filters are coming soon.</p></div><Link href="/super-admin/products/new" className="inline-flex h-10 items-center gap-2 rounded-xl bg-blue-700 px-4 text-sm font-bold text-white shadow-sm transition hover:bg-blue-800"><Plus size={16}/>Add product</Link></div>
    {error ? <div role="alert" className="rounded-xl border border-rose-100 bg-rose-50 p-4 text-sm text-rose-700">Could not load products: {error.message}</div> : <ProductTable products={(products || []) as ProductRow[]} categories={(categories || []) as { id:string; name:string }[]} />}
  </>
}

