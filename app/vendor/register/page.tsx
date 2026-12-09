import Link from 'next/link'
import { ArrowRight, ChevronRight, Shield, Store, TrendingUp, Users } from 'lucide-react'

const steps = [
  { title: 'Your profile', text: 'Sign in with Google and confirm your contact details.' },
  { title: 'Business details', text: 'Add your business address, contact details, CAC number, and product categories.' },
  { title: 'Store branding', text: 'Choose a logo and brand color. You can add your CAC certificate later.' },
  { title: 'Application review', text: 'Techware reviews your application before you can list products.' },
]
const benefits = [
  { icon: Users, title: 'Marketplace presence', text: 'Present your store and products to customers browsing Techware.' },
  { icon: TrendingUp, title: 'Product management', text: 'Manage listings, inventory, and product review feedback in your dashboard.' },
  { icon: Shield, title: 'Reviewed listings', text: 'Product submissions are reviewed by Techware before they appear in the marketplace.' },
  { icon: Store, title: 'Branded storefront', text: 'Use your store name, logo, and brand color in your vendor workspace.' },
]

export default function VendorRegisterPage() {
  return <main className="min-h-screen bg-white">
    <div className="border-b border-gray-100 bg-tw-grey"><div className="container-max py-3"><nav className="flex items-center gap-2 text-sm text-gray-500"><Link href="/" className="hover:text-tw-blue">Home</Link><ChevronRight size={14}/><span className="font-medium text-tw-navy">Become a Vendor</span></nav></div></div>
    <section className="bg-hero-gradient px-4 py-16 text-center text-white sm:py-20"><p className="inline-flex items-center gap-2 rounded-full border border-emerald-300/30 bg-emerald-300/10 px-3 py-1.5 text-xs font-bold text-emerald-200"><Store size={14}/> Vendor programme</p><h1 className="mt-5 text-4xl font-black sm:text-5xl">Sell on Techware.</h1><p className="mx-auto mt-4 max-w-xl text-sm leading-6 text-white/75 sm:text-base">Apply to open a branded store for laptops and technology accessories. Approved vendors can submit products for review.</p><Link href="/vendor/register/apply" className="mt-7 inline-flex h-11 items-center gap-2 rounded-xl bg-emerald-400 px-5 text-sm font-bold text-[#081735]">Apply now <ArrowRight size={16}/></Link><p className="mt-4 text-xs text-white/55">Applications are reviewed by Techware before selling access is enabled.</p></section>
    <section className="section-padding bg-tw-grey"><div className="container-max"><div className="mb-10 text-center"><h2 className="section-title">Vendor tools</h2><p className="section-subtitle">A workspace for your storefront, products, and inventory.</p></div><div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{benefits.map(({icon:Icon,title,text})=><article key={title} className="rounded-2xl bg-white p-5 shadow-card"><span className="grid h-11 w-11 place-items-center rounded-xl bg-blue-50 text-blue-700"><Icon size={21}/></span><h3 className="mt-4 text-sm font-extrabold text-tw-navy">{title}</h3><p className="mt-2 text-xs leading-5 text-gray-500">{text}</p></article>)}</div></div></section>
    <section id="how-it-works" className="section-padding"><div className="container-max"><div className="mb-10 text-center"><h2 className="section-title">How to apply</h2><p className="section-subtitle">Complete the application steps, then wait for review.</p></div><div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{steps.map((item,index)=><article key={item.title} className="rounded-2xl border border-slate-100 p-5"><span className="grid h-9 w-9 place-items-center rounded-full bg-blue-700 text-sm font-black text-white">{index+1}</span><h3 className="mt-4 font-bold text-tw-navy">{item.title}</h3><p className="mt-2 text-xs leading-5 text-gray-500">{item.text}</p></article>)}</div></div></section>
    <section className="bg-tw-navy px-4 py-12 text-center text-white"><h2 className="text-2xl font-black">Ready to apply?</h2><p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-white/65">Have your profile, business details, and store branding ready. You can provide a CAC certificate later.</p><Link href="/vendor/register/apply" className="mt-5 inline-flex h-10 items-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-bold">Start application <ArrowRight size={15}/></Link><p className="mt-4 text-xs text-white/45">By signing up, you agree to our <Link className="underline hover:text-white" href="/terms">Terms of Service</Link> and acknowledge our <Link className="underline hover:text-white" href="/privacy">Privacy Policy</Link>.</p></section>
  </main>
}
