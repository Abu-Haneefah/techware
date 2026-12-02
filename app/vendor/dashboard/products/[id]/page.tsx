import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, Package } from 'lucide-react'
import { requireVendor } from '@/lib/supabase/require-vendor'
import VendorReviewConversation from '@/components/vendor/VendorReviewConversation'
import VendorProductResubmit from '@/components/vendor/VendorProductResubmit'
import VendorRejectedProductEditor from '@/components/vendor/VendorRejectedProductEditor'

export const dynamic = 'force-dynamic'
const money = (kobo: number) => `₦${(Number(kobo || 0) / 100).toLocaleString('en-NG', { maximumFractionDigits: 0 })}`

export default async function VendorProductDetailsPage({ params }: { params: { id: string } }) {
  const { supabase, vendor } = await requireVendor()
  const { data: product } = await supabase.from('products').select('id, title, slug, description, price, compare_at_price, stock_quantity, status, rejection_reason, created_at, categories(name), brands(name), product_images(url, display_order, is_primary), video_url').eq('id', params.id).eq('vendor_id', vendor.id).maybeSingle()
  if (!product) notFound()
  const images = [...(product.product_images || [])].sort((a, b) => a.display_order - b.display_order)
  const categoryRelation = product.categories as unknown as { name: string } | { name: string }[] | null
  const brandRelation = product.brands as unknown as { name: string } | { name: string }[] | null
  const category = Array.isArray(categoryRelation) ? categoryRelation[0]?.name : categoryRelation?.name
  const brand = Array.isArray(brandRelation) ? brandRelation[0]?.name : brandRelation?.name
  return <>
    <div className="mb-5"><Link href="/vendor/dashboard/products" className="inline-flex items-center gap-2 text-sm font-semibold" style={{ color: vendor.brand_color || '#1d4ed8' }}><ArrowLeft size={16}/>Products</Link><p className="mt-3 text-[10px] font-bold uppercase tracking-[.16em] text-slate-400">Product review</p><h2 className="mt-1 text-2xl font-black text-[#0b1b3f]">{product.title}</h2></div>
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
      <section className="space-y-5 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm sm:p-5"><div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{images.map((image, index) => <img key={image.url} src={image.url} alt={`${product.title} ${index + 1}`} className="aspect-square w-full rounded-xl bg-slate-50 object-contain"/>)}{!images.length && <div className="grid aspect-square place-items-center rounded-xl bg-slate-50 text-slate-300"><Package/></div>}</div>{product.video_url && <video src={product.video_url} controls className="max-h-72 w-full rounded-xl bg-slate-950"/>}{product.status === 'rejected' && vendor.status === 'approved' ? <VendorRejectedProductEditor product={{ id: product.id, title: product.title, price: product.price, stock_quantity: product.stock_quantity, description: product.description }}/> : <div><p className="text-xs font-bold text-slate-400">Description</p><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600">{product.description || 'No description provided.'}</p></div>}<VendorReviewConversation vendorId={vendor.id} productId={product.id} role="vendor" disabled={vendor.status === 'suspended'}/></section>
      <aside className="h-fit space-y-4 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm sm:p-5"><span className={`inline-flex rounded-full px-3 py-1.5 text-xs font-bold capitalize ${product.status === 'approved' ? 'bg-emerald-50 text-emerald-700' : product.status === 'rejected' || product.status === 'suspended' ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-700'}`}>{product.status === 'approved' ? 'Live' : product.status === 'pending' ? 'In review' : product.status}</span>{product.status === 'rejected' && vendor.status === 'approved' && <VendorProductResubmit productId={product.id} productName={product.title} brandColor={vendor.brand_color || '#1d4ed8'}/>}<div className="grid grid-cols-2 gap-2"><div className="rounded-xl bg-slate-50 p-3"><p className="text-[10px] font-bold uppercase text-slate-400">Price</p><p className="mt-1 text-sm font-extrabold text-[#0b1b3f]">{money(product.price)}</p></div><div className="rounded-xl bg-slate-50 p-3"><p className="text-[10px] font-bold uppercase text-slate-400">Stock</p><p className="mt-1 text-sm font-extrabold text-[#0b1b3f]">{product.stock_quantity}</p></div></div><dl className="space-y-2 text-xs"><div className="flex justify-between gap-3"><dt className="text-slate-400">Category</dt><dd className="text-right font-semibold text-slate-700">{category || '—'}</dd></div><div className="flex justify-between gap-3"><dt className="text-slate-400">Brand</dt><dd className="text-right font-semibold text-slate-700">{brand || '—'}</dd></div><div className="flex justify-between gap-3"><dt className="text-slate-400">Submitted</dt><dd className="text-right font-semibold text-slate-700">{new Date(product.created_at).toLocaleDateString('en-NG')}</dd></div></dl>{product.rejection_reason && <div className="rounded-xl border border-rose-100 bg-rose-50 p-3"><p className="text-[10px] font-bold uppercase tracking-wide text-rose-700">Techware review note</p><p className="mt-1 text-xs leading-5 text-rose-800">{product.rejection_reason}</p></div>}{vendor.status !== 'suspended' && product.status !== 'approved' && product.status !== 'pending' && <p className="text-[11px] leading-5 text-slate-400">Reply to Techware below. Update your listing and submit it again when ready.</p>}</aside>
    </div>
  </>
}
