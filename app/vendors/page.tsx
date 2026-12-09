/* eslint-disable @next/next/no-img-element */
'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, ChevronRight, MapPin, Package, Phone, Search, ShieldCheck, Store } from 'lucide-react'
import { getLiveProducts, getLiveVendors } from '@/lib/supabase-service'
import type { LiveVendor } from '@/lib/supabase-service'

export default function VendorsPage() {
  const [vendors, setVendors] = useState<LiveVendor[]>([])
  const [productCounts, setProductCounts] = useState<Record<string, number>>({})
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    void Promise.all([getLiveVendors(), getLiveProducts()]).then(([liveVendors, products]) => {
      if (!active) return
      setVendors(liveVendors)
      setProductCounts(products.reduce<Record<string, number>>((counts, product) => {
        if (product.vendorId) counts[product.vendorId] = (counts[product.vendorId] || 0) + 1
        return counts
      }, {}))
      setLoading(false)
    })
    return () => { active = false }
  }, [])

  const filtered = useMemo(() => vendors.filter((vendor) => `${vendor.store_name} ${vendor.tagline || ''} ${vendor.description || ''}`.toLowerCase().includes(search.toLowerCase())), [vendors, search])

  return <div className="min-h-screen bg-tw-grey pb-12 sm:pb-20">
    <div className="border-b border-gray-100 bg-white"><div className="container-max px-4 py-3 md:px-6 lg:px-8"><nav className="flex items-center gap-2 text-sm text-gray-500"><Link href="/" className="hover:text-tw-blue">Home</Link><ChevronRight size={14}/><span className="font-medium text-tw-navy">Vendors</span></nav></div></div>
    <div className="relative overflow-hidden bg-gradient-to-br from-tw-navy via-tw-blue to-tw-navy py-10 sm:py-14"><div className="container-max relative z-10 px-4 text-center md:px-6 lg:px-8"><div className="mb-4 inline-flex items-center gap-2 rounded-full border border-tw-green/30 bg-tw-green/20 px-3 py-1.5 text-[11px] font-bold text-tw-green sm:px-4 sm:text-xs"><ShieldCheck size={15}/> Approved marketplace vendors</div><h1 className="mb-3 text-2xl font-black tracking-tight text-white sm:text-4xl">Techware <span className="text-tw-green">Vendors</span></h1><p className="mx-auto mb-6 max-w-xl text-xs leading-relaxed text-white/75 sm:mb-8 sm:text-sm">Browse approved vendor storefronts and their live product listings.</p><div className="relative mx-auto max-w-xl"><Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 sm:left-4" size={17}/><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search vendor storefronts…" className="h-11 w-full rounded-xl bg-white pl-10 pr-3 text-xs text-tw-navy outline-none shadow-lg focus:ring-2 focus:ring-tw-blue sm:h-12 sm:rounded-2xl sm:pl-11 sm:pr-4 sm:text-sm"/></div></div></div>
    <div className="container-max px-4 pt-7 md:px-6 lg:px-8 sm:pt-8"><div className="mb-5"><h2 className="text-lg font-bold text-tw-navy sm:text-xl">Approved Vendors ({loading ? '…' : filtered.length})</h2><p className="mt-1 text-[11px] text-gray-500 sm:text-xs">Storefront details and counts are loaded from the live catalog.</p></div>
      {loading ? <div className="rounded-2xl bg-white p-10 text-center text-sm text-gray-500">Loading vendors…</div> : filtered.length === 0 ? <div className="rounded-2xl bg-white p-10 text-center text-sm text-gray-500">No approved vendors match this search.</div> : <div className="mb-10 grid gap-3 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">{filtered.map((vendor) => {
        const phone = (vendor.whatsapp_phone || '').replace(/\D/g, '')
        return <article key={vendor.id} className="flex flex-col justify-between rounded-2xl border border-gray-100 bg-white p-4 shadow-card sm:rounded-3xl sm:p-6"><div><div className="flex items-center gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-xl bg-blue-50 text-tw-blue sm:h-12 sm:w-12">{vendor.logo_url ? <img src={vendor.logo_url} alt="" className="h-full w-full object-cover"/> : <Store size={20}/>}</span><div className="min-w-0"><h3 className="truncate text-sm font-bold text-tw-navy sm:text-base">{vendor.store_name}</h3><p className="mt-0.5 flex items-center gap-1 text-[10px] text-gray-400 sm:text-xs"><MapPin size={12}/> Techware marketplace</p></div></div><p className="mt-3 line-clamp-2 text-xs leading-relaxed text-gray-600">{vendor.tagline || vendor.description || 'Approved Techware vendor storefront.'}</p><div className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-tw-grey px-2.5 py-1.5 text-[10px] text-gray-600 sm:text-xs"><Package size={13} className="text-tw-blue"/>{productCounts[vendor.id] || 0} live products</div></div><div className="mt-4 flex items-center gap-2 border-t border-gray-100 pt-3"><Link href={`/vendors/${vendor.slug}`} className="inline-flex h-9 flex-1 items-center justify-center gap-1 rounded-lg bg-tw-blue px-3 text-[11px] font-bold text-white transition hover:bg-tw-blue-dark sm:h-10 sm:text-xs">View storefront <ArrowRight size={13}/></Link>{phone && <a href={`https://wa.me/${phone}?text=${encodeURIComponent(`Hi ${vendor.store_name}, I found your store on Techware`)}`} target="_blank" rel="noopener noreferrer" aria-label={`Contact ${vendor.store_name} on WhatsApp`} className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-emerald-50 text-emerald-700 sm:h-10 sm:w-10"><Phone size={15}/></a>}</div></article>
      })}</div>}
      <div className="rounded-2xl bg-gradient-to-r from-tw-blue to-tw-navy p-5 text-white sm:rounded-3xl sm:p-10"><h2 className="text-lg font-black sm:text-2xl">Want to sell on Techware?</h2><p className="mt-2 max-w-xl text-xs text-white/75 sm:text-sm">Apply to join the marketplace and manage your product listings through your vendor account.</p><Link href="/vendor/register/apply" className="mt-4 inline-flex h-10 items-center gap-2 rounded-lg bg-white px-4 text-xs font-bold text-tw-navy sm:text-sm">Apply as a vendor <ArrowRight size={15}/></Link></div>
    </div>
  </div>
}
