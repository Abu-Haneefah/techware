'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowLeft, GripVertical, ImagePlus, Plus, Save, Star, Trash2, UploadCloud, Video } from 'lucide-react'
import CustomSelect, { type CustomSelectOption } from '@/components/ui/CustomSelect'
import AdminToast from '@/components/admin/AdminToast'
import { useAdminToast } from '@/components/admin/useAdminToast'
import { createClient } from '@/lib/supabase/client'
import ConfirmDialog from '@/components/admin/ConfirmDialog'
import MiniSpinner from '@/components/admin/MiniSpinner'
import MiniLoadingOverlay from '@/components/admin/MiniLoadingOverlay'

const productSchema = z.object({
  title: z.string().trim().min(2, 'Product name must be at least 2 characters').max(140, 'Product name must be 140 characters or less'),
  slug: z.string().trim().min(2, 'Add a product URL slug').max(160).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase letters, numbers, and hyphens only'),
  brand_id: z.string(),
  category_id: z.string().min(1, 'Choose a category'),
  price: z.string().refine((value) => /^\d+(\.\d{1,2})?$/.test(value) && Number(value) > 0, 'Enter a valid price in naira'),
  compare_at_price: z.string().refine((value) => value === '' || (/^\d+(\.\d{1,2})?$/.test(value) && Number(value) >= 0), 'Enter a valid compare-at price'),
  stock_quantity: z.string().refine((value) => /^\d+$/.test(value), 'Stock must be a whole number'),
  condition: z.enum(['new', 'open_box', 'refurbished', 'custom']),
  custom_condition: z.string().max(80, 'Condition must be 80 characters or less'),
  warranty_info: z.string().max(300, 'Warranty note must be 300 characters or less'),
  pss_available: z.boolean(),
  description: z.string().max(10000, 'Description is too long'),
}).superRefine((values, context) => {
  if (values.condition === 'custom' && values.custom_condition.trim().length < 2) {
    context.addIssue({ code: 'custom', path: ['custom_condition'], message: 'Enter a custom condition of at least 2 characters' })
  }
})

type ProductValues = z.infer<typeof productSchema>
type ProductOption = { id: string; name: string }
type DraftImage = { id: string; file: File; preview: string }
type UploadedMedia = { bucket: 'product-images' | 'product-videos'; path: string }

const fieldClass = 'mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-100'
const textAreaClass = 'mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-100'
const imageTypes = ['image/jpeg', 'image/png', 'image/webp']
const imageLimit = 5 * 1024 * 1024
const videoLimit = 50 * 1024 * 1024

function toSlug(value: string) {
  return value.toLowerCase().trim().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

function getSpecSuggestions(categoryName: string) {
  const category = categoryName.toLowerCase()
  if (category.includes('laptop')) return ['Processor', 'RAM', 'Storage', 'Screen size', 'Operating system', 'Battery']
  if (category.includes('keyboard')) return ['Layout', 'Connection type', 'Switch type', 'Backlight']
  if (category.includes('mouse')) return ['Connection type', 'DPI', 'Buttons', 'Battery life']
  if (category.includes('charger')) return ['Power output', 'Port type', 'Cable length', 'Compatibility']
  if (category.includes('earbud') || category.includes('audio')) return ['Battery life', 'Connection type', 'Noise cancellation', 'Water resistance']
  if (category.includes('phone')) return ['Compatibility', 'Material', 'Color', 'Protection']
  return ['Color', 'Compatibility', 'Dimensions', 'Weight']
}

export default function ProductCreateForm({ categories, brands, mode = 'admin', vendorId, vendorColor }: { categories: ProductOption[]; brands: ProductOption[]; mode?: 'admin' | 'vendor'; vendorId?: string; vendorColor?: string }) {
  const router = useRouter()
  const supabase = useMemo(() => createClient(), [])
  const { toast, showToast, dismissToast } = useAdminToast()
  const previewUrls = useRef<string[]>([])
  const draggedIndex = useRef<number | null>(null)
  const slugTouched = useRef(false)
  const [images, setImages] = useState<DraftImage[]>([])
  const [video, setVideo] = useState<File | null>(null)
  const [videoPreview, setVideoPreview] = useState<string | null>(null)
  const [mediaError, setMediaError] = useState('')
  const [specs, setSpecs] = useState<Array<{ key: string; value: string }>>([])
  const [publishing, setPublishing] = useState(false)
  const [confirmPublish, setConfirmPublish] = useState(false)
  const [pendingPublishValues, setPendingPublishValues] = useState<ProductValues | null>(null)
  const [uploadProgress, setUploadProgress] = useState(0)
  const { register, control, setValue, handleSubmit, formState: { errors, isSubmitting } } = useForm<ProductValues>({
    resolver: zodResolver(productSchema),
    defaultValues: { title: '', slug: '', brand_id: '', category_id: '', price: '', compare_at_price: '', stock_quantity: '0', condition: 'new', custom_condition: '', warranty_info: '', pss_available: false, description: '' },
  })
  const categoryId = useWatch({ control, name: 'category_id' })
  const condition = useWatch({ control, name: 'condition' })
  const selectedCategory = categories.find((category) => category.id === categoryId)?.name || ''
  const specSuggestions = getSpecSuggestions(selectedCategory)
  const actionColor = mode === 'vendor' && vendorColor && /^#[\da-f]{6}$/i.test(vendorColor) ? vendorColor : '#1d4ed8'

  useEffect(() => () => previewUrls.current.forEach((url) => URL.revokeObjectURL(url)), [])
  useEffect(() => {
    const objectUrl = video ? URL.createObjectURL(video) : null
    setVideoPreview(objectUrl)
    return () => { if (objectUrl) URL.revokeObjectURL(objectUrl) }
  }, [video])

  function addImages(files: FileList | null) {
    setMediaError('')
    if (!files) return
    const accepted: DraftImage[] = []
    const problems: string[] = []
    for (const file of Array.from(files)) {
      if (!imageTypes.includes(file.type)) { problems.push(`${file.name}: use JPG, PNG, or WebP.`); continue }
      if (file.size > imageLimit) { problems.push(`${file.name}: image exceeds 5 MB.`); continue }
      const preview = URL.createObjectURL(file)
      previewUrls.current.push(preview)
      accepted.push({ id: `${file.name}-${file.lastModified}-${Math.random()}`, file, preview })
    }
    setImages((current) => [...current, ...accepted])
    if (problems.length) setMediaError(problems.join(' '))
  }

  function chooseVideo(file?: File) {
    setMediaError('')
    if (!file) return
    if (!['video/mp4', 'video/webm'].includes(file.type)) {
      setVideo(null)
      setMediaError('Choose an MP4 or WebM video.')
      return
    }
    if (file.size > videoLimit) {
      setVideo(null)
      setMediaError('The video must be 50 MB or smaller.')
      return
    }
    setVideo(file)
  }

  function removeImage(index: number) {
    setImages((current) => current.filter((_, currentIndex) => currentIndex !== index))
  }

  function moveImage(source: number, target: number) {
    if (source === target || target < 0 || target >= images.length) return
    setImages((current) => {
      const next = [...current]
      const [moving] = next.splice(source, 1)
      next.splice(target, 0, moving)
      return next
    })
  }

  async function uploadFile(bucket: UploadedMedia['bucket'], file: File, userId: string): Promise<{ path: string; url: string }> {
    const safeName = file.name.normalize('NFKD').replace(/[^a-zA-Z0-9._-]/g, '-').slice(-100) || 'upload'
    const path = `${userId}/${crypto.randomUUID()}-${safeName}`
    const { error } = await supabase.storage.from(bucket).upload(path, file, { contentType: file.type, cacheControl: '3600', upsert: false })
    if (error) throw new Error(error.message)
    const { data } = supabase.storage.from(bucket).getPublicUrl(path)
    return { path, url: data.publicUrl }
  }

  async function createProduct(values: ProductValues, publish: boolean) {
    if (mediaError) return
    if (publish && images.length === 0) {
      setMediaError('Add at least one product image before publishing.')
      return
    }
    setMediaError('')
    setPublishing(publish)
    setUploadProgress(0)
    const uploaded: UploadedMedia[] = []
    let createdProductId: string | null = null
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Your admin session expired. Sign in again to add a product.')

      const specEntries = specs.map(({ key, value }) => ({ key: key.trim(), value: value.trim() })).filter((spec) => spec.key || spec.value)
      const specKeys = specEntries.map((spec) => spec.key.toLowerCase())
      if (specEntries.some((spec) => !spec.key || !spec.value)) throw new Error('Complete or remove each specification row before saving.')
      if (new Set(specKeys).size !== specKeys.length) throw new Error('Specification names must be unique.')

      const uploadedImages: Array<{ path: string; url: string }> = []
      const mediaTotal = images.length + (video ? 1 : 0)
      let mediaDone = 0
      for (const image of images) {
        const result = await uploadFile('product-images', image.file, user.id)
        uploaded.push({ bucket: 'product-images', path: result.path })
        uploadedImages.push(result)
        mediaDone += 1
        setUploadProgress(Math.round((mediaDone / mediaTotal) * 90))
      }
      let uploadedVideo: { path: string; url: string } | null = null
      if (video) {
        uploadedVideo = await uploadFile('product-videos', video, user.id)
        uploaded.push({ bucket: 'product-videos', path: uploadedVideo.path })
        mediaDone += 1
        setUploadProgress(Math.round((mediaDone / mediaTotal) * 90))
      }
      setUploadProgress(94)

      const { data: product, error: productError } = await supabase.from('products').insert({
        vendor_id: mode === 'vendor' ? vendorId : null,
        title: values.title.trim(),
        slug: values.slug.trim(),
        brand_id: values.brand_id || null,
        category_id: values.category_id,
        price: Math.round(Number(values.price) * 100),
        compare_at_price: values.compare_at_price === '' ? null : Math.round(Number(values.compare_at_price) * 100),
        stock_quantity: Number(values.stock_quantity),
        condition: values.condition,
        custom_condition: values.condition === 'custom' ? values.custom_condition.trim() : null,
        warranty_info: values.warranty_info.trim() || null,
        pss_available: values.pss_available,
        description: values.description.trim(),
        specifications: Object.fromEntries(specEntries.map(({ key, value }) => [key, value])),
        status: mode === 'vendor' && publish ? 'pending' : 'draft',
        video_url: uploadedVideo?.url || null,
        video_storage_path: uploadedVideo?.path || null,
      }).select('id').single()
      if (productError || !product) throw new Error(productError?.message || 'Could not create the product record.')
      createdProductId = product.id

      if (uploadedImages.length) {
        const { error: imagesError } = await supabase.from('product_images').insert(uploadedImages.map((image, index) => ({
          product_id: product.id,
          storage_path: image.path,
          url: image.url,
          display_order: index,
          is_primary: index === 0,
        })))
        if (imagesError) throw new Error(imagesError.message)
      }

      let reviewEmailWarning = ''
      if (publish && mode === 'vendor') {
        try {
          const response = await fetch('/api/vendor/products/review-email', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ productId: product.id }),
          })
          if (!response.ok) {
            const payload = await response.json().catch(() => null) as { error?: string } | null
            reviewEmailWarning = payload?.error || 'The super admin email notification could not be sent.'
          }
        } catch {
          reviewEmailWarning = 'The super admin email notification could not be sent.'
        }
      }

      if (publish && mode === 'admin') {
        const { error: publishError } = await supabase.from('products').update({
          status: 'approved',
          approved_by: user.id,
          approved_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        }).eq('id', product.id)
        if (publishError) throw new Error(publishError.message)
      }
      setUploadProgress(100)

      const successMessage = mode === 'vendor'
        ? publish ? 'Product submitted for super admin review.' : 'Product saved as a draft.'
        : publish ? 'Product published to the marketplace.' : 'Product saved as a draft.'
      window.dispatchEvent(new CustomEvent('techware:admin-toast', { detail: reviewEmailWarning
        ? { type: 'error', message: `Product submitted, but the admin email failed: ${reviewEmailWarning}` }
        : { type: 'success', message: successMessage } }))
      router.push(mode === 'vendor' ? `/vendor/dashboard/products/${product.id}` : `/super-admin/products/${product.id}`)
      router.refresh()
    } catch (error) {
      if (createdProductId) await supabase.from('products').delete().eq('id', createdProductId)
      for (const bucket of ['product-images', 'product-videos'] as const) {
        const paths = uploaded.filter((item) => item.bucket === bucket).map((item) => item.path)
        if (paths.length) await supabase.storage.from(bucket).remove(paths)
      }
      showToast('error', error instanceof Error ? error.message : 'Could not save this product.')
    } finally {
      setPublishing(false)
    }
  }

  function submitWithStatus(publish: boolean) {
    void handleSubmit((values) => {
      if (publish && mode === 'admin') {
        setPendingPublishValues(values)
        setConfirmPublish(true)
        return
      }
      return createProduct(values, publish)
    })()
  }

  async function confirmAndPublish() {
    if (!pendingPublishValues) return
    await createProduct(pendingPublishValues, true)
    setConfirmPublish(false)
    setPendingPublishValues(null)
  }

  const categoryOptions: CustomSelectOption[] = categories.map((item) => ({ value: item.id, label: item.name }))
  const brandOptions: CustomSelectOption[] = [{ value: '', label: 'No brand' }, ...brands.map((item) => ({ value: item.id, label: item.name }))]

  return <>
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div><Link href={mode === 'vendor' ? '/vendor/dashboard/products' : '/super-admin/products'} className="inline-flex items-center gap-2 text-sm font-semibold" style={{ color: actionColor }}><ArrowLeft size={16} />Products</Link><p className="mt-3 text-xs font-semibold uppercase tracking-wider" style={{ color: actionColor }}>{mode === 'vendor' ? 'Vendor catalog' : 'Catalog management'}</p><h2 className="mt-1 text-2xl font-black text-[#0b1b3f]">Add product</h2><p className="mt-2 text-sm text-slate-500">{mode === 'vendor' ? 'Submit your listing to Techware for review before it appears in the marketplace.' : 'Create a Techware marketplace listing with product details and media.'}</p></div>
      <div className="flex gap-2"><button type="button" disabled={isSubmitting || publishing} onClick={() => submitWithStatus(false)} className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-50">{isSubmitting && !publishing ? <MiniSpinner size={15}/> : <Save size={15} />}Save draft</button><button type="button" disabled={isSubmitting || publishing} onClick={() => submitWithStatus(true)} style={{ backgroundColor: actionColor }} className="inline-flex h-10 items-center gap-2 rounded-xl px-4 text-sm font-bold text-white shadow-sm disabled:opacity-50">{publishing ? <MiniSpinner size={15}/> : <UploadCloud size={15} />}{publishing ? (mode === 'vendor' ? 'Submitting…' : 'Publishing…') : (mode === 'vendor' ? 'Submit for review' : 'Publish product')}</button></div>
    </div>
    <form onSubmit={handleSubmit((values) => createProduct(values, false))} className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
      <section className="space-y-5">
        <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-5"><h3 className="font-extrabold text-[#0b1b3f]">Product details</h3><p className="mt-1 text-xs text-slate-400">Asterisk marks required details.</p></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-xs font-bold text-slate-600 sm:col-span-2">Product name *<input {...register('title', { onChange: (event) => { if (!slugTouched.current) setValue('slug', toSlug(event.target.value), { shouldDirty: true }) } })} maxLength={140} placeholder="e.g. 15-inch laptop" className={fieldClass} />{errors.title && <span role="alert" className="mt-1 block text-xs font-medium text-rose-600">{errors.title.message}</span>}</label>
            <label className="text-xs font-bold text-slate-600 sm:col-span-2">Product URL slug *<input {...register('slug')} onFocus={() => { slugTouched.current = true }} placeholder="product-name" className={fieldClass} />{errors.slug && <span role="alert" className="mt-1 block text-xs font-medium text-rose-600">{errors.slug.message}</span>}</label>
            <label className="text-xs font-bold text-slate-600">Category *<div className="mt-1.5"><Controller control={control} name="category_id" render={({ field }) => <CustomSelect ariaLabel="Product category" required value={field.value} onValueChange={field.onChange} placeholder="Choose a category" triggerClassName="h-11" options={categoryOptions} />}/></div>{errors.category_id && <span role="alert" className="mt-1 block text-xs font-medium text-rose-600">{errors.category_id.message}</span>}</label>
            <label className="text-xs font-bold text-slate-600">Brand<div className="mt-1.5"><Controller control={control} name="brand_id" render={({ field }) => <CustomSelect ariaLabel="Product brand" value={field.value} onValueChange={field.onChange} placeholder="No brand" triggerClassName="h-11" options={brandOptions} />}/></div></label>
            <label className="text-xs font-bold text-slate-600">Price (NGN) *<input {...register('price')} type="number" min="0.01" step="0.01" placeholder="0.00" className={fieldClass} />{errors.price && <span role="alert" className="mt-1 block text-xs font-medium text-rose-600">{errors.price.message}</span>}</label>
            <label className="text-xs font-bold text-slate-600">Compare-at price (NGN)<input {...register('compare_at_price')} type="number" min="0" step="0.01" placeholder="Optional" className={fieldClass} />{errors.compare_at_price && <span role="alert" className="mt-1 block text-xs font-medium text-rose-600">{errors.compare_at_price.message}</span>}</label>
            <label className="text-xs font-bold text-slate-600">Stock quantity *<input {...register('stock_quantity')} type="number" min="0" step="1" className={fieldClass} />{errors.stock_quantity && <span role="alert" className="mt-1 block text-xs font-medium text-rose-600">{errors.stock_quantity.message}</span>}</label>
            <label className="text-xs font-bold text-slate-600">Condition *<div className="mt-1.5"><Controller control={control} name="condition" render={({ field }) => <CustomSelect ariaLabel="Product condition" value={field.value} onValueChange={(value) => { field.onChange(value); if (value !== 'custom') setValue('custom_condition', '') }} triggerClassName="h-11" options={[{ value: 'new', label: 'New' }, { value: 'open_box', label: 'Open box' }, { value: 'refurbished', label: 'Refurbished' }, { value: 'custom', label: 'Custom condition…' }]} />}/></div>{condition === 'custom' && <><input {...register('custom_condition')} maxLength={80} placeholder="Describe this condition, e.g. Like new" className={fieldClass}/>{errors.custom_condition && <span role="alert" className="mt-1 block text-xs font-medium text-rose-600">{errors.custom_condition.message}</span>}</>}</label>
            <label className="text-xs font-bold text-slate-600 sm:col-span-2">Warranty note<input {...register('warranty_info')} maxLength={300} placeholder="e.g. 12-month vendor warranty" className={fieldClass} />{errors.warranty_info && <span role="alert" className="mt-1 block text-xs font-medium text-rose-600">{errors.warranty_info.message}</span>}</label>
            <label className="sm:col-span-2 flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-700"><input {...register('pss_available')} type="checkbox" className="mt-0.5 h-4 w-4 accent-blue-700"/><span><span className="block font-bold text-slate-800">PSS (Pay Small Small) installments available</span><span className="mt-1 block leading-5 text-slate-500">Customers can pay in installments for this product. One-time payment remains available.</span></span></label>
            <label className="text-xs font-bold text-slate-600 sm:col-span-2">Description<textarea {...register('description')} rows={6} maxLength={10000} placeholder="Describe the product, its condition, and what is included." className={textAreaClass} />{errors.description && <span role="alert" className="mt-1 block text-xs font-medium text-rose-600">{errors.description.message}</span>}</label>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-3"><div><h3 className="font-extrabold text-[#0b1b3f]">Specifications</h3><p className="mt-1 text-xs text-slate-400">Add product details as reusable key and value pairs.</p></div><button type="button" onClick={() => setSpecs((current) => [...current, { key: '', value: '' }])} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-bold text-slate-600 hover:bg-slate-50"><Plus size={14} />Add row</button></div>
          {specSuggestions.length > 0 && <div className="mb-4 flex flex-wrap gap-2"><span className="self-center text-[10px] font-semibold uppercase tracking-wider text-slate-400">Suggestions</span>{specSuggestions.map((suggestion) => <button key={suggestion} type="button" onClick={() => setSpecs((current) => current.some((spec) => spec.key.toLowerCase() === suggestion.toLowerCase()) ? current : [...current, { key: suggestion, value: '' }])} className="rounded-full bg-blue-50 px-2.5 py-1 text-[10px] font-semibold text-blue-700 hover:bg-blue-100">+ {suggestion}</button>)}</div>}
          <div className="space-y-2">{specs.map((spec, index) => <div key={index} className="grid grid-cols-[1fr_1fr_36px] gap-2"><input aria-label="Specification name" value={spec.key} onChange={(event) => setSpecs((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, key: event.target.value } : item))} placeholder="Name" className="h-10 min-w-0 rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-blue-500"/><input aria-label="Specification value" value={spec.value} onChange={(event) => setSpecs((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, value: event.target.value } : item))} placeholder="Value" className="h-10 min-w-0 rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-blue-500"/><button type="button" aria-label="Remove specification" onClick={() => setSpecs((current) => current.filter((_, itemIndex) => itemIndex !== index))} className="grid h-10 w-9 place-items-center rounded-lg text-rose-500 hover:bg-rose-50"><Trash2 size={15}/></button></div>)}</div>
          {specs.length === 0 && <p className="rounded-lg bg-slate-50 p-4 text-xs text-slate-400">No specifications added yet.</p>}
        </div>
      </section>

      <aside className="space-y-5">
        <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
          <div className="mb-4"><h3 className="font-extrabold text-[#0b1b3f]">Product images</h3><p className="mt-1 text-xs leading-5 text-slate-400">Add JPG, PNG, or WebP files up to 5 MB each. Drag to reorder; the first image is the main image.</p></div>
          <label onDragOver={(event) => { event.preventDefault(); event.currentTarget.classList.add('border-blue-500', 'bg-blue-100') }} onDragLeave={(event) => event.currentTarget.classList.remove('border-blue-500', 'bg-blue-100')} onDrop={(event) => { event.preventDefault(); event.currentTarget.classList.remove('border-blue-500', 'bg-blue-100'); addImages(event.dataTransfer.files) }} className="flex min-h-28 cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-blue-200 bg-blue-50/50 px-4 py-5 text-center transition hover:border-blue-400 hover:bg-blue-50"><ImagePlus size={22} className="text-blue-600"/><span className="mt-2 text-xs font-bold text-blue-800">Drop product images here or browse</span><span className="mt-1 text-[10px] text-slate-400">JPG, PNG, or WebP · multiple files</span><input type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={(event) => { addImages(event.target.files); event.currentTarget.value = '' }} className="sr-only" /></label>
          {images.length > 0 && <div className="mt-3 space-y-2">{images.map((image, index) => <div key={image.id} draggable onDragStart={() => { draggedIndex.current = index }} onDragOver={(event) => event.preventDefault()} onDrop={() => { if (draggedIndex.current !== null) moveImage(draggedIndex.current, index); draggedIndex.current = null }} className="flex items-center gap-2 rounded-xl border border-slate-100 bg-white p-2 shadow-sm"><span className="cursor-grab text-slate-300"><GripVertical size={16}/></span><img src={image.preview} alt={`Preview ${index + 1}`} className="h-14 w-14 rounded-lg object-cover"/><span className="min-w-0 flex-1"><span className="block truncate text-[11px] font-semibold text-slate-700">{image.file.name}</span>{index === 0 && <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[9px] font-bold text-amber-700"><Star size={10} fill="currentColor"/> Main image</span>}</span>{index > 0 && <button type="button" title="Set as main image" onClick={() => moveImage(index, 0)} className="rounded-lg p-2 text-slate-400 hover:bg-amber-50 hover:text-amber-600"><Star size={14}/></button>}<button type="button" aria-label={`Remove ${image.file.name}`} onClick={() => removeImage(index)} className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"><Trash2 size={14}/></button></div>)}</div>}
          {images.length === 0 && <p className="mt-3 rounded-lg bg-slate-50 p-3 text-center text-[11px] text-slate-400">No images selected. Publishing requires at least one image.</p>}
        </section>

        <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
          <div className="mb-4"><h3 className="font-extrabold text-[#0b1b3f]">Product video <span className="font-normal text-slate-400">(optional)</span></h3><p className="mt-1 text-xs leading-5 text-slate-400">MP4 or WebM, up to 50 MB.</p></div>
          {videoPreview ? <div onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); chooseVideo(event.dataTransfer.files?.[0]) }} className="space-y-2 rounded-xl border border-dashed border-transparent p-1 transition hover:border-blue-300"><video src={videoPreview} controls className="w-full rounded-xl bg-slate-950"/><div className="flex items-center justify-between text-xs"><span className="max-w-[220px] truncate font-medium text-slate-600">{video?.name} · drop a replacement video here</span><button type="button" onClick={() => setVideo(null)} className="font-semibold text-rose-600 hover:underline">Remove</button></div></div> : <label onDragOver={(event) => { event.preventDefault(); event.currentTarget.classList.add('border-blue-500', 'bg-blue-50') }} onDragLeave={(event) => event.currentTarget.classList.remove('border-blue-500', 'bg-blue-50')} onDrop={(event) => { event.preventDefault(); event.currentTarget.classList.remove('border-blue-500', 'bg-blue-50'); chooseVideo(event.dataTransfer.files?.[0]) }} className="flex h-24 cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50 text-center transition hover:border-blue-300 hover:bg-blue-50"><Video size={20} className="text-slate-400"/><span className="mt-2 text-xs font-semibold text-slate-600">Drop a video here or browse</span><input type="file" accept="video/mp4,video/webm" className="sr-only" onChange={(event) => { chooseVideo(event.target.files?.[0]); event.currentTarget.value = '' }} /></label>}
        </section>
        {mediaError && <p role="alert" className="rounded-xl border border-rose-100 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">{mediaError}</p>}
        <div className="rounded-2xl border border-blue-100 bg-blue-50/70 p-4 text-xs leading-5 text-blue-900"><p className="font-bold">Publishing</p><p className="mt-1 text-blue-800/75">Published products appear in the marketplace immediately. Save as a draft to finish later.</p></div>
        {isSubmitting && <div role="status" className="rounded-xl border border-blue-100 bg-white p-3"><div className="flex items-center justify-between text-[11px] font-semibold text-slate-600"><span>{publishing ? 'Publishing product' : 'Saving draft'}</span><span>{uploadProgress}%</span></div><div className="mt-2 h-1.5 overflow-hidden rounded-full bg-blue-50"><div className="h-full rounded-full bg-blue-600 transition-all duration-300" style={{ width: `${uploadProgress}%` }} /></div></div>}
        <div className="grid grid-cols-2 gap-2"><button type="button" disabled={isSubmitting || publishing} onClick={() => submitWithStatus(false)} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-50">{isSubmitting && !publishing ? <MiniSpinner size={14}/> : <Save size={14}/>}Save draft</button><button type="button" disabled={isSubmitting || publishing} onClick={() => submitWithStatus(true)} style={{ backgroundColor: actionColor }} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl px-3 text-xs font-bold text-white disabled:opacity-50">{publishing ? <MiniSpinner size={14}/> : <UploadCloud size={14}/>} {publishing ? (mode === 'vendor' ? 'Submitting…' : 'Publishing…') : (mode === 'vendor' ? 'Submit for review' : 'Publish')}</button></div>
      </aside>
    </form>
    <AdminToast toast={toast} onDismiss={dismissToast}/>
    <ConfirmDialog open={confirmPublish} title={`Publish ${pendingPublishValues?.title || 'this product'}?`} message="This product will be published to the marketplace and visible to customers as soon as it is saved." confirmLabel="Publish product" loadingLabel="Publishing…" confirmClassName="bg-blue-700 hover:bg-blue-800" loading={publishing} onCancel={() => { if (!publishing) { setConfirmPublish(false); setPendingPublishValues(null) } }} onConfirm={() => void confirmAndPublish()} />
    {(isSubmitting || publishing) && <MiniLoadingOverlay message={publishing ? 'Publishing product…' : 'Saving product…'} progress={uploadProgress}/ >}
  </>
}
