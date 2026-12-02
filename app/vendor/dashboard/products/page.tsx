import Link from 'next/link'
import { Plus } from 'lucide-react'
import { requireVendor } from '@/lib/supabase/require-vendor'

export const dynamic = 'force-dynamic'
const money = (kobo: number) => `₦${(Number(kobo || 0) / 100).toLocaleString('en-NG', { maximumFractionDigits: 0 })}`

export default async function VendorProductsPage() {
  const { supabase, vendor } = await requireVendor()
  const { data: products, error } = await supabase.from('products').select('id, title, slug, price, stock_quantity, status, rejection_reason, created_at, categories(name), product_images(url, is_primary, display_order)').eq('vendor_id', vendor.id).order('created_at', { ascending: false })
  return <>
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3"><div><p className="text-sm text-slate-500">Create listings for Techware to review.</p><h2 className="mt-1 text-2xl font-black text-[#0b1b3f]">Products</h2></div>{vendor.status === 'approved' && <Link href="/vendor/dashboard/products/new" className="inline-flex h-10 items-center gap-2 rounded-xl px-4 text-sm font-bold text-white" style={{ backgroundColor: vendor.brand_color || '#1d4ed8' }}><Plus size={16}/>Add product</Link>}</div>
    {error ? <div className="rounded-xl border border-rose-100 bg-rose-50 p-4 text-sm text-rose-700">Could not load products: {error.message}</div> : products?.length ? <div className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm"><div className="divide-y divide-slate-100">{products.map((product) => {
      const image = [...(product.product_images || [])].sort((a, b) => Number(b.is_primary) - Number(a.is_primary) || a.display_order - b.display_order)[0]?.url
      const categoryRelation = product.categories as unknown as { name: string } | { name: string }[] | null
      const category = Array.isArray(categoryRelation) ? categoryRelation[0]?.name : categoryRelation?.name
      return <Link key={product.id} href={`/vendor/dashboard/products/${product.id}`} className="flex items-center gap-3 p-3 hover:bg-slate-50 sm:gap-4 sm:p-4"><span className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-xl bg-slate-100 text-[10px] text-slate-400">{image ? <img src={image} alt="" className="h-full w-full object-cover"/> : 'No image'}</span><span className="min-w-0 flex-1"><b className="block truncate text-sm text-[#0b1b3f]">{product.title}</b><small className="mt-1 block truncate text-xs text-slate-400">{category || 'Uncategorized'} · {money(product.price)} · Stock {product.stock_quantity}</small></span><span className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold capitalize ${product.status === 'approved' ? 'bg-emerald-50 text-emerald-700' : product.status === 'rejected' || product.status === 'suspended' ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-700'}`}>{product.status === 'approved' ? 'Live' : product.status === 'pending' ? 'In review' : product.status}</span></Link>
    })}</div></div> : <div className="rounded-2xl border border-slate-100 bg-white p-10 text-center"><p className="text-sm font-bold text-slate-700">Your product list is empty</p><p className="mt-1 text-xs text-slate-400">Submit products for review and track their status here.</p></div>}
  </>
}
