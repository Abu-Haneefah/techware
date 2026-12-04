import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight, Eye, Store, Users } from 'lucide-react'

export const metadata: Metadata = {
  title: 'About Techware',
  description: 'Learn about Techware and our approach to buying and selling technology in Nigeria.',
}

const values = [
  { icon: Eye, title: 'Clear product details', body: 'Product pages share the listing details, images, condition, and warranty information available for each item.' },
  { icon: Store, title: 'Reviewed vendor listings', body: 'Vendor applications and submitted product listings are reviewed before vendors can sell through the marketplace.' },
  { icon: Users, title: 'Direct vendor conversations', body: 'Customers confirm availability, delivery, and payment details with the vendor through WhatsApp.' },
]

export default function AboutPage() {
  return <main className="min-h-screen bg-[#f4f7fb]">
    <section className="bg-gradient-to-br from-[#081735] via-[#102c5a] to-[#1d4ed8] px-4 py-16 text-white sm:py-24"><div className="mx-auto max-w-4xl text-center"><span className="inline-flex items-center gap-2 rounded-full border border-emerald-300/30 bg-emerald-300/10 px-3 py-1.5 text-xs font-bold text-emerald-200"><Store size={14}/> About Techware</span><h1 className="mt-5 text-4xl font-black sm:text-5xl">Technology shopping, with the details in view.</h1><p className="mx-auto mt-5 max-w-2xl text-sm leading-7 text-white/75 sm:text-base">Techware is a Nigerian marketplace for laptops and technology accessories. We bring marketplace products and approved vendor stores together so customers can explore listings and speak with vendors directly.</p><Link href="/products" className="mt-7 inline-flex h-11 items-center gap-2 rounded-xl bg-white px-5 text-sm font-bold text-blue-800">Browse products <ArrowRight size={16}/></Link></div></section>
    <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16"><div className="grid gap-5 md:grid-cols-3">{values.map(({icon:Icon,title,body})=><article key={title} className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm"><span className="grid h-11 w-11 place-items-center rounded-xl bg-blue-50 text-blue-700"><Icon size={21}/></span><h2 className="mt-4 font-extrabold text-[#0b1b3f]">{title}</h2><p className="mt-2 text-sm leading-6 text-slate-500">{body}</p></article>)}</div><div className="mt-8 rounded-2xl bg-[#0b1b3f] p-6 text-white sm:flex sm:items-center sm:justify-between"><div><h2 className="text-xl font-black">Questions about Techware?</h2><p className="mt-2 text-sm text-white/65">Our contact details and message form are on the Contact Us page.</p></div><Link href="/contact" className="mt-4 inline-flex h-10 items-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-bold sm:mt-0">Contact us <ArrowRight size={15}/></Link></div></section>
  </main>
}
