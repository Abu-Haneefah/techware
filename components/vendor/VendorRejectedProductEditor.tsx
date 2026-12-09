'use client'

import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { Save } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import AdminToast from '@/components/admin/AdminToast'
import { useAdminToast } from '@/components/admin/useAdminToast'

const editSchema = z.object({
  title: z.string().trim().min(2, 'Product name must be at least 2 characters.').max(140),
  price: z.number().positive('Enter a price greater than zero.'),
  stock: z.number().int().min(0, 'Stock cannot be negative.'),
  pssAvailable: z.boolean(),
  description: z.string().max(10000, 'Description is too long.'),
})
type EditValues = z.infer<typeof editSchema>
const inputClass = 'mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-50'

export default function VendorRejectedProductEditor({ product }: { product: { id: string; title: string; price: number; stock_quantity: number; pss_available: boolean; description: string | null } }) {
  const supabase = useMemo(() => createClient(), [])
  const router = useRouter()
  const [saving, setSaving] = useState(false)
  const { toast, showToast, dismissToast } = useAdminToast()
  const { register, handleSubmit, formState: { errors } } = useForm<EditValues>({
    resolver: zodResolver(editSchema),
    defaultValues: { title: product.title, price: product.price / 100, stock: product.stock_quantity, pssAvailable: product.pss_available, description: product.description || '' },
  })

  const save = handleSubmit(async (values) => {
    setSaving(true)
    const { data, error } = await supabase.from('products').update({
      title: values.title.trim(),
      price: Math.round(values.price * 100),
      stock_quantity: values.stock,
      pss_available: values.pssAvailable,
      description: values.description.trim(),
      updated_at: new Date().toISOString(),
    }).eq('id', product.id).eq('status', 'rejected').select('id').maybeSingle()
    setSaving(false)
    if (error) { showToast('error', error.message || 'Could not save product changes.'); return }
    if (!data) { showToast('error', 'This product is no longer rejected. Refresh the page and try again.'); return }
    showToast('success', 'Product changes saved.')
    router.refresh()
  }, () => showToast('error', 'Please correct the product details.'))

  return <>
    <form onSubmit={save} className="space-y-3 rounded-xl border border-amber-100 bg-amber-50/50 p-4">
      <div><h3 className="text-sm font-extrabold text-[#0b1b3f]">Update before resubmitting</h3><p className="mt-1 text-xs leading-5 text-slate-500">Address the review note, save your changes, then resubmit the product.</p></div>
      <label className="block text-xs font-semibold text-slate-700">Product name<input {...register('title')} maxLength={140} className={inputClass}/>{errors.title && <span className="mt-1 block text-[11px] text-rose-600">{errors.title.message}</span>}</label>
      <div className="grid grid-cols-2 gap-3"><label className="text-xs font-semibold text-slate-700">Price (NGN)<input {...register('price', { valueAsNumber: true })} type="number" min="0.01" step="0.01" className={inputClass}/>{errors.price && <span className="mt-1 block text-[11px] text-rose-600">{errors.price.message}</span>}</label><label className="text-xs font-semibold text-slate-700">Stock<input {...register('stock', { valueAsNumber: true })} type="number" min="0" step="1" className={inputClass}/>{errors.stock && <span className="mt-1 block text-[11px] text-rose-600">{errors.stock.message}</span>}</label></div>
      <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-amber-100 bg-white p-3 text-xs text-slate-700"><input {...register('pssAvailable')} type="checkbox" className="mt-0.5 h-4 w-4 accent-blue-700"/><span><span className="block font-bold">PSS (Pay Small Small) installments available</span><span className="mt-1 block leading-5 text-slate-500">One-time payment remains available.</span></span></label>
      <label className="block text-xs font-semibold text-slate-700">Description<textarea {...register('description')} rows={4} maxLength={10000} className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-50"/>{errors.description && <span className="mt-1 block text-[11px] text-rose-600">{errors.description.message}</span>}</label>
      <button type="submit" disabled={saving} className="inline-flex h-9 items-center gap-2 rounded-lg px-3 text-xs font-bold text-white disabled:opacity-50" style={{ backgroundColor: 'var(--vendor-brand, #1d4ed8)' }}><Save size={14}/>{saving ? 'Saving…' : 'Save changes'}</button>
    </form>
    <AdminToast toast={toast} onDismiss={dismissToast}/>
  </>
}
