'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import ProductCard from '@/components/ui/ProductCard'
import { getLiveCollections, getLiveProducts, type LiveCollection, type LiveProduct } from '@/lib/supabase-service'

export default function FeaturedProducts() {
  const [products, setProducts] = useState<LiveProduct[]>([])
  const [collections, setCollections] = useState<LiveCollection[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let mounted = true
    Promise.all([getLiveProducts(), getLiveCollections()]).then(([data, liveCollections]) => {
      if (mounted) {
        setProducts(data)
        setCollections(liveCollections)
        setLoading(false)
      }
    })
    return () => {
      mounted = false
    }
  }, [])

  const productsForCollection = (collection: LiveCollection) => {
    const assignedIds = new Set(collection.productIds)
    const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000
    return products.filter((product) => assignedIds.has(product.id) || (
      collection.auto_new_arrivals && product.created_at && new Date(product.created_at).getTime() >= cutoff
    )).slice(0, 8)
  }

  return (
    <div aria-label="Curated product collections">
      {loading ? <section className="section-padding bg-white"><div className="container-max rounded-2xl bg-tw-grey p-10 text-center text-sm text-gray-500">Loading collections…</div></section> : collections.map((collection) => {
        const collectionProducts = productsForCollection(collection)
        if (!collectionProducts.length) return null
        return <section key={collection.id} className="section-padding bg-white even:bg-tw-grey" aria-label={collection.name}>
          <div className="container-max">
            <div className="mb-6 flex items-end justify-between gap-3 sm:mb-8">
              <div className="min-w-0"><h2 className="section-title truncate">{collection.name}</h2><p className="section-subtitle line-clamp-2">{collection.description || `Browse ${collection.name.toLowerCase()} from Techware vendors.`}</p></div>
              <Link href="/products" className="hidden shrink-0 items-center gap-1.5 text-sm font-semibold text-tw-blue transition-colors hover:text-tw-blue-dark md:flex">View all <ArrowRight size={16} /></Link>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 md:gap-6">
              {collectionProducts.map((product) => <ProductCard key={product.id} product={product} layout="grid" />)}
            </div>
            <div className="mt-6 text-center md:hidden"><Link href="/products" className="btn-outline inline-flex h-10 items-center px-5 py-2 text-sm">View all products <ArrowRight size={15} /></Link></div>
          </div>
        </section>
      })}
    </div>
  )
}
