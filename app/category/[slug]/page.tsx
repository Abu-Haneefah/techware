'use client'

import { useEffect, useMemo, useState } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { ChevronRight, Package } from 'lucide-react'
import ProductCard from '@/components/ui/ProductCard'
import { getLiveCategories, getLiveProducts } from '@/lib/supabase-service'
import type { LiveProduct } from '@/lib/supabase-service'

type Category = { id: string; name: string; slug: string; description?: string | null }

export default function CategoryPage() {
  const params = useParams()
  const slug = String(params.slug || '')
  const [categories, setCategories] = useState<Category[]>([])
  const [products, setProducts] = useState<LiveProduct[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    void Promise.all([getLiveCategories(), getLiveProducts()]).then(([liveCategories, liveProducts]) => {
      if (!active) return
      setCategories(liveCategories)
      setProducts(liveProducts)
      setLoading(false)
    })
    return () => { active = false }
  }, [])

  const category = categories.find((item) => item.slug === slug)
  const matchingProducts = useMemo(() => products.filter((product) => product.category === slug), [products, slug])

  return <div className="min-h-screen bg-tw-grey">
    <div className="border-b border-gray-100 bg-white"><div className="container-max px-4 py-3 md:px-6 lg:px-8"><nav className="flex items-center gap-2 text-sm text-gray-500"><Link href="/" className="hover:text-tw-blue">Home</Link><ChevronRight size={14}/><Link href="/products" className="hover:text-tw-blue">Products</Link><ChevronRight size={14}/><span className="font-medium text-tw-navy">{category?.name || 'Category'}</span></nav></div></div>
    <div className="bg-gradient-to-r from-tw-navy to-tw-blue py-8 sm:py-12"><div className="container-max px-4 text-center md:px-6 lg:px-8"><Package size={36} className="mx-auto mb-3 text-white/80"/><h1 className="mb-2 text-2xl font-black text-white sm:text-4xl">{category?.name || 'Category'}</h1>{category?.description && <p className="mx-auto max-w-lg text-sm text-white/70 sm:text-base">{category.description}</p>}<div className="mt-4 inline-flex rounded-full bg-white/10 px-4 py-1.5 text-sm text-white">{loading ? 'Loading products…' : `${matchingProducts.length} products available`}</div></div></div>
    <div className="container-max px-4 py-8 md:px-6 md:py-10 lg:px-8">
      {!loading && !category ? <div className="rounded-2xl bg-white p-8 text-center shadow-card"><h2 className="font-bold text-tw-navy">Category not found</h2><Link href="/categories" className="mt-3 inline-flex text-sm font-semibold text-tw-blue">Browse categories</Link></div> : loading ? <div className="rounded-2xl bg-white p-10 text-center text-sm text-gray-500">Loading products…</div> : matchingProducts.length === 0 ? <div className="rounded-2xl bg-white p-10 text-center shadow-card sm:p-16"><h2 className="mb-2 text-lg font-bold text-tw-navy">No products in this category yet</h2><p className="mb-4 text-sm text-gray-500">Browse the products currently available in our marketplace.</p><Link href="/products" className="btn-primary inline-flex h-10 px-4 py-2 text-sm">View all products</Link></div> : <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">{matchingProducts.map((product) => <ProductCard key={product.id} product={product}/>)}</div>}
    </div>
  </div>
}
