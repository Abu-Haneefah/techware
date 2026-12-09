'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { ChevronRight, Heart, ShoppingBag, Trash2, Check } from 'lucide-react'
import ProductCard from '@/components/ui/ProductCard'
import { getLiveProducts } from '@/lib/supabase-service'
import type { LiveProduct } from '@/lib/supabase-service'
import { useShop } from '@/context/ShopContext'

export default function WishlistPage() {
  const { wishlist: wishlistIds, toggleWishlist, addToCart } = useShop()
  const [products, setProducts] = useState<LiveProduct[]>([])
  const [loading, setLoading] = useState(true)
  const [addedAll, setAddedAll] = useState(false)

  useEffect(() => {
    let active = true
    void getLiveProducts().then((data) => {
      if (!active) return
      setProducts(data)
      setLoading(false)
    })
    return () => { active = false }
  }, [])

  const wishlistItems = useMemo(() => products.filter((product) => wishlistIds.includes(product.id)), [products, wishlistIds])

  const handleAddAll = () => {
    wishlistItems.forEach((p) => addToCart(p))
    setAddedAll(true)
    setTimeout(() => setAddedAll(false), 2000)
  }

  return (
    <div className="min-h-screen bg-tw-grey">
      {/* Breadcrumb */}
      <div className="bg-white border-b border-gray-100">
        <div className="container-max mx-auto px-4 md:px-6 lg:px-8 py-3">
          <nav className="flex items-center gap-2 text-sm text-gray-500">
            <Link href="/" className="hover:text-tw-blue transition-colors">Home</Link>
            <ChevronRight size={14} />
            <span className="text-tw-navy font-medium">Wishlist</span>
          </nav>
        </div>
      </div>

      <div className="container-max mx-auto px-4 md:px-6 lg:px-8 py-8">
        <h1 className="text-2xl md:text-3xl font-black text-tw-navy mb-6 flex items-center gap-3">
          <Heart size={28} className="text-red-500 fill-red-500" />
          My Wishlist
          <span className="text-base font-normal text-gray-400">({wishlistItems.length} items)</span>
        </h1>

        {loading ? <div className="rounded-2xl bg-white p-12 text-center text-sm text-gray-500">Loading your saved products…</div> : wishlistItems.length === 0 ? (
          <div className="rounded-2xl bg-white p-8 text-center shadow-card sm:p-16">
            <Heart size={42} className="mx-auto mb-4 text-gray-200 sm:h-14 sm:w-14" />
            <h2 className="text-lg font-bold text-tw-navy mb-2">Your wishlist is empty</h2>
            <p className="text-gray-500 text-sm mb-6">Save products you love by clicking the heart icon.</p>
            <Link href="/products" className="btn-primary inline-flex">Browse Products</Link>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Move all to cart */}
            <div className="flex items-center justify-between bg-white rounded-2xl p-4 shadow-card">
              <p className="text-sm text-gray-600">{wishlistItems.length} saved items</p>
              <button
                onClick={handleAddAll}
                className="btn-primary text-sm py-2.5 inline-flex items-center gap-1.5"
              >
                {addedAll ? <Check size={15} /> : <ShoppingBag size={15} />}
                {addedAll ? 'Added to Cart ✓' : 'Add All to Cart'}
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-5">
              {wishlistItems.map((product) => (
                <div key={product.id} className="relative">
                  <ProductCard product={product} />
                  <button
                    onClick={() => toggleWishlist(product.id)}
                    className="absolute top-3 right-3 w-8 h-8 bg-red-500 text-white rounded-xl flex items-center justify-center shadow-md hover:bg-red-600 transition-colors z-10"
                    aria-label="Remove from wishlist"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
