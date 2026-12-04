'use client'

import { useState } from 'react'
import { X } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import MiniSpinner from '@/components/admin/MiniSpinner'

function GoogleMark() {
  return <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18A11.93 11.93 0 0 0 1 12c0 1.78.43 3.45 1.18 4.93z"/><path fill="#EA4335" d="M5.84 7.07 2.18 4.23C.99 6.57 0 9.16 0 12s.99 5.43 2.18 7.77l3.66-2.84a6.99 6.99 0 0 1 0-9.86z"/></svg>
}

export default function SignInPromptModal({ open, returnTo, onClose }: { open: boolean; returnTo: string; onClose: () => void }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  if (!open) return null

  async function signIn() {
    setBusy(true)
    setError('')
    const supabase = createClient()
    const { error: authError } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(returnTo)}` },
    })
    if (authError) { setError(authError.message || 'Could not start sign-in. Please try again.'); setBusy(false) }
  }

  return <div className="fixed inset-0 z-[150] grid place-items-center bg-[#06132b]/60 p-4 backdrop-blur-sm" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) onClose() }}>
    <section role="dialog" aria-modal="true" aria-labelledby="signin-prompt-title" className="relative w-full max-w-sm rounded-3xl bg-white p-6 text-center shadow-2xl sm:p-8">
      <button type="button" onClick={onClose} disabled={busy} aria-label="Close sign-in dialog" className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-xl text-slate-400 hover:bg-slate-50 disabled:opacity-50"><X size={18}/></button>
      <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-blue-50 text-tw-blue"><GoogleMark/></div>
      <h2 id="signin-prompt-title" className="mt-4 text-xl font-black text-tw-navy">Sign in to continue</h2>
      <p className="mt-2 text-sm leading-6 text-slate-500">Sign in with your Techware Google account to place an order and contact the vendor.</p>
      {error && <p role="alert" className="mt-4 rounded-xl bg-rose-50 p-3 text-left text-xs text-rose-700">{error}</p>}
      <button type="button" onClick={() => void signIn()} disabled={busy} className="mt-5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-tw-blue px-4 text-sm font-bold text-white disabled:opacity-60">{busy ? <><MiniSpinner size={16}/>Connecting…</> : <><GoogleMark/>Continue with Google</>}</button>
      <button type="button" onClick={onClose} disabled={busy} className="mt-3 h-9 px-4 text-xs font-semibold text-slate-500 hover:text-tw-navy disabled:opacity-50">Maybe later</button>
    </section>
  </div>
}
