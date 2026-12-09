'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { Controller, useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { Star } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import AdminToast from '@/components/admin/AdminToast'
import { useAdminToast } from '@/components/admin/useAdminToast'

const reviewSchema = z.object({
  rating: z.number().int().min(1, 'Choose a rating from 1 to 5 stars.').max(5),
  comment: z.string().trim().max(1500, 'Keep your review under 1,500 characters.'),
})
type ReviewValues = z.infer<typeof reviewSchema>
export type SavedProductReview = { id: string; product_id: string; user_id: string; rating: number; comment: string | null; created_at: string; order_item_id: string | null }

export default function ProductReviewForm({ productId, returnTo, onSaved }: { productId: string; returnTo: string; onSaved: () => void }) {
  const supabase = useMemo(() => createClient(), [])
  const [userId, setUserId] = useState<string | null>(null)
  const [existingReview, setExistingReview] = useState<SavedProductReview | null>(null)
  const [saving, setSaving] = useState(false)
  const { toast, showToast, dismissToast } = useAdminToast()
  const { control, register, handleSubmit, formState: { errors }, reset } = useForm<ReviewValues>({
    resolver: zodResolver(reviewSchema),
    defaultValues: { rating: 0, comment: '' },
  })

  useEffect(() => {
    let active = true
    void supabase.auth.getUser().then(async ({ data }) => {
      if (!active) return
      const id = data.user?.id || null
      setUserId(id)
      if (!id) return
      const { data: review } = await supabase.from('reviews').select('id, product_id, user_id, rating, comment, created_at, order_item_id').eq('product_id', productId).eq('user_id', id).maybeSingle()
      if (!active || !review) return
      const saved = review as SavedProductReview
      setExistingReview(saved)
      reset({ rating: saved.rating, comment: saved.comment || '' })
    })
    return () => { active = false }
  }, [productId, reset, supabase])

  const submit = handleSubmit(async (values) => {
    if (!userId) { showToast('error', 'Sign in to leave a product review.'); return }
    setSaving(true)
    const reviewValues = { rating: values.rating, comment: values.comment.trim() || null }
    const result = existingReview
      ? await supabase.from('reviews').update(reviewValues).eq('id', existingReview.id).eq('user_id', userId).select('id, product_id, user_id, rating, comment, created_at, order_item_id').single()
      : await supabase.from('reviews').insert({ ...reviewValues, product_id: productId, user_id: userId }).select('id, product_id, user_id, rating, comment, created_at, order_item_id').single()
    setSaving(false)
    if (result.error || !result.data) { showToast('error', result.error?.message || 'Could not save your review. Please try again.'); return }
    setExistingReview(result.data as SavedProductReview)
    showToast('success', existingReview ? 'Your review was updated.' : 'Thanks for reviewing this product.')
    onSaved()
  }, () => showToast('error', 'Choose a star rating before submitting.'))

  return <>
    <section className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm sm:p-5">
      <div><h3 className="font-extrabold text-tw-navy">{existingReview ? 'Update your review' : 'Rate this product'}</h3><p className="mt-1 text-xs text-gray-500">Your feedback helps other customers choose.</p></div>
      {userId ? <form onSubmit={submit} className="mt-4 space-y-3">
        <Controller control={control} name="rating" render={({ field }) => <div><div role="group" aria-label="Product rating" className="flex items-center gap-1">{[1, 2, 3, 4, 5].map((rating) => <button key={rating} type="button" aria-label={`${rating} star${rating === 1 ? '' : 's'}`} aria-pressed={field.value === rating} onClick={() => field.onChange(rating)} className="rounded p-1"><Star size={24} className={rating <= field.value ? 'fill-amber-400 text-amber-400' : 'fill-gray-100 text-gray-300'}/></button>)}<span className="ml-2 text-xs font-semibold text-slate-500">{field.value ? `${field.value}/5` : 'Choose stars'}</span></div>{errors.rating && <p className="mt-1 text-[11px] text-rose-600">{errors.rating.message}</p>}</div>}/>
        <label className="block text-xs font-semibold text-slate-700">Your review <span className="font-normal text-slate-400">(optional)</span><textarea {...register('comment')} rows={3} maxLength={1500} placeholder="Share your experience with this product…" className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-50"/>{errors.comment && <span className="mt-1 block text-[11px] text-rose-600">{errors.comment.message}</span>}</label>
        <button type="submit" disabled={saving} className="inline-flex h-10 items-center justify-center rounded-xl bg-tw-blue px-4 text-sm font-bold text-white disabled:opacity-50">{saving ? 'Saving…' : existingReview ? 'Update review' : 'Submit review'}</button>
      </form> : <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-600">Sign in to rate and review this product.</p><Link href={`/account?next=${encodeURIComponent(returnTo)}`} className="inline-flex h-9 items-center rounded-lg bg-tw-blue px-3 text-xs font-bold text-white">Sign in</Link></div>}
    </section>
    <AdminToast toast={toast} onDismiss={dismissToast}/>
  </>
}
