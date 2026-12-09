'use client'

import { Suspense, useEffect, useMemo, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Store } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import AdminToast from '@/components/admin/AdminToast'
import { useAdminToast } from '@/components/admin/useAdminToast'
import TechwareLoader from '@/components/admin/TechwareLoader'
import MiniSpinner from '@/components/admin/MiniSpinner'
import Link from 'next/link'

function GoogleIcon() {
  return <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4 rounded-full bg-white p-0.5"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18A11.93 11.93 0 0 0 1 12c0 1.78.43 3.45 1.18 4.93z"/><path fill="#EA4335" d="M5.84 7.07 2.18 4.23C.99 6.57 0 9.16 0 12s.99 5.43 2.18 7.77l3.66-2.84a6.99 6.99 0 0 1 0-9.86z"/></svg>
}

export default function VendorLoginPage() {
  return <Suspense fallback={<main className="grid min-h-[80vh] place-items-center bg-[#f4f7fb]"><MiniSpinner size={22} className="text-blue-700"/></main>}><VendorLoginContent/></Suspense>
}

function VendorLoginContent() {
  const router = useRouter()
  const search = useSearchParams()
  const supabase = useMemo(() => createClient(), [])
  const [busy, setBusy] = useState(false)
  const { toast, showToast, dismissToast } = useAdminToast()

  useEffect(() => {
    if (search.get('signed_out') === '1') showToast('success', 'You have successfully signed out')
    if (search.get('error') === 'suspended') showToast('error', 'This vendor account is suspended. Contact Techware for help.')
  }, [search, showToast])

  async function signIn() {
    setBusy(true)
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent('/vendor/dashboard')}` },
    })
    if (error) { showToast('error', error.message || 'Could not start Google sign-in.'); setBusy(false) }
  }

  return <main className="grid min-h-[80vh] place-items-center bg-[#f4f7fb] px-4 py-10"><section className="w-full max-w-md rounded-3xl border border-slate-100 bg-white p-6 text-center shadow-xl sm:p-9"><span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-blue-50 text-blue-700"><Store size={25}/></span><p className="mt-5 text-[10px] font-bold uppercase tracking-[.18em] text-blue-600">Vendor workspace</p><h1 className="mt-2 text-2xl font-black text-[#0b1b3f]">Sign in to your store</h1><p className="mt-2 text-sm leading-6 text-slate-500">Use the Google account connected to your approved Techware vendor application.</p><button type="button" onClick={() => void signIn()} disabled={busy} className="mt-6 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 text-sm font-bold text-white disabled:opacity-60">{busy ? <><MiniSpinner size={16}/>Connecting…</> : <><GoogleIcon/>Continue with Google</>}</button><p className="mt-3 text-[10px] leading-5 text-slate-400">By signing in, you confirm you have read our <Link href="/terms" className="font-semibold text-blue-700 hover:underline">Terms of Service</Link> and <Link href="/privacy" className="font-semibold text-blue-700 hover:underline">Privacy Policy</Link>.</p><button type="button" onClick={() => router.push('/')} className="mt-2 text-xs font-semibold text-slate-500 hover:text-blue-700">Return to marketplace</button></section><AdminToast toast={toast} onDismiss={dismissToast}/>{busy && <TechwareLoader title="Connecting vendor account" message="Securely signing in to your Techware workspace…"/>}</main>
}
