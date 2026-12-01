/* eslint-disable @next/next/no-img-element */
'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Heart, ShoppingBag, Star, Eye, Check, Package } from 'lucide-react'
import { useShop } from '@/context/ShopContext'

export interface ProductCardData {
  id: string
  title: string
  slug: string
  brand: string
  price: number       // in kobo
  compare_at_price?: number | null
  condition: 'new' | 'open_box' | 'refurbished' | 'custom'
  condition_label?: string | null
  average_rating: number
  review_count: number
  stock_quantity: number
  image: string
  badge?: string
  badge_color?: string
  specs?: string
  vendorId?: string | null
}

function formatPrice(kobo: number) {
  return '₦' + (kobo / 100).toLocaleString('en-NG')
}

function StarRating({ rating, count }: { rating: number; count: number }) {
  return (
    <div className="flex items-center gap-1">
      <div className="flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            size={12}
            className={
              star <= Math.round(rating)
                ? 'text-amber-400 fill-amber-400'
                : 'text-gray-200 fill-gray-200'
            }
          />
        ))}
      </div>
      <span className="text-xs text-gray-500">({count})</span>
    </div>
  )
}

interface ProductCardProps {
  product: ProductCardData
  layout?: 'grid' | 'list'
}

export default function ProductCard({ product, layout = 'grid' }: ProductCardProps) {
  const { addToCart, toggleWishlist, isInWishlist } = useShop()
  const wishlisted = isInWishlist(product.id)
  const [added, setAdded] = useState(false)

  const handleAdd = () => {
    addToCart(product)
    setAdded(true)
    setTimeout(() => setAdded(false), 1500)
  }

  const discount = product.compare_at_price && product.compare_at_price > product.price
    ? Math.round((1 - product.price / product.compare_at_price) * 100)
    : null

  if (layout === 'list') {
    return (
      <div className="card-product flex flex-row group">
        {/* Image */}
        <Link href={`/product/${product.slug}`} aria-label={`View ${product.title}`} className="relative block w-28 shrink-0 overflow-hidden bg-gray-50 sm:w-40 md:w-52">
          {product.image ? <img src={product.image} alt={product.title} className="h-full min-h-32 w-full object-cover transition-transform duration-500 group-hover:scale-105" /> : <span className="grid min-h-32 place-items-center text-gray-300"><Package size={30} /></span>}
          {product.badge && <span className={`absolute left-2 top-2 hidden rounded-full px-2 py-0.5 text-xs font-bold sm:inline-flex ${product.badge_color}`}>{product.badge}</span>}
        </Link>

        {/* Info */}
        <div className="flex min-w-0 flex-1 flex-col gap-2.5 p-2.5 sm:flex-row sm:gap-4 sm:p-4">
          <div className="min-w-0 flex-1 space-y-1.5 sm:space-y-2">
            <span className="text-xs font-semibold text-tw-blue uppercase tracking-wider">{product.brand}</span>
            <Link href={`/product/${product.slug}`}>
              <h3 className="text-sm md:text-base font-semibold text-tw-navy hover:text-tw-blue transition-colors leading-snug">
                {product.title}
              </h3>
            </Link>
            {product.specs && <p className="text-xs text-gray-500">{product.specs}</p>}
            <StarRating rating={product.average_rating} count={product.review_count} />
            {product.condition !== 'new' && (
              <span className="text-xs text-purple-600 font-medium capitalize">{product.condition_label || product.condition.replace('_', ' ')}</span>
            )}
            {product.stock_quantity <= 5 && product.stock_quantity > 0 && (
              <p className="text-xs text-red-500 font-medium">Only {product.stock_quantity} left!</p>
            )}
            {product.stock_quantity === 0 && (
              <p className="text-xs text-red-500 font-medium">Out of stock</p>
            )}
          </div>

          {/* Price + actions */}
          <div className="flex flex-col items-start md:items-end justify-between gap-3 md:min-w-[160px]">
            <div>
              <div className="text-base font-black text-tw-navy sm:text-lg">{formatPrice(product.price)}</div>
              {product.compare_at_price && (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-gray-400 line-through">{formatPrice(product.compare_at_price)}</span>
                  {discount && (
                    <span className="text-xs font-bold text-red-500">-{discount}%</span>
                  )}
                </div>
              )}
            </div>
            <div className="flex gap-2 w-full md:w-auto">
              <button
                onClick={() => toggleWishlist(product.id)}
                className={`w-9 h-9 rounded-xl flex items-center justify-center border transition-all duration-200 ${
                  wishlisted
                    ? 'bg-red-50 border-red-200 text-red-500'
                    : 'border-gray-200 text-gray-400 hover:border-red-200 hover:text-red-400'
                }`}
              >
                <Heart size={16} className={wishlisted ? 'fill-current' : ''} />
              </button>
              <button
                onClick={handleAdd}
                className={`btn-primary h-8 flex-1 gap-1 rounded-lg px-2 py-1 text-[11px] transition-all sm:h-9 sm:gap-2 sm:rounded-xl sm:px-4 sm:py-2 sm:text-sm md:flex-none ${
                  added ? 'bg-tw-green border-tw-green text-white' : ''
                }`}
              >
                {added ? <Check size={15} /> : <ShoppingBag size={15} />}
                {added ? 'Added' : 'Add to Cart'}
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="card-product group flex flex-col">
      {/* Image */}
      <div className="relative aspect-square overflow-hidden bg-gray-50">
        <Link href={`/product/${product.slug}`} aria-label={`View ${product.title}`} className="absolute inset-0 z-0 grid place-items-center">
          {product.image ? <img src={product.image} alt={product.title} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" /> : <Package size={38} className="text-gray-300" />}
        </Link>

        {product.badge && (
          <span className={`absolute left-3 top-3 hidden rounded-full px-2.5 py-1 text-xs font-bold sm:inline-flex ${product.badge_color}`}>
            {product.badge}
          </span>
        )}
        {discount && (
          <span className="absolute top-3 right-3 text-xs font-bold px-2.5 py-1 rounded-full bg-red-500 text-white">
            -{discount}%
          </span>
        )}

        {/* Hover overlay */}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-tw-navy/10 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
          <Link
            href={`/product/${product.slug}`}
            className="pointer-events-auto flex h-9 w-9 items-center justify-center rounded-xl bg-white shadow-card transition-colors duration-150 hover:bg-tw-blue hover:text-white"
            aria-label={`Quick view ${product.title}`}
          >
            <Eye size={16} />
          </Link>
        </div>

        {/* Wishlist */}
        <button
          onClick={() => toggleWishlist(product.id)}
          className={`absolute bottom-3 right-3 w-8 h-8 rounded-xl flex items-center justify-center transition-all duration-200 shadow-md ${
            wishlisted
              ? 'bg-red-500 text-white'
              : 'bg-white text-gray-500 hover:bg-red-50 hover:text-red-500 opacity-0 group-hover:opacity-100'
          }`}
        >
          <Heart size={14} className={wishlisted ? 'fill-current' : ''} />
        </button>
      </div>

      {/* Info */}
      <div className="flex flex-1 flex-col gap-1.5 p-2.5 sm:gap-2 sm:p-4">
        <span className="text-xs font-semibold text-tw-blue uppercase tracking-wider">{product.brand}</span>
        <Link href={`/product/${product.slug}`}>
          <h3 className="text-sm font-semibold text-tw-navy leading-snug hover:text-tw-blue transition-colors line-clamp-2">
            {product.title}
          </h3>
        </Link>
        {product.specs && <p className="text-xs text-gray-500">{product.specs}</p>}
        <StarRating rating={product.average_rating} count={product.review_count} />
        {product.condition !== 'new' && (
          <span className="text-xs text-purple-600 font-medium capitalize">{product.condition_label || product.condition.replace('_', ' ')}</span>
        )}
        {product.stock_quantity <= 5 && product.stock_quantity > 0 && (
          <p className="text-xs text-red-500 font-medium">Only {product.stock_quantity} left!</p>
        )}
        <div className="flex items-baseline gap-2 mt-auto pt-1">
          <span className="text-base font-black text-tw-navy">{formatPrice(product.price)}</span>
          {product.compare_at_price && (
            <span className="text-xs text-gray-400 line-through">{formatPrice(product.compare_at_price)}</span>
          )}
        </div>
        <button
          onClick={handleAdd}
          className={`btn-primary mt-1 h-9 w-full gap-1.5 rounded-lg px-2 py-1.5 text-[11px] transition-all sm:h-10 sm:gap-2 sm:rounded-xl sm:px-4 sm:py-2 sm:text-sm ${
            added ? 'bg-tw-green border-tw-green text-white' : ''
          }`}
        >
          {added ? <Check size={15} /> : <ShoppingBag size={15} />}
          {added ? 'Added' : 'Add to Cart'}
        </button>
      </div>
    </div>
  )
}
