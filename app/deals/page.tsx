'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { ChevronRight, Zap, ArrowRight } from 'lucide-react'
import ProductCard from '@/components/ui/ProductCard'
import { getLiveProducts } from '@/lib/supabase-service'
import type { LiveProduct } from '@/lib/supabase-service'

export default function DealsPage() {
  const [products, setProducts] = useState<LiveProduct[]>([])
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    let active = true
    void getLiveProducts().then((data) => { if (active) { setProducts(data); setLoading(false) } })
    return () => { active = false }
  }, [])
  const deals = useMemo(() => products.filter((product) => product.compare_at_price && product.compare_at_price > product.price), [products])

  return <div className="min-h-screen bg-tw-grey">
    <div className="border-b border-gray-100 bg-white"><div className="container-max px-4 py-3 md:px-6 lg:px-8"><nav className="flex items-center gap-2 text-sm text-gray-500"><Link href="/" className="hover:text-tw-blue">Home</Link><ChevronRight size={14}/><span className="font-medium text-tw-navy">Deals</span></nav></div></div>
    <div className="bg-gradient-to-br from-tw-navy via-tw-blue to-tw-blue-dark py-10 text-center sm:py-16"><div className="container-max px-4"><span className="mb-4 inline-flex items-center gap-2 rounded-full border border-tw-green/30 bg-tw-green/20 px-4 py-1.5 text-sm font-semibold text-tw-green"><Zap size={14}/> Current offers</span><h1 className="mb-3 text-3xl font-black text-white sm:text-5xl">Products on sale</h1><p className="mx-auto max-w-lg text-sm text-white/70 sm:text-base">Discounted products currently available in the marketplace.</p></div></div>
    <div className="container-max space-y-6 px-4 py-8 md:px-6 md:py-10 lg:px-8"><div className="flex items-center justify-between"><div><h2 className="text-xl font-black text-tw-navy sm:text-2xl">Active discounts</h2><p className="mt-1 text-xs text-gray-500 sm:text-sm">{loading ? 'Loading offers…' : `${deals.length} discounted products`}</p></div><Link href="/products" className="inline-flex items-center gap-1 text-xs font-semibold text-tw-blue sm:text-sm">All products <ArrowRight size={15}/></Link></div>
      {loading ? <div className="rounded-2xl bg-white p-10 text-center text-sm text-gray-500">Loading current offers…</div> : deals.length === 0 ? <div className="rounded-2xl bg-white p-10 text-center text-sm text-gray-500 sm:p-12">There are no active discounts right now.</div> : <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">{deals.map((product) => <ProductCard key={product.id} product={product}/>)}</div>}
    </div>
  </div>
}
