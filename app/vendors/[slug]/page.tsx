'use client'

import { useState } from 'react'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import {
  ShieldCheck,
  Star,
  MapPin,
  ChevronRight,
  Package,
  Phone,
  Mail,
  Calendar,
  CheckCircle2,
  Filter,
} from 'lucide-react'
import { getVendorBySlug, getVendorProducts } from '@/lib/mock-data'
import ProductCard from '@/components/ui/ProductCard'

interface Props {
  params: { slug: string }
}

export default function VendorStorefrontPage({ params }: Props) {
  const vendor = getVendorBySlug(params.slug)
  const [selectedCategory, setSelectedCategory] = useState('All')

  if (!vendor) {
    notFound()
  }

  const products = getVendorProducts(vendor.slug)

  const categories = ['All', ...Array.from(new Set(products.map((p) => p.category)))]

  const filteredProducts = selectedCategory === 'All'
    ? products
    : products.filter((p) => p.category.toLowerCase() === selectedCategory.toLowerCase())

  return (
    <div className="min-h-screen bg-tw-grey pb-20">
      {/* Breadcrumb */}
      <div className="bg-white border-b border-gray-100">
        <div className="container-max mx-auto px-4 md:px-6 lg:px-8 py-3">
          <nav className="flex items-center gap-2 text-sm text-gray-500">
            <Link href="/" className="hover:text-tw-blue transition-colors">Home</Link>
            <ChevronRight size={14} />
            <Link href="/vendors" className="hover:text-tw-blue transition-colors">Vendors</Link>
            <ChevronRight size={14} />
            <span className="text-tw-navy font-medium">{vendor.name}</span>
          </nav>
        </div>
      </div>

      {/* Storefront Header */}
      <div className="bg-gradient-to-r from-tw-navy via-tw-blue to-tw-navy py-10 md:py-14 text-white relative">
        <div className="container-max mx-auto px-4 md:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 md:w-20 md:h-20 rounded-2xl bg-white flex items-center justify-center p-3 relative flex-shrink-0 shadow-lg">
                <div className="w-full h-full bg-tw-navy rounded-xl flex items-center justify-center relative">
                  <span className="text-white font-black text-2xl md:text-3xl">T</span>
                  <span className="w-3 h-3 rounded-full bg-tw-green absolute top-2 right-2 border-2 border-tw-navy" />
                </div>
              </div>

              <div>
                <div className="flex items-center gap-2 flex-wrap mb-1">
                  <h1 className="text-2xl md:text-3xl font-black">{vendor.name}</h1>
                  {vendor.is_official && (
                    <span className="px-2.5 py-0.5 rounded-full bg-tw-green text-white text-xs font-bold shadow-sm">
                      Official Flagship Store
                    </span>
                  )}
                </div>
                <p className="text-white/80 text-xs md:text-sm max-w-lg mb-2">
                  {vendor.tagline}
                </p>
                <div className="flex items-center gap-3 text-xs text-white/70 flex-wrap">
                  <span className="flex items-center gap-1">
                    <MapPin size={13} className="text-tw-green" /> {vendor.location}, {vendor.state}
                  </span>
                  <span>•</span>
                  <span className="flex items-center gap-1">
                    <Calendar size={13} className="text-tw-green" /> Vendor since {vendor.joined_date}
                  </span>
                  <span>•</span>
                  <span className="flex items-center gap-1 font-semibold text-yellow-300">
                    <Star size={13} className="fill-current" /> {vendor.rating} ({vendor.review_count} ratings)
                  </span>
                </div>
              </div>
            </div>

            {/* Contact buttons */}
            <div className="flex items-center gap-2.5 w-full md:w-auto">
              <a
                href={`https://wa.me/2349069115484?text=Hi%20${encodeURIComponent(vendor.name)}%2C%20I%20have%20an%20inquiry%20regarding%20your%20products%20on%20Techware`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-green py-2.5 px-5 text-xs font-bold inline-flex items-center gap-1.5 flex-1 md:flex-none justify-center shadow-green"
              >
                <Phone size={14} /> WhatsApp Store
              </a>
              <a
                href={`mailto:${vendor.email}`}
                className="btn-outline-white py-2.5 px-4 text-xs inline-flex items-center gap-1.5 flex-1 md:flex-none justify-center"
              >
                <Mail size={14} /> Email
              </a>
            </div>
          </div>

          {/* Badges strip */}
          <div className="flex items-center gap-2 pt-6 mt-6 border-t border-white/10 flex-wrap">
            {vendor.badges.map((b) => (
              <span
                key={b}
                className="text-[11px] px-3 py-1 rounded-full bg-white/10 text-white/90 font-medium flex items-center gap-1.5"
              >
                <CheckCircle2 size={12} className="text-tw-green" /> {b}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="container-max mx-auto px-4 md:px-6 lg:px-8 pt-8">
        {/* Category filters */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
          <div>
            <h2 className="text-xl font-bold text-tw-navy">
              Store Catalog ({filteredProducts.length} items)
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">
              All items are stocked and guaranteed authentic.
            </p>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
            <Filter size={14} className="text-gray-400 mr-1" />
            {categories.map((c) => (
              <button
                key={c}
                onClick={() => setSelectedCategory(c)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold capitalize whitespace-nowrap transition-all ${
                  selectedCategory === c
                    ? 'bg-tw-navy text-white shadow-sm'
                    : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        {/* Product Grid */}
        {filteredProducts.length === 0 ? (
          <div className="bg-white rounded-3xl p-12 text-center shadow-card">
            <Package size={40} className="mx-auto text-gray-300 mb-3" />
            <h3 className="text-base font-bold text-tw-navy mb-1">No products found</h3>
            <p className="text-xs text-gray-400">There are no products listed in this category.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-5 mb-12">
            {filteredProducts.map((p) => (
              <ProductCard key={p.id} product={p} layout="grid" />
            ))}
          </div>
        )}

        {/* Buyer Protection Guarantee */}
        <div className="bg-white rounded-3xl p-6 md:p-8 shadow-card border border-gray-100 grid md:grid-cols-3 gap-6 text-center">
          <div className="flex flex-col items-center">
            <div className="w-12 h-12 rounded-2xl bg-blue-50 text-tw-blue flex items-center justify-center mb-3">
              <ShieldCheck size={24} />
            </div>
            <h4 className="font-bold text-tw-navy text-sm mb-1">100% Genuine Guarantee</h4>
            <p className="text-xs text-gray-500">Every product listed by this vendor is authentic and verified.</p>
          </div>
          <div className="flex flex-col items-center">
            <div className="w-12 h-12 rounded-2xl bg-green-50 text-tw-green flex items-center justify-center mb-3">
              <CheckCircle2 size={24} />
            </div>
            <h4 className="font-bold text-tw-navy text-sm mb-1">Warranty Backed</h4>
            <p className="text-xs text-gray-500">Includes valid manufacturer warranty and hassle-free returns.</p>
          </div>
          <div className="flex flex-col items-center">
            <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center mb-3">
              <Package size={24} />
            </div>
            <h4 className="font-bold text-tw-navy text-sm mb-1">Fast Delivery</h4>
            <p className="text-xs text-gray-500">Same day dispatch in Lagos, express shipping across 36 states.</p>
          </div>
        </div>
      </div>
    </div>
  )
}
