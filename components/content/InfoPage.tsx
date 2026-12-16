'use client'

import Link from 'next/link'
import { ArrowLeft, ArrowRight, Mail, MessageCircle } from 'lucide-react'
import { useSiteSettings } from '@/components/layout/SiteSettingsContext'
import { whatsappDigits } from '@/lib/site-settings'

export type InfoSection = { heading: string; paragraphs?: string[]; bullets?: string[] }

export default function InfoPage({ title, subtitle, sections, updatedAt }: { title: string; subtitle: string; sections: InfoSection[]; updatedAt?: string }) {
  const { support_email: supportEmail, support_whatsapp: supportWhatsApp } = useSiteSettings()
  return <main className="min-h-screen bg-[#f4f7fb]">
    <header className="bg-gradient-to-br from-[#081735] via-[#102c5a] to-[#1d4ed8] px-4 py-12 text-white sm:py-16">
      <div className="mx-auto max-w-4xl"><Link href="/" className="inline-flex items-center gap-2 text-xs font-semibold text-white/70 hover:text-white"><ArrowLeft size={15}/>Home</Link><p className="mt-7 text-[10px] font-bold uppercase tracking-[.2em] text-cyan-200">Techware · Nigeria</p><h1 className="mt-2 text-3xl font-black sm:text-4xl">{title}</h1><p className="mt-3 max-w-2xl text-sm leading-6 text-white/75 sm:text-base">{subtitle}</p>{updatedAt&&<p className="mt-3 text-[10px] text-white/50">Last updated {updatedAt}</p>}</div>
    </header>
    <div className="mx-auto grid max-w-6xl gap-5 px-4 py-8 sm:px-6 lg:grid-cols-[minmax(0,1fr)_260px] lg:py-12">
      <article className="space-y-4 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm sm:p-8">
        {sections.map((section,index)=><section key={section.heading} className={index?'border-t border-slate-100 pt-5':''}><h2 className="text-lg font-extrabold text-[#0b1b3f]">{section.heading}</h2>{section.paragraphs?.map((paragraph,i)=><p key={i} className="mt-2 text-sm leading-7 text-slate-600">{paragraph}</p>)}{section.bullets&&<ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-6 text-slate-600">{section.bullets.map((item)=><li key={item}>{item}</li>)}</ul>}</section>)}
      </article>
      <aside className="h-fit rounded-2xl border border-slate-100 bg-white p-5 shadow-sm"><h2 className="font-extrabold text-[#0b1b3f]">Need help?</h2><p className="mt-2 text-xs leading-5 text-slate-500">Contact the Techware team about your account, an order, or a marketplace listing.</p><a href={`mailto:${supportEmail}`} className="mt-4 flex items-center gap-2 text-xs font-semibold text-blue-700"><Mail size={15}/>{supportEmail}</a><a href={`https://wa.me/${whatsappDigits(supportWhatsApp)}`} target="_blank" rel="noreferrer" className="mt-3 flex items-center gap-2 text-xs font-semibold text-emerald-700"><MessageCircle size={15}/>{supportWhatsApp}</a><Link href="/contact" className="mt-5 inline-flex items-center gap-1 text-xs font-bold text-blue-700">Contact page <ArrowRight size={14}/></Link></aside>
    </div>
  </main>
}
