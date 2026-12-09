'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import { Eye } from 'lucide-react'
import CustomSelect from '@/components/ui/CustomSelect'

export type ProductRow = {
  id: string
  title: string
  slug: string
  price: number
  stock_quantity: number
  status: string
  created_at: string
  categories: { name: string } | { name: string }[] | null
  vendors: { store_name: string } | { store_name: string }[] | null
  product_images: { url: string; is_primary: boolean; display_order: number }[]
}

type Category = { id: string; name: string }
const naira = (kobo: number) => `NGN ${(Number(kobo || 0) / 100).toLocaleString('en-NG', { maximumFractionDigits: 0 })}`

export default function ProductTable({ products, categories }: { products: ProductRow[]; categories: Category[] }) {
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('all')
  const [status, setStatus] = useState('all')
  const [sort, setSort] = useState('newest')
  const [page, setPage] = useState(1)

  const filtered = useMemo(() => products.filter((product) => {
    const categoryName = Array.isArray(product.categories) ? product.categories[0]?.name : product.categories?.name
    return product.title.toLowerCase().includes(search.toLowerCase())
      && (category === 'all' || categoryName === category)
      && (status === 'all' || product.status === status)
  }).sort((a, b) => sort === 'price-low'
    ? a.price - b.price
    : sort === 'price-high'
      ? b.price - a.price
      : new Date(b.created_at).getTime() - new Date(a.created_at).getTime()), [products, search, category, status, sort])

  const pageSize = 20
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize))
  const currentPage = Math.min(page, pageCount)
  const visible = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize)

  return <div className="rounded-2xl border border-slate-100 bg-white shadow-sm">
    <div className="grid gap-3 border-b border-slate-100 p-4 sm:grid-cols-2 lg:grid-cols-4">
      <input aria-label="Search products" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1) }} placeholder="Search product name…" className="rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500" />
      <CustomSelect ariaLabel="Filter by category" placeholder="All categories" value={category} onValueChange={(value) => { setCategory(value); setPage(1) }} triggerClassName="rounded-lg py-2" options={[{ value: 'all', label: 'All categories' }, ...categories.map((item) => ({ value: item.name, label: item.name }))]} />
      <CustomSelect ariaLabel="Filter by status" placeholder="All statuses" value={status} onValueChange={(value) => { setStatus(value); setPage(1) }} triggerClassName="rounded-lg py-2" options={[{ value: 'all', label: 'All statuses' }, ...['draft', 'pending', 'approved', 'rejected', 'suspended', 'archived'].map((item) => ({ value: item, label: `${item.charAt(0).toUpperCase()}${item.slice(1)}` }))]} />
      <CustomSelect ariaLabel="Sort products" value={sort} onValueChange={(value) => { setSort(value); setPage(1) }} triggerClassName="rounded-lg py-2" options={[{ value: 'newest', label: 'Newest first' }, { value: 'price-low', label: 'Price: low to high' }, { value: 'price-high', label: 'Price: high to low' }]} />
    </div>
    <div className="overflow-x-auto">
      <table className="w-full min-w-[920px] text-left text-sm">
        <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-400"><tr><th className="px-5 py-3">Product</th><th className="px-4 py-3">Vendor</th><th className="px-4 py-3">Category</th><th className="px-4 py-3">Price</th><th className="px-4 py-3">Stock</th><th className="px-4 py-3">Status</th><th className="px-5 py-3">Added</th><th className="px-5 py-3 text-right">View</th></tr></thead>
        <tbody>{visible.map((product) => {
          const categoryName = Array.isArray(product.categories) ? product.categories[0]?.name : product.categories?.name
          const image = [...product.product_images].sort((a, b) => Number(b.is_primary) - Number(a.is_primary) || a.display_order - b.display_order)[0]?.url
          const vendor = Array.isArray(product.vendors) ? product.vendors[0]?.store_name : product.vendors?.store_name
          return <tr key={product.id} className="border-t border-slate-50 hover:bg-slate-50/70">
            <td className="px-5 py-3"><Link href={`/super-admin/products/${product.id}`} className="flex items-center gap-3"><span className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-lg bg-slate-100 text-xs text-slate-400">{image ? <img src={image} alt="" className="h-full w-full object-cover" /> : 'No image'}</span><span><b className="block text-[#0b1b3f]">{product.title}</b><small className="text-slate-400">{product.slug}</small></span></Link></td>
            <td className="px-4 py-3">{vendor ? <span className="inline-flex rounded-full bg-gradient-to-r from-amber-50 via-yellow-100 to-amber-50 px-2.5 py-1 text-[10px] font-extrabold tracking-wide text-amber-800 ring-1 ring-amber-200">{vendor}</span> : <span className="text-slate-400">Techware</span>}</td><td className="px-4 py-3 text-slate-600">{categoryName || '—'}</td><td className="px-4 py-3 font-semibold">{naira(product.price)}</td><td className="px-4 py-3">{product.stock_quantity}</td><td className="px-4 py-3"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${product.status === 'approved' ? 'bg-emerald-50 text-emerald-700' : product.status === 'pending' ? 'bg-amber-50 text-amber-700' : product.status === 'rejected' || product.status === 'suspended' ? 'bg-rose-50 text-rose-700' : 'bg-slate-100 text-slate-600'}`}>{product.status === 'approved' ? 'Approved' : product.status}</span></td><td className="px-5 py-3 text-slate-500">{new Date(product.created_at).toLocaleDateString('en-NG')}</td>
            <td className="px-5 py-3 text-right"><Link href={`/super-admin/products/${product.id}`} aria-label={`View ${product.title}`} title="View product details" className="inline-grid h-9 w-9 place-items-center rounded-lg border border-slate-200 text-slate-500 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"><Eye size={16} /></Link></td>
          </tr>
        })}{visible.length === 0 && <tr><td colSpan={8} className="p-10 text-center text-slate-400">No products match these filters.</td></tr>}</tbody>
      </table>
    </div>
    <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-xs text-slate-500"><span>Showing {filtered.length ? (currentPage - 1) * pageSize + 1 : 0}–{Math.min(currentPage * pageSize, filtered.length)} of {filtered.length}</span><div className="flex gap-2"><button disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)} className="rounded-lg border border-slate-200 px-3 py-1.5 disabled:opacity-40">Previous</button><span className="px-2 py-1.5">{currentPage} / {pageCount}</span><button disabled={currentPage === pageCount} onClick={() => setPage(currentPage + 1)} className="rounded-lg border border-slate-200 px-3 py-1.5 disabled:opacity-40">Next</button></div></div>
  </div>
}
