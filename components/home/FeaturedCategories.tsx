'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Laptop, Keyboard, Mouse, Plug, Smartphone, Headphones, ArrowRight } from 'lucide-react'
import { getLiveCategories, getLiveProducts } from '@/lib/supabase-service'

const visuals = [
  { Icon: Laptop, gradient: 'from-blue-600 to-slate-900' },
  { Icon: Keyboard, gradient: 'from-purple-500 to-purple-700' },
  { Icon: Mouse, gradient: 'from-orange-400 to-orange-600' },
  { Icon: Plug, gradient: 'from-emerald-600 to-emerald-800' },
  { Icon: Smartphone, gradient: 'from-pink-500 to-rose-600' },
  { Icon: Headphones, gradient: 'from-cyan-500 to-cyan-700' },
]

export default function FeaturedCategories() {
  const [categories, setCategories] = useState<Array<{ id: string; name: string; slug: string; description?: string | null }>>([])
  const [counts, setCounts] = useState<Record<string, number>>({})

  useEffect(() => {
    let mounted = true
    void Promise.all([getLiveCategories(), getLiveProducts()]).then(([liveCategories, products]) => {
      if (!mounted) return
      setCategories(liveCategories)
      setCounts(products.reduce<Record<string, number>>((result, product) => {
        result[product.category] = (result[product.category] || 0) + 1
        return result
      }, {}))
    })
    return () => { mounted = false }
  }, [])

  return (
    <section className="section-padding bg-tw-grey" aria-label="Product categories">
      <div className="container-max">
        <div className="mb-8 flex items-end justify-between">
          <div>
            <h2 className="section-title">Shop by Category</h2>
            <p className="section-subtitle">Browse the categories currently in our marketplace.</p>
          </div>
          <Link href="/categories" className="hidden items-center gap-1.5 text-sm font-semibold text-tw-blue hover:text-tw-blue-dark transition-colors duration-150 md:flex">
            All categories <ArrowRight size={16} />
          </Link>
        </div>
        {categories.length === 0 ? <p className="rounded-2xl bg-white p-8 text-center text-sm text-gray-500">No categories are available yet.</p> : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-6">
            {categories.map((category, index) => {
              const { Icon, gradient } = visuals[index % visuals.length]
              const count = counts[category.slug] || 0
              return <Link key={category.id} href={`/category/${category.slug}`} className="group relative aspect-[3/4] overflow-hidden rounded-2xl shadow-card transition-all duration-300 hover:-translate-y-1 hover:shadow-card-hover sm:aspect-[2/3] lg:aspect-auto lg:h-48">
                <div className={`absolute inset-0 bg-gradient-to-br ${gradient} opacity-90 transition-opacity group-hover:opacity-100`} />
                <div className="relative z-10 flex h-full flex-col justify-between p-3 sm:p-4">
                  <div>
                    <div className="mb-2 grid h-9 w-9 place-items-center rounded-xl bg-white/20 sm:mb-3 sm:h-10 sm:w-10"><Icon size={20} className="text-white" /></div>
                    <h3 className="text-sm font-bold text-white sm:text-base">{category.name}</h3>
                    {category.description && <p className="mt-0.5 hidden text-xs text-white/70 sm:block">{category.description}</p>}
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] text-white/70 sm:text-xs">{count} {count === 1 ? 'item' : 'items'}</span>
                    <span className="grid h-6 w-6 place-items-center rounded-full bg-white/20"><ArrowRight size={12} className="text-white" /></span>
                  </div>
                </div>
              </Link>
            })}
          </div>
        )}
        <div className="mt-6 text-center md:hidden"><Link href="/categories" className="btn-outline h-10 px-4 py-2 text-sm">View all categories <ArrowRight size={15} /></Link></div>
      </div>
    </section>
  )
}
