'use client'

import { usePathname } from 'next/navigation'
import Navbar from '@/components/layout/Navbar'
import Footer from '@/components/layout/Footer'
import InstallAppPrompt from '@/components/layout/InstallAppPrompt'

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const isAdmin = pathname.startsWith('/super-admin')
  const isVendorDashboard = pathname.startsWith('/vendor/dashboard')
  const isNotificationsPage = pathname === '/notifications'

  if (isVendorDashboard || isNotificationsPage) return children
  if (isAdmin) return <main>{children}</main>

  return <>
    <Navbar />
    <main>{children}</main>
    <Footer />
    <InstallAppPrompt />
  </>
}
