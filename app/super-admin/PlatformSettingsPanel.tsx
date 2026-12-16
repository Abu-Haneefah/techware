'use client'

import { useEffect, useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Mail, MessageCircle, Save, Store } from 'lucide-react'
import MiniSpinner from '@/components/admin/MiniSpinner'
import AdminToast from '@/components/admin/AdminToast'
import { useAdminToast } from '@/components/admin/useAdminToast'
import { createClient } from '@/lib/supabase/client'
import { DEFAULT_SITE_SETTINGS, type SiteSettings } from '@/lib/site-settings'
import { normalizeNigerianPhone } from '@/lib/phone'

const settingsSchema = z.object({
  support_email: z.string().trim().email('Enter a valid support email.').max(254),
  support_whatsapp: z.string().trim().min(7, 'Enter a valid WhatsApp number.').max(24),
  announcement_enabled: z.boolean(),
  announcement_text: z.string().trim().max(160, 'Announcement must be 160 characters or fewer.'),
  low_stock_threshold: z.number().int().min(1).max(100),
})
type SettingsValues = z.infer<typeof settingsSchema>

const inputClass = 'mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-50'

export default function PlatformSettingsPanel({ onSaved }: { onSaved: (settings: SiteSettings) => void }) {
  const supabase = useMemo(() => createClient(), [])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const { toast, showToast, dismissToast } = useAdminToast()
  const { register, handleSubmit, reset, watch, formState: { errors, isDirty } } = useForm<SettingsValues>({
    resolver: zodResolver(settingsSchema),
    defaultValues: DEFAULT_SITE_SETTINGS,
  })
  const announcementEnabled = watch('announcement_enabled')

  useEffect(() => {
    let active = true
    void supabase.from('site_settings').select('support_email, support_whatsapp, announcement_enabled, announcement_text, low_stock_threshold').eq('id', 1).maybeSingle().then(({ data, error }) => {
      if (!active) return
      if (error || !data) {
        showToast('error', error?.message || 'Could not load marketplace settings. Apply the site settings migration first.')
        setLoading(false)
        return
      }
      const values = { ...DEFAULT_SITE_SETTINGS, ...data } as SettingsValues
      reset(values)
      onSaved(values)
      setLoading(false)
    })
    return () => { active = false }
  }, [onSaved, reset, showToast, supabase])

  const save = handleSubmit(async (values) => {
    setSaving(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      setSaving(false)
      showToast('error', 'Sign in again to update marketplace settings.')
      return
    }
    const normalized: SiteSettings = {
      ...values,
      support_whatsapp: normalizeNigerianPhone(values.support_whatsapp),
    }
    const { error } = await supabase.from('site_settings').update({
      ...normalized,
      updated_at: new Date().toISOString(),
      updated_by: user.id,
    }).eq('id', 1).select('id').single()
    setSaving(false)
    if (error) {
      showToast('error', error.message || 'Could not save marketplace settings.')
      return
    }
    reset(normalized)
    onSaved(normalized)
    window.dispatchEvent(new CustomEvent('techware:site-settings-updated', { detail: normalized }))
    showToast('success', 'Settings saved successfully.')
  }, () => showToast('error', 'Check the highlighted settings and try again.'))

  if (loading) return <div className="rounded-2xl border border-slate-100 bg-white p-6 text-sm text-slate-400">Loading marketplace settings…</div>

  return <>
    <form onSubmit={save} className="space-y-5">
      <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-[0_4px_20px_rgba(15,35,75,.035)] sm:p-6">
        <div className="flex items-start gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-blue-50 text-blue-700"><Store size={19}/></span><div><h3 className="font-extrabold text-[#0b1b3f]">Marketplace announcement</h3><p className="mt-1 text-xs text-slate-500">Control the message shown in the marketplace top bar.</p></div></div>
        <label className="mt-5 flex cursor-pointer items-center gap-3 text-sm font-semibold text-slate-700"><input {...register('announcement_enabled')} type="checkbox" className="h-4 w-4 accent-blue-700"/>Show announcement bar</label>
        <label htmlFor="announcement-text" className="mt-4 block text-xs font-bold text-slate-600">Announcement text<input id="announcement-text" {...register('announcement_text')} maxLength={160} disabled={!announcementEnabled} className={`${inputClass} disabled:bg-slate-50 disabled:text-slate-400`}/>{errors.announcement_text && <span className="mt-1 block text-[11px] text-rose-600">{errors.announcement_text.message}</span>}<span className="mt-1 block text-[10px] text-slate-400">Up to 160 characters.</span></label>
      </section>

      <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-[0_4px_20px_rgba(15,35,75,.035)] sm:p-6">
        <div className="flex items-start gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-50 text-emerald-700"><MessageCircle size={19}/></span><div><h3 className="font-extrabold text-[#0b1b3f]">Customer support contacts</h3><p className="mt-1 text-xs text-slate-500">Used in the marketplace header and footer. WhatsApp is stored in Nigerian +234 format.</p></div></div>
        <div className="mt-5 grid gap-4 sm:grid-cols-2"><label htmlFor="support-email" className="text-xs font-bold text-slate-600"><Mail size={14} className="mr-1 inline"/>Support email<input id="support-email" {...register('support_email')} type="email" autoComplete="email" className={inputClass}/>{errors.support_email && <span className="mt-1 block text-[11px] text-rose-600">{errors.support_email.message}</span>}</label><label htmlFor="support-whatsapp" className="text-xs font-bold text-slate-600">WhatsApp number<input id="support-whatsapp" {...register('support_whatsapp')} type="tel" placeholder="09069115484" className={inputClass}/>{errors.support_whatsapp && <span className="mt-1 block text-[11px] text-rose-600">{errors.support_whatsapp.message}</span>}</label></div>
      </section>

      <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-[0_4px_20px_rgba(15,35,75,.035)] sm:p-6">
        <h3 className="font-extrabold text-[#0b1b3f]">Inventory alerts</h3><p className="mt-1 text-xs text-slate-500">Show products in the super admin Overview when stock falls to this level.</p>
        <label htmlFor="low-stock-threshold" className="mt-4 block max-w-xs text-xs font-bold text-slate-600">Low stock threshold<input id="low-stock-threshold" {...register('low_stock_threshold', { valueAsNumber: true })} type="number" min={1} max={100} className={inputClass}/>{errors.low_stock_threshold && <span className="mt-1 block text-[11px] text-rose-600">{errors.low_stock_threshold.message}</span>}</label>
      </section>

      <div className="flex justify-end"><button type="submit" disabled={saving || !isDirty} className="inline-flex h-10 items-center gap-2 rounded-xl bg-blue-700 px-4 text-sm font-bold text-white disabled:opacity-50">{saving ? <MiniSpinner size={15}/> : <Save size={15}/>}Save settings</button></div>
    </form>
    <AdminToast toast={toast} onDismiss={dismissToast}/>
  </>
}
