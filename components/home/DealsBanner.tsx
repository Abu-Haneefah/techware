'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, Tag, Zap } from 'lucide-react'
import { getLiveProducts } from '@/lib/supabase-service'
import type { LiveProduct } from '@/lib/supabase-service'

export default function DealsBanner() {
  const [products, setProducts] = useState<LiveProduct[]>([])
  useEffect(() => { let active = true; void getLiveProducts().then((data) => { if (active) setProducts(data) }); return () => { active = false } }, [])
  const deals = useMemo(() => products.filter((product) => product.compare_at_price && product.compare_at_price > product.price), [products])
  const newest = products.slice(0, 2)
  if (!deals.length && !newest.length) return null
  const maxDiscount = deals.reduce((max, product) => Math.max(max, Math.round((1 - product.price / (product.compare_at_price || product.price)) * 100)), 0)

  return <section className="section-padding bg-tw-grey" aria-label="Marketplace highlights">
    <div className="container-max">
      <div className="grid gap-3 sm:grid-cols-2 sm:gap-5">
        {deals.length > 0 && <Link href={`/product/${deals[0].slug}`} className="group relative overflow-hidden rounded-2xl bg-gradient-to-br from-tw-navy to-tw-blue p-5 text-white transition hover:-translate-y-0.5 sm:rounded-3xl sm:p-8"><span className="inline-flex items-center gap-1.5 rounded-full bg-tw-green px-3 py-1 text-[10px] font-bold sm:text-xs"><Zap size={12}/> Live discounts</span><h2 className="mt-4 text-xl font-black sm:text-3xl">Up to {maxDiscount}% off</h2><p className="mt-2 line-clamp-2 text-xs text-white/75 sm:text-sm">{deals.slice(0, 2).map((product) => product.title).join(' · ')}</p><span className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-tw-green sm:text-sm">Shop offers <ArrowRight size={15}/></span></Link>}
        {newest.length > 0 && <Link href={`/product/${newest[0].slug}`} className="group relative overflow-hidden rounded-2xl bg-gradient-to-br from-purple-700 to-purple-950 p-5 text-white transition hover:-translate-y-0.5 sm:rounded-3xl sm:p-8"><span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-[10px] font-bold sm:text-xs"><Tag size={12}/> Recently added</span><h2 className="mt-4 text-xl font-black sm:text-3xl">New in the marketplace</h2><p className="mt-2 line-clamp-2 text-xs text-white/75 sm:text-sm">{newest.map((product) => product.title).join(' · ')}</p><span className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-yellow-200 sm:text-sm">Explore new products <ArrowRight size={15}/></span></Link>}
      </div>
    </div>
  </section>
}
