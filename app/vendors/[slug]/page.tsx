/* eslint-disable @next/next/no-img-element */
'use client'

import { useEffect, useMemo, useState } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Calendar, ChevronRight, MapPin, Package, Phone, Store } from 'lucide-react'
import ProductCard from '@/components/ui/ProductCard'
import { getLiveProducts, getLiveVendors } from '@/lib/supabase-service'
import type { LiveProduct, LiveVendor } from '@/lib/supabase-service'

export default function VendorStorefrontPage() {
  const params = useParams()
  const slug = String(params.slug || '')
  const [vendor, setVendor] = useState<LiveVendor | null>(null)
  const [products, setProducts] = useState<LiveProduct[]>([])
  const [category, setCategory] = useState('All')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    void Promise.all([getLiveVendors(), getLiveProducts()]).then(([vendors, allProducts]) => {
      if (!active) return
      const currentVendor = vendors.find((item) => item.slug === slug) || null
      setVendor(currentVendor)
      setProducts(currentVendor ? allProducts.filter((product) => product.vendorId === currentVendor.id) : [])
      setLoading(false)
    })
    return () => { active = false }
  }, [slug])

  const categories = useMemo(() => ['All', ...Array.from(new Set(products.map((product) => product.category).filter(Boolean)))], [products])
  const filtered = category === 'All' ? products : products.filter((product) => product.category === category)
  const phone = (vendor?.whatsapp_phone || '').replace(/\D/g, '')

  return <div className="min-h-screen bg-tw-grey pb-12 sm:pb-20">
    <div className="border-b border-gray-100 bg-white"><div className="container-max px-4 py-3 md:px-6 lg:px-8"><nav className="flex items-center gap-2 text-sm text-gray-500"><Link href="/" className="hover:text-tw-blue">Home</Link><ChevronRight size={14}/><Link href="/vendors" className="hover:text-tw-blue">Vendors</Link><ChevronRight size={14}/><span className="truncate font-medium text-tw-navy">{vendor?.store_name || 'Storefront'}</span></nav></div></div>
    {loading ? <div className="grid min-h-[50vh] place-items-center text-sm text-gray-500">Loading vendor storefront…</div> : !vendor ? <div className="container-max px-4 py-12"><div className="rounded-2xl bg-white p-8 text-center"><Store size={30} className="mx-auto mb-3 text-gray-300"/><h1 className="font-bold text-tw-navy">Storefront not found</h1><p className="mt-2 text-sm text-gray-500">This vendor is not currently listed.</p><Link href="/vendors" className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-tw-blue"><ArrowLeft size={15}/> Browse vendors</Link></div></div> : <>
      <div className="bg-gradient-to-r from-tw-navy via-tw-blue to-tw-navy py-8 text-white sm:py-12"><div className="container-max flex flex-col gap-5 px-4 sm:flex-row sm:items-center sm:justify-between md:px-6 lg:px-8"><div className="flex items-center gap-3 sm:gap-4"><span className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-xl bg-white/15 sm:h-16 sm:w-16">{vendor.logo_url ? <img src={vendor.logo_url} alt="" className="h-full w-full object-cover"/> : <Store size={23}/>}</span><div className="min-w-0"><h1 className="text-xl font-black sm:text-3xl">{vendor.store_name}</h1>{vendor.tagline && <p className="mt-1 line-clamp-2 text-xs text-white/75 sm:text-sm">{vendor.tagline}</p>}<p className="mt-2 flex flex-wrap items-center gap-3 text-[10px] text-white/65 sm:text-xs"><span className="flex items-center gap-1"><MapPin size={12}/> Techware marketplace</span><span className="flex items-center gap-1"><Calendar size={12}/> Listed {new Date(vendor.created_at).toLocaleDateString('en-NG', { month: 'short', year: 'numeric' })}</span></p></div></div>{phone && <a href={`https://wa.me/${phone}?text=${encodeURIComponent(`Hi ${vendor.store_name}, I have an inquiry about your Techware products`)}`} target="_blank" rel="noopener noreferrer" className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 text-xs font-bold text-white transition hover:bg-emerald-600 sm:h-11 sm:text-sm"><Phone size={15}/> WhatsApp store</a>}</div></div>
      <div className="container-max px-4 py-7 md:px-6 lg:px-8 sm:py-10"><div className="mb-5 flex flex-wrap items-end justify-between gap-3"><div><h2 className="text-xl font-black text-tw-navy sm:text-2xl">Store products</h2><p className="mt-1 text-xs text-gray-500 sm:text-sm">{filtered.length} live products</p></div><div className="flex max-w-full gap-2 overflow-x-auto pb-1">{categories.map((item) => <button key={item} onClick={() => setCategory(item)} className={`h-8 shrink-0 rounded-lg px-3 text-[11px] font-semibold capitalize sm:h-9 sm:text-xs ${category === item ? 'bg-tw-navy text-white' : 'border border-gray-200 bg-white text-gray-600'}`}>{item === 'All' ? 'All categories' : item.replaceAll('-', ' ')}</button>)}</div></div>{filtered.length === 0 ? <div className="rounded-2xl bg-white p-10 text-center"><Package size={30} className="mx-auto mb-3 text-gray-300"/><p className="text-sm text-gray-500">This storefront has no products in this category.</p></div> : <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">{filtered.map((product) => <ProductCard key={product.id} product={product}/>)}</div>}</div>
    </>}
  </div>
}
