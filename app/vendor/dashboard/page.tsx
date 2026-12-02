import Link from 'next/link'
import { ArrowUpRight, Boxes, Eye, Package, Plus, Store } from 'lucide-react'
import { requireVendor } from '@/lib/supabase/require-vendor'
import VendorReviewConversation from '@/components/vendor/VendorReviewConversation'

export const dynamic = 'force-dynamic'
const money = (kobo: number) => `₦${(Number(kobo || 0) / 100).toLocaleString('en-NG', { maximumFractionDigits: 0 })}`

export default async function VendorDashboardPage() {
  const { supabase, vendor } = await requireVendor()
  const { data: products } = await supabase.from('products').select('id, title, status, stock_quantity, price, created_at, product_images(url, is_primary, display_order)').eq('vendor_id', vendor.id).order('created_at', { ascending: false })
  const all = products || []
  const metrics = [
    { label: 'Total products', value: all.length, icon: Boxes },
    { label: 'Live in marketplace', value: all.filter((item) => item.status === 'approved').length, icon: Store },
    { label: 'Awaiting review', value: all.filter((item) => item.status === 'pending').length, icon: Package },
    { label: 'Low stock', value: all.filter((item) => item.status === 'approved' && item.stock_quantity < 5).length, icon: Package },
  ]
  return <>
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3"><div><p className="text-sm text-slate-500">Your storefront at a glance.</p><h2 className="mt-1 text-2xl font-black text-[#0b1b3f]">Welcome back, {vendor.store_name}</h2></div>{vendor.status === 'approved' && <Link href="/vendor/dashboard/products/new" className="inline-flex h-10 items-center gap-2 rounded-xl px-4 text-sm font-bold text-white" style={{ backgroundColor: vendor.brand_color || '#1d4ed8' }}><Plus size={16}/>Add product</Link>}</div>
    {vendor.status === 'approved' && vendor.rejection_reason && <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">Techware’s latest note: {vendor.rejection_reason}</div>}
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{metrics.map(({ label, value, icon: Icon }) => <div key={label} className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm"><div className="flex items-center justify-between"><p className="text-xs font-semibold text-slate-500">{label}</p><Icon size={17} style={{ color: vendor.brand_color || '#1d4ed8' }}/></div><p className="mt-3 text-2xl font-black text-[#0b1b3f]">{value}</p></div>)}</div>
    <section className="mt-6 overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm"><div className="flex items-center justify-between border-b border-slate-100 p-4 sm:px-5"><div><h3 className="font-extrabold text-[#0b1b3f]">Recent products</h3><p className="mt-1 text-xs text-slate-400">Review statuses and stock for your latest listings.</p></div><Link href="/vendor/dashboard/products" className="inline-flex items-center gap-1 text-xs font-bold" style={{ color: vendor.brand_color || '#1d4ed8' }}>View all <ArrowUpRight size={14}/></Link></div>
      {all.length ? <div className="divide-y divide-slate-50">{all.slice(0, 6).map((product) => { const image = [...(product.product_images || [])].sort((a, b) => Number(b.is_primary) - Number(a.is_primary) || a.display_order - b.display_order)[0]?.url; return <div key={product.id} className="flex items-center gap-3 px-4 py-3 hover:bg-slate-50 sm:px-5"><span className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-xl bg-slate-100 text-[9px] text-slate-400">{image ? <img src={image} alt="" className="h-full w-full object-cover"/> : <Package size={17}/>}</span><Link href={`/vendor/dashboard/products/${product.id}`} className="min-w-0 flex-1"><p className="truncate text-sm font-bold text-slate-800">{product.title}</p><p className="mt-1 text-[11px] text-slate-400">{money(product.price)} · Stock {product.stock_quantity}</p></Link><span className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold capitalize ${product.status === 'approved' ? 'bg-emerald-50 text-emerald-700' : product.status === 'rejected' || product.status === 'suspended' ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-700'}`}>{product.status}</span><Link href={`/vendor/dashboard/products/${product.id}`} aria-label={`View ${product.title}`} className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-slate-200 text-slate-500 hover:border-blue-200 hover:bg-blue-50" style={{ color: vendor.brand_color || '#1d4ed8' }}><Eye size={16}/></Link></div> })}</div> : <div className="p-10 text-center"><Package className="mx-auto text-slate-300"/><p className="mt-3 text-sm font-bold text-slate-700">No products yet</p><p className="mt-1 text-xs text-slate-400">Add a product and submit it for review by Techware.</p>{vendor.status === 'approved' && <Link href="/vendor/dashboard/products/new" className="mt-4 inline-flex h-9 items-center rounded-lg px-4 text-xs font-bold text-white" style={{ backgroundColor: vendor.brand_color || '#1d4ed8' }}>Add your first product</Link>}</div>}</section>
    <div className="mt-6"><VendorReviewConversation vendorId={vendor.id} role="vendor" disabled={vendor.status === 'suspended'}/></div>
  </>
}
