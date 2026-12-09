'use client'

/* eslint-disable @next/next/no-img-element */

import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { ImagePlus, Save, X } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import AdminToast from '@/components/admin/AdminToast'
import { useAdminToast } from '@/components/admin/useAdminToast'

const liveProductSchema = z.object({
  title: z.string().trim().min(2, 'Product name must be at least 2 characters.').max(140),
  price: z.number().positive('Enter a price greater than zero.'),
  compareAtPrice: z.number().min(0, 'Compare price cannot be negative.').nullable(),
  stock: z.number().int().min(0, 'Stock cannot be negative.'),
  warranty: z.string().max(300, 'Keep the warranty note under 300 characters.'),
  pssAvailable: z.boolean(),
  description: z.string().max(10000, 'Description is too long.'),
})
type LiveProductValues = z.infer<typeof liveProductSchema>
type ExistingProduct = { id: string; title: string; price: number; compare_at_price: number | null; stock_quantity: number; warranty_info: string | null; pss_available: boolean; description: string | null }
const fieldClass = 'mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-50'
const maxImageSize = 5 * 1024 * 1024
const allowedImageTypes = ['image/jpeg', 'image/png', 'image/webp']

export default function VendorLiveProductEditor({ product, imageCount, brandColor }: { product: ExistingProduct; imageCount: number; brandColor: string }) {
  const supabase = useMemo(() => createClient(), [])
  const router = useRouter()
  const [saving, setSaving] = useState(false)
  const [images, setImages] = useState<File[]>([])
  const [imageError, setImageError] = useState('')
  const { toast, showToast, dismissToast } = useAdminToast()
  const { register, handleSubmit, formState: { errors } } = useForm<LiveProductValues>({
    resolver: zodResolver(liveProductSchema),
    defaultValues: {
      title: product.title,
      price: product.price / 100,
      compareAtPrice: product.compare_at_price === null ? null : product.compare_at_price / 100,
      stock: product.stock_quantity,
      warranty: product.warranty_info || '',
      pssAvailable: product.pss_available,
      description: product.description || '',
    },
  })

  function addImages(fileList: FileList | null) {
    if (!fileList) return
    setImageError('')
    const accepted: File[] = []
    for (const file of Array.from(fileList)) {
      if (!allowedImageTypes.includes(file.type)) { setImageError(`${file.name}: use JPG, PNG, or WebP.`); continue }
      if (file.size > maxImageSize) { setImageError(`${file.name}: image must be 5 MB or smaller.`); continue }
      accepted.push(file)
    }
    setImages((current) => [...current, ...accepted])
  }

  const save = handleSubmit(async (values) => {
    setSaving(true)
    let productSaved = false
    const uploadedPaths: string[] = []
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Sign in again to update your product.')
      const { data: updated, error: updateError } = await supabase.from('products').update({
        title: values.title.trim(),
        price: Math.round(values.price * 100),
        compare_at_price: values.compareAtPrice === null ? null : Math.round(values.compareAtPrice * 100),
        stock_quantity: values.stock,
        warranty_info: values.warranty.trim() || null,
        pss_available: values.pssAvailable,
        description: values.description.trim(),
        updated_at: new Date().toISOString(),
      }).eq('id', product.id).eq('status', 'approved').select('id').maybeSingle()
      if (updateError) throw updateError
      if (!updated) throw new Error('This product is no longer live. Refresh the page and try again.')
      productSaved = true

      if (images.length) {
        const imageRows: Array<{ product_id: string; storage_path: string; url: string; display_order: number; is_primary: boolean }> = []
        for (let index = 0; index < images.length; index += 1) {
          const file = images[index]
          const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '-')
          const path = `${user.id}/products/${product.id}/${crypto.randomUUID()}-${safeName}`
          const { error: uploadError } = await supabase.storage.from('product-images').upload(path, file, { cacheControl: '3600', upsert: false })
          if (uploadError) throw uploadError
          uploadedPaths.push(path)
          const { data: { publicUrl } } = supabase.storage.from('product-images').getPublicUrl(path)
          imageRows.push({ product_id: product.id, storage_path: path, url: publicUrl, display_order: imageCount + index, is_primary: false })
        }
        const { error: imageErrorResult } = await supabase.from('product_images').insert(imageRows)
        if (imageErrorResult) throw imageErrorResult
      }

      setImages([])
      setImageError('')
      showToast('success', images.length ? 'Product and images updated.' : 'Product updated.')
      router.refresh()
    } catch (error) {
      if (uploadedPaths.length) await supabase.storage.from('product-images').remove(uploadedPaths)
      showToast('error', productSaved
        ? `Product details saved, but the new images could not be added: ${error instanceof Error ? error.message : 'Please try again.'}`
        : error instanceof Error ? error.message : 'Could not update this product.')
    } finally {
      setSaving(false)
    }
  }, () => showToast('error', 'Please correct the highlighted product details.'))

  return <>
    <form onSubmit={save} className="space-y-4 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm sm:p-5">
      <div><p className="text-[10px] font-bold uppercase tracking-[.15em] text-slate-400">Live listing</p><h3 className="mt-1 font-extrabold text-[#0b1b3f]">Update product details</h3><p className="mt-1 text-xs text-slate-500">Changes to a live listing appear in the marketplace after saving.</p></div>
      <label className="block text-xs font-semibold text-slate-700">Product name<input {...register('title')} maxLength={140} className={fieldClass}/>{errors.title && <span className="mt-1 block text-[11px] text-rose-600">{errors.title.message}</span>}</label>
      <div className="grid grid-cols-2 gap-3"><label className="text-xs font-semibold text-slate-700">Price (NGN)<input {...register('price', { valueAsNumber: true })} type="number" min="0.01" step="0.01" className={fieldClass}/>{errors.price && <span className="mt-1 block text-[11px] text-rose-600">{errors.price.message}</span>}</label><label className="text-xs font-semibold text-slate-700">Compare price<input {...register('compareAtPrice', { setValueAs: (value: string) => value === '' ? null : Number(value) })} type="number" min="0" step="0.01" className={fieldClass}/>{errors.compareAtPrice && <span className="mt-1 block text-[11px] text-rose-600">{errors.compareAtPrice.message}</span>}</label></div>
      <div className="grid grid-cols-2 gap-3"><label className="text-xs font-semibold text-slate-700">Available stock<input {...register('stock', { valueAsNumber: true })} type="number" min="0" step="1" className={fieldClass}/>{errors.stock && <span className="mt-1 block text-[11px] text-rose-600">{errors.stock.message}</span>}</label><label className="text-xs font-semibold text-slate-700">Warranty<input {...register('warranty')} maxLength={300} className={fieldClass}/>{errors.warranty && <span className="mt-1 block text-[11px] text-rose-600">{errors.warranty.message}</span>}</label></div>
      <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700"><input {...register('pssAvailable')} type="checkbox" className="mt-0.5 h-4 w-4" style={{ accentColor: brandColor }}/><span><span className="block font-bold">PSS (Pay Small Small) installments available</span><span className="mt-1 block leading-5 text-slate-500">One-time payment remains available.</span></span></label>
      <label className="block text-xs font-semibold text-slate-700">Description<textarea {...register('description')} rows={4} maxLength={10000} className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-50"/>{errors.description && <span className="mt-1 block text-[11px] text-rose-600">{errors.description.message}</span>}</label>
      <div><label htmlFor={`add-images-${product.id}`} className="mb-1.5 block text-xs font-semibold text-slate-700">Add product images</label><label htmlFor={`add-images-${product.id}`} className="flex min-h-20 cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3 text-center text-xs font-semibold text-slate-600 hover:bg-blue-50"><ImagePlus size={16} style={{ color: brandColor }}/>Choose JPG, PNG or WebP files (up to 5 MB each)</label><input id={`add-images-${product.id}`} type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={(event) => { addImages(event.target.files); event.currentTarget.value = '' }} className="sr-only"/>{imageError && <p role="alert" className="mt-1 text-[11px] text-rose-600">{imageError}</p>}{images.length > 0 && <div className="mt-2 space-y-1">{images.map((image, index) => <div key={`${image.name}-${image.lastModified}`} className="flex items-center gap-2 rounded-lg bg-blue-50 px-2.5 py-1.5 text-[11px] text-slate-700"><span className="min-w-0 flex-1 truncate">{image.name}</span><button type="button" onClick={() => setImages((current) => current.filter((_, itemIndex) => itemIndex !== index))} aria-label={`Remove ${image.name}`}><X size={14}/></button></div>)}</div>}</div>
      <button type="submit" disabled={saving} className="inline-flex h-10 items-center gap-2 rounded-xl px-4 text-sm font-bold text-white disabled:opacity-50" style={{ backgroundColor: brandColor }}><Save size={15}/>{saving ? 'Saving…' : 'Save live product'}</button>
    </form>
    <AdminToast toast={toast} onDismiss={dismissToast}/>
  </>
}
