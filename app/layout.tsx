import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import AppShell from '@/components/layout/AppShell'
import { ShopProvider } from '@/context/ShopContext'

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
})

export const metadata: Metadata = {
  title: {
    default: 'Techware',
    template: '%s | Techware',
  },
  description:
    'Buy genuine Dell, HP, Lenovo and Acer laptops in Nigeria with warranty, fast delivery and clear naira prices. Shop keyboards, mice, chargers, earbuds and phone accessories.',
  keywords: ['laptops Nigeria', 'buy laptop Nigeria', 'Dell laptop', 'HP laptop', 'Lenovo laptop', 'tech accessories Nigeria', 'techware'],
  metadataBase: new URL('https://techware.ng'),
  openGraph: {
    type: 'website',
    locale: 'en_NG',
    url: 'https://techware.ng',
    siteName: 'Techware',
    title: 'Techware — Nigeria\'s Trusted Laptop & Tech Marketplace',
    description: 'Buy genuine Dell, HP, Lenovo and Acer laptops in Nigeria with warranty and fast delivery.',
    images: [{ url: '/banner.png', width: 1200, height: 630 }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Techware — Nigeria\'s Trusted Laptop & Tech Marketplace',
    description: 'Genuine laptops, warranty included, fast delivery across Nigeria.',
  },
  icons: {
    icon: '/favicon.ico',
    apple: '/icons/techware-apple.png',
  },
  manifest: '/manifest.webmanifest',
  appleWebApp: { capable: true, title: 'Techware', statusBarStyle: 'default' },
  applicationName: 'Techware',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="font-sans antialiased bg-white text-tw-text">
        <ShopProvider>
          <AppShell>{children}</AppShell>
        </ShopProvider>
      </body>
    </html>
  )
}
