'use client'

import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { ShieldCheck } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import AdminToast from '@/components/admin/AdminToast'
import ConfirmDialog from '@/components/admin/ConfirmDialog'
import { useAdminToast } from '@/components/admin/useAdminToast'
import VendorReviewConversation from '@/components/vendor/VendorReviewConversation'

const reviewSchema = z.object({ reason: z.string().trim().min(1, 'A review reason is required.').max(1000, 'Keep the review note under 1,000 characters.') })
type ReviewValues = z.infer<typeof reviewSchema>
type ProductReviewStatus = 'approved' | 'rejected' | 'suspended'

export default function VendorProductReview({ vendorId, productId, productName, status, rejectionReason, vendorStatus }: { vendorId: string; productId: string; productName: string; status: string; rejectionReason: string | null; vendorStatus: string }) {
  const router = useRouter()
  const supabase = useMemo(() => createClient(), [])
  const [confirmStatus, setConfirmStatus] = useState<ProductReviewStatus | null>(null)
  const [saving, setSaving] = useState(false)
  const { toast, showToast, dismissToast } = useAdminToast()
  const { register, handleSubmit, watch, formState: { errors } } = useForm<ReviewValues>({ resolver: zodResolver(reviewSchema), defaultValues: { reason: rejectionReason || '' } })
  const reason = watch('reason')

  function requestReview(nextStatus: ProductReviewStatus) {
    if (nextStatus === 'approved') { setConfirmStatus(nextStatus); return }
    void handleSubmit(() => setConfirmStatus(nextStatus), () => showToast('error', 'Please correct the review note.'))()
  }

  async function confirmReview() {
    if (!confirmStatus) return
    if (confirmStatus !== 'approved' && !reason.trim()) { showToast('error', 'A reason is required.'); setConfirmStatus(null); return }
    setSaving(true)
    const { error } = await supabase.rpc('review_vendor_product', {
      p_product_id: productId,
      p_status: confirmStatus,
      p_review_reason: confirmStatus === 'approved' ? null : reason.trim(),
    })
    setSaving(false)
    if (error) { showToast('error', error.message || 'Could not update product review status.'); setConfirmStatus(null); return }
    let emailProblem = ''
    try {
      const emailResponse = await fetch(`/api/super-admin/products/${productId}/status-email`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ status: confirmStatus, reason: confirmStatus === 'approved' ? '' : reason.trim() }),
      })
      if (!emailResponse.ok) {
        const payload = await emailResponse.json().catch(() => null) as { error?: string } | null
        emailProblem = payload?.error || 'Vendor email could not be sent.'
      }
    } catch {
      emailProblem = 'Vendor email could not be sent.'
    }
    showToast(emailProblem ? 'error' : 'success', emailProblem
      ? `Product ${confirmStatus}, but the email was not sent: ${emailProblem}`
      : confirmStatus === 'approved' ? 'Product approved.' : `Product ${confirmStatus}.`)
    setConfirmStatus(null)
    router.refresh()
  }

  return <>
    <section className="space-y-4 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex items-center gap-2"><ShieldCheck size={17} className="text-blue-600"/><div><p className="text-[10px] font-bold uppercase tracking-[.15em] text-slate-400">Vendor submission</p><h3 className="font-extrabold text-[#0b1b3f]">Review and response</h3></div></div>
      {vendorStatus === 'suspended' && <p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-800">This vendor is suspended. Products remain hidden until the vendor is reactivated.</p>}
      {(status === 'rejected' || status === 'suspended') && rejectionReason && <p className="rounded-lg bg-rose-50 p-3 text-xs leading-5 text-rose-800">Current review note: {rejectionReason}</p>}
      <div><label htmlFor="product-review-reason" className="text-xs font-bold text-slate-700">Review note <span className="font-normal text-slate-400">(required for reject or suspend)</span></label><textarea id="product-review-reason" rows={3} maxLength={1000} {...register('reason')} placeholder="Tell the vendor what needs attention." className="mt-1.5 w-full rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-50"/>{errors.reason && <p className="mt-1 text-[11px] text-rose-600">{errors.reason.message}</p>}</div>
      <div className="flex flex-wrap gap-2">{status !== 'approved' && <button type="button" disabled={vendorStatus === 'suspended' || status === 'rejected'} onClick={() => requestReview('approved')} className="h-9 rounded-lg bg-emerald-600 px-3 text-xs font-bold text-white disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500">Approve</button>}{status === 'rejected' && <p className="basis-full text-[11px] text-slate-500">The vendor must resubmit this product before it can be approved.</p>}{status === 'pending' && <button type="button" onClick={() => requestReview('rejected')} className="h-9 rounded-lg border border-rose-200 px-3 text-xs font-bold text-rose-700">Reject</button>}{status === 'approved' && <button type="button" onClick={() => requestReview('suspended')} className="h-9 rounded-lg bg-amber-600 px-3 text-xs font-bold text-white">Suspend product</button>}</div>
      <VendorReviewConversation vendorId={vendorId} productId={productId} role="super_admin"/>
    </section>
    <ConfirmDialog
      open={Boolean(confirmStatus)}
      title={confirmStatus === 'approved' ? `Approve ${productName}?` : confirmStatus === 'rejected' ? `Reject ${productName}?` : `Suspend ${productName}?`}
      message={confirmStatus === 'approved' ? 'This product will be visible in the marketplace while the vendor account is active.' : `This product will be hidden from the marketplace. The vendor will see your review note: ${reason.trim()}`}
      confirmLabel={confirmStatus === 'approved' ? 'Approve product' : confirmStatus === 'rejected' ? 'Reject product' : 'Suspend product'}
      loadingLabel="Updating…"
      confirmClassName={confirmStatus === 'approved' ? 'bg-emerald-600 hover:bg-emerald-700' : confirmStatus === 'suspended' ? 'bg-amber-600 hover:bg-amber-700' : 'bg-rose-600 hover:bg-rose-700'}
      loading={saving}
      onCancel={() => setConfirmStatus(null)}
      onConfirm={() => void confirmReview()}
    />
    <AdminToast toast={toast} onDismiss={dismissToast}/>
  </>
}
