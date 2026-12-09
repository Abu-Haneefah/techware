import Link from 'next/link'
import { ArrowUpRight, BarChart3, Boxes, Eye, Package, PackageCheck, Plus, Store, TrendingUp } from 'lucide-react'
import { requireVendor } from '@/lib/supabase/require-vendor'

export const dynamic = 'force-dynamic'
const money = (kobo: number) => `₦${(Number(kobo || 0) / 100).toLocaleString('en-NG', { maximumFractionDigits: 0 })}`
const completedOrderStatuses = ['confirmed', 'processing', 'shipped', 'delivered']

export default async function VendorDashboardPage() {
  const { supabase, vendor } = await requireVendor()
  const sixMonthsAgo = new Date()
  sixMonthsAgo.setDate(1)
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5)
  const [{ data: products }, { data: orderItems }] = await Promise.all([
    supabase.from('products').select('id, title, status, stock_quantity, price, created_at, product_images(url, is_primary, display_order)').eq('vendor_id', vendor.id).order('created_at', { ascending: false }),
    supabase.from('order_items').select('quantity, status, unit_price_snapshot, created_at').eq('vendor_id', vendor.id).in('status', completedOrderStatuses),
  ])
  const all = products || []
  const soldItems = orderItems || []
  const unitsSold = soldItems.reduce((sum, item) => sum + item.quantity, 0)
  const recentSales = soldItems.filter((item) => new Date(item.created_at) >= sixMonthsAgo)
  const salesValue = recentSales.reduce((sum, item) => sum + item.quantity * item.unit_price_snapshot, 0)
  const unitsInStock = all.filter((item) => item.status === 'approved').reduce((sum, item) => sum + item.stock_quantity, 0)
  const metrics = [
    { label: 'Total products', value: all.length, icon: Boxes },
    { label: 'Units sold', value: unitsSold, icon: PackageCheck },
    { label: 'Units left in stock', value: unitsInStock, icon: Package },
    { label: 'Awaiting review', value: all.filter((item) => item.status === 'pending').length, icon: Store },
  ]
  const monthlyStats = Array.from({ length: 6 }, (_, index) => {
    const month = new Date()
    month.setDate(1)
    month.setMonth(month.getMonth() - (5 - index))
    const monthRows = recentSales.filter((item) => {
      const date = new Date(item.created_at)
      return date.getMonth() === month.getMonth() && date.getFullYear() === month.getFullYear()
    })
    return {
      label: month.toLocaleDateString('en-NG', { month: 'short' }),
      amount: monthRows.reduce((sum, item) => sum + item.quantity * item.unit_price_snapshot, 0),
      units: monthRows.reduce((sum, item) => sum + item.quantity, 0),
    }
  })
  const maxRevenue = Math.max(1, ...monthlyStats.map((month) => month.amount))

  return <>
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3"><div><p className="text-sm text-slate-500">Your storefront at a glance.</p><h2 className="mt-1 text-2xl font-black text-[#0b1b3f]">Welcome back, {vendor.store_name}</h2></div>{vendor.status === 'approved' && <Link href="/vendor/dashboard/products/new" className="inline-flex h-10 items-center gap-2 rounded-xl px-4 text-sm font-bold text-white" style={{ backgroundColor: vendor.brand_color || '#1d4ed8' }}><Plus size={16}/>Add product</Link>}</div>
    {vendor.status === 'approved' && vendor.rejection_reason && <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">Techware’s latest note: {vendor.rejection_reason}</div>}
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{metrics.map(({ label, value, icon: Icon }) => <div key={label} className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm"><div className="flex items-center justify-between"><p className="text-xs font-semibold text-slate-500">{label}</p><Icon size={17} style={{ color: vendor.brand_color || '#1d4ed8' }}/></div><p className="mt-3 text-2xl font-black text-[#0b1b3f]">{value.toLocaleString('en-NG')}</p></div>)}</div>

    <section className="mt-6 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3"><div><div className="flex items-center gap-2"><BarChart3 size={18} style={{ color: vendor.brand_color || '#1d4ed8' }}/><h3 className="font-extrabold text-[#0b1b3f]">Sales analytics</h3></div><p className="mt-1 text-xs text-slate-400">Confirmed sales over the last six months</p></div><span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700"><TrendingUp size={14}/>{money(salesValue)} total</span></div>
      {soldItems.length ? <div className="mt-5 grid h-44 grid-cols-6 items-end gap-3 border-b border-slate-100 pb-2 sm:gap-5">{monthlyStats.map((month) => <div key={month.label} className="flex h-full min-w-0 flex-col items-center justify-end gap-2"><span className="text-[9px] font-semibold text-slate-400">{month.units} sold</span><div className="flex h-28 w-full items-end rounded-t-lg bg-slate-50"><div aria-label={`${month.label}: ${money(month.amount)} from ${month.units} units`} className="w-full rounded-t-lg transition-all" style={{ height: `${month.amount ? Math.max(8, month.amount / maxRevenue * 100) : 4}%`, backgroundColor: vendor.brand_color || '#1d4ed8' }}/></div><span className="text-[10px] font-semibold text-slate-500">{month.label}</span></div>)}</div> : <div className="mt-5 rounded-xl bg-slate-50 px-4 py-8 text-center"><BarChart3 size={22} className="mx-auto text-slate-300"/><p className="mt-2 text-sm font-semibold text-slate-600">Sales will appear here</p><p className="mt-1 text-xs text-slate-400">Confirmed orders are included in this chart.</p></div>}
      <div className="mt-4 grid gap-3 sm:grid-cols-2"><div className="rounded-xl bg-blue-50/60 p-3"><p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Units sold</p><p className="mt-1 text-lg font-black text-[#0b1b3f]">{unitsSold.toLocaleString('en-NG')}</p></div><div className="rounded-xl bg-emerald-50/60 p-3"><p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Available stock</p><p className="mt-1 text-lg font-black text-[#0b1b3f]">{unitsInStock.toLocaleString('en-NG')}</p></div></div>
    </section>

    <section className="mt-6 overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm"><div className="flex items-center justify-between border-b border-slate-100 p-4 sm:px-5"><div><h3 className="font-extrabold text-[#0b1b3f]">Recent products</h3><p className="mt-1 text-xs text-slate-400">Review listing status and stock.</p></div><Link href="/vendor/dashboard/products" className="inline-flex items-center gap-1 text-xs font-bold" style={{ color: vendor.brand_color || '#1d4ed8' }}>View all <ArrowUpRight size={14}/></Link></div>
      {all.length ? <div className="divide-y divide-slate-50">{all.slice(0, 6).map((product) => { const image = [...(product.product_images || [])].sort((a, b) => Number(b.is_primary) - Number(a.is_primary) || a.display_order - b.display_order)[0]?.url; return <div key={product.id} className="flex items-center gap-3 px-4 py-3 hover:bg-slate-50 sm:px-5"><span className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-xl bg-slate-100 text-[9px] text-slate-400">{image ? <img src={image} alt="" className="h-full w-full object-cover"/> : <Package size={17}/>}</span><Link href={`/vendor/dashboard/products/${product.id}`} className="min-w-0 flex-1"><p className="truncate text-sm font-bold text-slate-800">{product.title}</p><p className="mt-1 text-[11px] text-slate-400">{money(product.price)} · Stock {product.stock_quantity}</p></Link><span className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold capitalize ${product.status === 'approved' ? 'bg-emerald-50 text-emerald-700' : product.status === 'rejected' || product.status === 'suspended' ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-700'}`}>{product.status}</span><Link href={`/vendor/dashboard/products/${product.id}`} aria-label={`View ${product.title}`} className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-slate-200 text-slate-500 hover:border-blue-200 hover:bg-blue-50" style={{ color: vendor.brand_color || '#1d4ed8' }}><Eye size={16}/></Link></div> })}</div> : <div className="p-10 text-center"><Package className="mx-auto text-slate-300"/><p className="mt-3 text-sm font-bold text-slate-700">No products yet</p><p className="mt-1 text-xs text-slate-400">Add a product and submit it for review by Techware.</p>{vendor.status === 'approved' && <Link href="/vendor/dashboard/products/new" className="mt-4 inline-flex h-9 items-center rounded-lg px-4 text-xs font-bold text-white" style={{ backgroundColor: vendor.brand_color || '#1d4ed8' }}>Add your first product</Link>}</div>}</section>
  </>
}
