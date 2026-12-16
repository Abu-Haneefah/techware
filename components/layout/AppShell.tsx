'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import Navbar from '@/components/layout/Navbar'
import Footer from '@/components/layout/Footer'
import InstallAppPrompt from '@/components/layout/InstallAppPrompt'
import { createClient } from '@/lib/supabase/client'
import { DEFAULT_SITE_SETTINGS, type SiteSettings } from '@/lib/site-settings'
import { SiteSettingsProvider } from '@/components/layout/SiteSettingsContext'

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const [siteSettings, setSiteSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS)
  useEffect(() => {
    let active = true
    const supabase = createClient()
    const handleSettingsUpdate = (event: Event) => {
      const detail = (event as CustomEvent<SiteSettings>).detail
      if (detail) setSiteSettings(detail)
    }
    window.addEventListener('techware:site-settings-updated', handleSettingsUpdate)
    void supabase.from('site_settings').select('support_email, support_whatsapp, announcement_enabled, announcement_text, low_stock_threshold').eq('id', 1).maybeSingle().then(({ data }) => {
      if (active && data) setSiteSettings({ ...DEFAULT_SITE_SETTINGS, ...data })
    })
    return () => { active = false; window.removeEventListener('techware:site-settings-updated', handleSettingsUpdate) }
  }, [])
  const isAdmin = pathname.startsWith('/super-admin')
  const isVendorDashboard = pathname.startsWith('/vendor/dashboard')
  const isNotificationsPage = pathname === '/notifications'

  if (isVendorDashboard || isNotificationsPage) return children
  if (isAdmin) return <main>{children}</main>

  return <SiteSettingsProvider value={siteSettings}>
    <Navbar settings={siteSettings} />
    <main>{children}</main>
    <Footer settings={siteSettings} />
    <InstallAppPrompt />
  </SiteSettingsProvider>
}
