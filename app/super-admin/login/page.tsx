'use client'

import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ShieldCheck, Eye, EyeOff, Loader2, LockKeyhole, Home } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import TechwareLoader from '@/components/admin/TechwareLoader'
import AdminToast from '@/components/admin/AdminToast'
import { useAdminToast } from '@/components/admin/useAdminToast'

export default function SuperAdminLoginPage() {
  const router = useRouter()
  const { toast, showToast, dismissToast } = useAdminToast()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (window.sessionStorage.getItem('techware-admin-auth-toast') === 'signed_out') {
      window.sessionStorage.removeItem('techware-admin-auth-toast')
      showToast('success', 'You have successfully signed out')
    }
  }, [showToast])

  async function finishAdminSignIn(userId: string) {
    const supabase = createClient()
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('role, is_active')
      .eq('id', userId)
      .single()

    if (profileError || profile?.role !== 'super_admin' || !profile.is_active) {
      await supabase.auth.signOut()
      showToast('error', 'This account does not have active super admin access.')
      setBusy(false)
      return
    }

    void fetch('/api/logs/auth', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      keepalive: true,
      body: JSON.stringify({ event: 'sign_in', method: 'password' }),
    }).catch(() => undefined)

    window.sessionStorage.setItem('techware-admin-auth-toast', 'signed_in')
    router.replace('/super-admin')
    router.refresh()
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    const supabase = createClient()

    const { data, error: signInError } = await supabase.auth.signInWithPassword({ email, password })
    if (signInError || !data.user) {
      showToast('error', signInError?.message || 'Unable to sign in with these credentials.')
      setBusy(false)
      return
    }

    await finishAdminSignIn(data.user.id)
  }

  return (
    <div className="relative min-h-screen bg-[#f3f6fb] grid lg:grid-cols-[1fr_0.9fr]">
      <Link href="/" className="absolute right-4 top-4 z-20 inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/20 bg-white/95 px-3 text-xs font-bold text-[#0b1b3f] shadow-sm transition hover:bg-white sm:right-6 sm:top-6 sm:h-10 sm:text-sm">
        <Home size={15} /> Home
      </Link>
      {busy && <TechwareLoader title="Authenticating your account" message="Checking your password and super admin permissions…" />}
      <section className="hidden lg:flex flex-col justify-between bg-[#0b1b3f] p-12 xl:p-16 text-white relative overflow-hidden">
        <div className="absolute -right-32 -bottom-32 w-[520px] h-[520px] rounded-full border border-white/10" />
        <div className="absolute -right-12 -bottom-12 w-[360px] h-[360px] rounded-full border border-white/10" />
        <div className="relative">
          <div className="flex items-center gap-3 font-black text-2xl"><span className="grid place-items-center w-11 h-11 rounded-xl bg-[#1d4ed8]"><ShieldCheck /></span> TECHWARE</div>
          <p className="mt-20 inline-flex items-center gap-2 rounded-full border border-blue-300/20 bg-blue-300/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-blue-100"><span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> Restricted admin access</p>
          <p className="mt-8 text-xs uppercase tracking-[0.24em] text-blue-200 font-bold">Central operations & 3D asset management</p>
          <h1 className="mt-4 max-w-xl text-5xl xl:text-6xl leading-[1.08] font-black">Run Techware from one secure workspace.</h1>
          <p className="mt-6 max-w-lg text-blue-100/70 leading-7">Review vendor applications, manage product approvals and orders, and oversee the marketplace 3D model pipeline.</p>
          <div className="mt-10 grid max-w-lg grid-cols-3 gap-3">{[
            { value: '3D', label: 'Model pipeline' },
            { value: 'RLS', label: 'Database access' },
            { value: '2', label: 'Access checks' },
          ].map((item) => <div key={item.value} className="rounded-xl border border-white/10 bg-white/[.06] p-3"><p className="text-base font-black text-emerald-300">{item.value}</p><p className="mt-1 text-[9px] text-blue-100/55">{item.label}</p></div>)}</div>
        </div>
        <div className="relative flex flex-wrap gap-2 text-[9px] font-semibold text-blue-100/70">{['Admin approval', 'Vendor privacy', 'WhatsApp checkout', 'Product quality'].map((item) => <span key={item} className="rounded-lg border border-white/10 bg-white/[.04] px-2.5 py-2">{item}</span>)}</div>
      </section>

      <section className="flex items-center justify-center p-5 sm:p-10">
        <div className="w-full max-w-md">
          <div className="lg:hidden mb-10 flex items-center gap-3 font-black text-xl text-[#0b1b3f]"><span className="grid place-items-center w-10 h-10 rounded-xl bg-[#1d4ed8] text-white"><ShieldCheck size={21} /></span> TECHWARE</div>
          <div className="rounded-[28px] bg-white p-7 sm:p-10 shadow-[0_24px_80px_rgba(15,35,75,.10)] border border-slate-100">
            <div className="w-12 h-12 grid place-items-center rounded-2xl bg-blue-50 text-[#1d4ed8]"><LockKeyhole size={23} /></div>
            <p className="mt-7 text-xs font-bold uppercase tracking-[0.18em] text-[#1d4ed8]">Secure sign in</p>
            <h2 className="mt-2 text-3xl font-black tracking-tight text-[#0b1b3f]">Super admin</h2>
            <p className="mt-2 text-sm leading-6 text-slate-500">Sign in with your Techware super admin account.</p>

            <form onSubmit={handleSubmit} className="mt-8 space-y-5">
              <label className="block text-sm font-semibold text-slate-700">
                Corporate email
                <input required type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3.5 outline-none transition focus:border-[#1d4ed8] focus:ring-4 focus:ring-blue-50" placeholder="admin@techware.ng" />
              </label>
              <label className="block text-sm font-semibold text-slate-700">
                Password
                <span className="mt-2 flex rounded-xl border border-slate-200 focus-within:border-[#1d4ed8] focus-within:ring-4 focus-within:ring-blue-50">
                  <input required type={showPassword ? 'text' : 'password'} autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} className="min-w-0 flex-1 rounded-xl bg-transparent px-4 py-3.5 outline-none" placeholder="Enter your password" />
                  <button type="button" onClick={() => setShowPassword((show) => !show)} aria-label={showPassword ? 'Hide password' : 'Show password'} className="px-4 text-slate-400 hover:text-slate-700">{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button>
                </span>
              </label>
              <button disabled={busy} className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#1d4ed8] px-4 font-bold text-white shadow-lg shadow-blue-900/15 transition hover:bg-blue-800 disabled:opacity-60">
                {busy ? <><Loader2 className="animate-spin" size={18} /> Verifying access…</> : 'Sign in'}
              </button>
            </form>
          </div>
          <p className="mt-6 text-center text-xs text-slate-400">Access is restricted to active super admin accounts.</p>
        </div>
      </section>
      <AdminToast toast={toast} onDismiss={dismissToast} />
    </div>
  )
}
