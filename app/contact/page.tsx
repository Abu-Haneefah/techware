import type { Metadata } from 'next'
import Link from 'next/link'
import { Mail, MapPin, MessageCircle, Phone } from 'lucide-react'
import ContactForm from '@/components/about/ContactForm'

export const metadata: Metadata = { title: 'Contact Techware', description: 'Contact Techware about your account, an order, a product, or a vendor application.' }

export default function ContactPage() {
  return <main className="min-h-screen bg-[#f4f7fb]">
    <header className="bg-gradient-to-br from-[#081735] via-[#102c5a] to-[#1d4ed8] px-4 py-14 text-white sm:py-20"><div className="mx-auto max-w-5xl"><Link href="/" className="text-xs font-semibold text-white/65 hover:text-white">Home</Link><h1 className="mt-6 text-4xl font-black">Contact Techware</h1><p className="mt-3 max-w-xl text-sm leading-6 text-white/70">Tell us what you need help with. For an order, include the order reference and vendor name where possible.</p></div></header>
    <div className="mx-auto grid max-w-5xl gap-5 px-4 py-8 sm:px-6 md:grid-cols-2 md:py-12"><section className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm"><h2 className="text-lg font-extrabold text-[#0b1b3f]">Get in touch</h2><p className="mt-2 text-sm leading-6 text-slate-500">Reach the Techware team using the contact details below.</p><div className="mt-6 space-y-4"><a href="mailto:techware9ja@gmail.com" className="flex items-center gap-3 text-sm font-semibold text-blue-700"><Mail size={18}/>techware9ja@gmail.com</a><a href="tel:+2349069115484" className="flex items-center gap-3 text-sm font-semibold text-slate-700"><Phone size={18}/>+234 906 911 5484</a><a href="https://wa.me/2349069115484" target="_blank" rel="noreferrer" className="flex items-center gap-3 text-sm font-semibold text-emerald-700"><MessageCircle size={18}/>WhatsApp Techware</a><p className="flex items-start gap-3 text-sm text-slate-600"><MapPin size={18} className="shrink-0"/>Nigeria</p></div></section><ContactForm/></div>
  </main>
}
