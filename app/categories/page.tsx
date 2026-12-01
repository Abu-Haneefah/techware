'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ChevronRight, Package } from 'lucide-react'
import { getLiveCategories } from '@/lib/supabase-service'

type Category = { id: string; name: string; slug: string; description?: string | null }

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    void getLiveCategories().then((data) => {
      if (active) {
        setCategories(data)
        setLoading(false)
      }
    })
    return () => { active = false }
  }, [])

  return <div className="min-h-screen bg-tw-grey">
    <div className="border-b border-gray-100 bg-white"><div className="container-max px-4 py-3 md:px-6 lg:px-8"><nav className="flex items-center gap-2 text-sm text-gray-500"><Link href="/" className="hover:text-tw-blue">Home</Link><ChevronRight size={14}/><span className="font-medium text-tw-navy">Categories</span></nav></div></div>
    <div className="container-max px-4 py-8 md:px-6 md:py-12 lg:px-8"><h1 className="mb-2 text-2xl font-black text-tw-navy sm:text-3xl">Shop by category</h1><p className="mb-6 text-sm text-gray-500">Browse categories available in the marketplace.</p>{loading ? <div className="rounded-2xl bg-white p-10 text-center text-sm text-gray-500">Loading categories…</div> : categories.length === 0 ? <div className="rounded-2xl bg-white p-10 text-center text-sm text-gray-500">There are no categories available yet.</div> : <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">{categories.map((category) => <Link key={category.id} href={`/category/${category.slug}`} className="rounded-2xl border border-gray-100 bg-white p-4 shadow-card transition hover:-translate-y-0.5 hover:shadow-card-hover sm:p-6"><Package size={22} className="mb-3 text-tw-blue"/><h2 className="font-bold text-tw-navy">{category.name}</h2>{category.description && <p className="mt-1 line-clamp-2 text-xs text-gray-500">{category.description}</p>}</Link>)}</div>}</div>
  </div>
}
