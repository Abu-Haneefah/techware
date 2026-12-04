import type { Metadata } from 'next'
import Link from 'next/link'
export const metadata: Metadata = { title: 'Sitemap | Techware', description: 'Browse the main pages on Techware.' }
const links = [
  ['Home','/'],['Products','/products'],['Categories','/categories'],['Deals','/deals'],['Vendors','/vendors'],['Wishlist','/wishlist'],['Cart','/cart'],['Account','/account'],['Become a Vendor','/vendor/register'],['About Techware','/about'],['Contact','/contact'],['Help Center','/help'],['Track an Order','/track-order'],['Returns and Refunds','/returns'],['Warranty Support','/warranty'],['Privacy Policy','/privacy'],['Terms of Service','/terms'],
]
export default function SitemapPage() { return <main className="min-h-screen bg-[#f4f7fb] px-4 py-12"><div className="mx-auto max-w-4xl rounded-2xl border border-slate-100 bg-white p-6 shadow-sm sm:p-9"><p className="text-[10px] font-bold uppercase tracking-[.18em] text-blue-700">Techware</p><h1 className="mt-2 text-3xl font-black text-[#0b1b3f]">Sitemap</h1><p className="mt-2 text-sm text-slate-500">Main marketplace, support, company, and policy pages.</p><ul className="mt-7 grid gap-2 sm:grid-cols-2">{links.map(([name,href])=><li key={href}><Link href={href} className="block rounded-xl bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-blue-50 hover:text-blue-700">{name}</Link></li>)}</ul></div></main> }
