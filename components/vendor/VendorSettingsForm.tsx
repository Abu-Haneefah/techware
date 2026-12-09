'use client'

import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { Save } from 'lucide-react'
import MiniSpinner from '@/components/admin/MiniSpinner'
import { createClient } from '@/lib/supabase/client'
import { normalizeNigerianPhone } from '@/lib/phone'
import AdminToast from '@/components/admin/AdminToast'
import { useAdminToast } from '@/components/admin/useAdminToast'

const settingsSchema = z.object({
  store_name: z.string().trim().min(2, 'Store name is required.').max(100),
  tagline: z.string().trim(),
  whatsapp_phone: z.string().trim().min(7, 'Enter a valid business phone number.').max(24),
  logo_url: z.union([z.literal(''), z.string().url('Enter a valid image URL.')]),
  brand_color: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Choose a valid brand color.'),
})
type SettingsValues = z.infer<typeof settingsSchema>
const inputClass = 'mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-800 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100'

export default function VendorSettingsForm({ vendor }: { vendor: SettingsValues & { id: string; status: string } }) {
  const supabase = useMemo(() => createClient(), [])
  const [saving, setSaving] = useState(false)
  const { toast, showToast, dismissToast } = useAdminToast()
  const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm<SettingsValues>({ resolver: zodResolver(settingsSchema), defaultValues: vendor })
  const color = watch('brand_color')

  const save = handleSubmit(async (values) => {
    setSaving(true)
    const { error } = await supabase.from('vendors').update({
      store_name: values.store_name.trim(), tagline: values.tagline.trim() || null,
      whatsapp_phone: normalizeNigerianPhone(values.whatsapp_phone), logo_url: values.logo_url.trim() || null,
      brand_color: values.brand_color,
    }).eq('id', vendor.id)
    setSaving(false)
    if (error) { showToast('error', error.message || 'Could not update store settings.'); return }
    showToast('success', 'Store settings updated.')
    window.location.reload()
  }, () => showToast('error', 'Please correct the highlighted store details.'))

  return <>
    <div className="mb-6"><p className="text-sm text-slate-500">Update the identity customers see on your storefront.</p><h2 className="mt-1 text-2xl font-black text-[#0b1b3f]">Settings</h2></div>
    <form onSubmit={save} className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
      <section className="space-y-4 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm sm:p-6"><div><label htmlFor="store_name" className="text-xs font-bold text-slate-700">Store name</label><input id="store_name" {...register('store_name')} className={inputClass}/>{errors.store_name && <p className="mt-1 text-[11px] text-rose-600">{errors.store_name.message}</p>}</div><div><label htmlFor="tagline" className="text-xs font-bold text-slate-700">Store tagline</label><input id="tagline" {...register('tagline')} className={inputClass}/>{errors.tagline && <p className="mt-1 text-[11px] text-rose-600">{errors.tagline.message}</p>}</div><div><label htmlFor="whatsapp_phone" className="text-xs font-bold text-slate-700">Business phone / WhatsApp</label><input id="whatsapp_phone" {...register('whatsapp_phone')} type="tel" className={inputClass}/>{errors.whatsapp_phone && <p className="mt-1 text-[11px] text-rose-600">{errors.whatsapp_phone.message}</p>}</div><div><label htmlFor="logo_url" className="text-xs font-bold text-slate-700">Store logo URL</label><input id="logo_url" {...register('logo_url')} type="url" placeholder="https://res.cloudinary.com/…" className={inputClass}/>{errors.logo_url && <p className="mt-1 text-[11px] text-rose-600">{errors.logo_url.message}</p>}<p className="mt-1 text-[10px] text-slate-400">Paste the secure URL from your Cloudinary image upload.</p></div><div><label htmlFor="brand_color" className="text-xs font-bold text-slate-700">Brand color</label><div className="mt-1.5 flex items-center gap-3"><input id="brand_color" {...register('brand_color')} className={`${inputClass} mt-0`}/><input aria-label="Choose brand color" type="color" value={color} onChange={(event) => setValue('brand_color', event.target.value, { shouldDirty: true, shouldValidate: true })} className="h-11 w-14 shrink-0 cursor-pointer rounded-lg border border-slate-200 bg-white p-1"/></div>{errors.brand_color && <p className="mt-1 text-[11px] text-rose-600">{errors.brand_color.message}</p>}</div><button type="submit" disabled={saving} className="inline-flex h-10 items-center gap-2 rounded-xl px-4 text-sm font-bold text-white disabled:opacity-50" style={{ backgroundColor: color }}>{saving ? <MiniSpinner size={16}/> : <Save size={16}/>}Save settings</button></section>
      <aside className="h-fit rounded-2xl border border-slate-100 bg-white p-5 shadow-sm"><p className="text-[10px] font-bold uppercase tracking-[.15em] text-slate-400">Store preview</p><div className="mt-4 rounded-2xl p-4 text-white" style={{ backgroundColor: color }}><p className="text-xs font-semibold opacity-70">TECHWARE STOREFRONT</p><h3 className="mt-2 text-lg font-black">{watch('store_name') || vendor.store_name}</h3><p className="mt-1 text-xs opacity-80">{watch('tagline') || 'Your store tagline'}</p></div><p className="mt-3 text-xs leading-5 text-slate-400">Your logo and brand color carry through to the vendor dashboard and storefront.</p></aside>
    </form><AdminToast toast={toast} onDismiss={dismissToast}/>
  </>
}
