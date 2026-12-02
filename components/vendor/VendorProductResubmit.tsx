'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { RefreshCw } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import ConfirmDialog from '@/components/admin/ConfirmDialog'
import AdminToast from '@/components/admin/AdminToast'
import { useAdminToast } from '@/components/admin/useAdminToast'

export default function VendorProductResubmit({ productId, productName, brandColor }: { productId: string; productName: string; brandColor: string }) {
  const supabase = useMemo(() => createClient(), [])
  const router = useRouter()
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const { toast, showToast, dismissToast } = useAdminToast()

  async function resubmit() {
    setSaving(true)
    const { data, error } = await supabase.from('products').update({
      status: 'pending',
      rejection_reason: null,
      approved_by: null,
      approved_at: null,
      updated_at: new Date().toISOString(),
    }).eq('id', productId).eq('status', 'rejected').select('id').maybeSingle()
    setSaving(false)
    if (error) {
      showToast('error', error.message || 'Could not resubmit this product.')
      return
    }
    if (!data) {
      showToast('error', 'This product is no longer rejected. Refresh the page and try again.')
      return
    }
    setConfirmOpen(false)
    showToast('success', 'Product resubmitted for review.')
    router.refresh()
  }

  return <>
    <button type="button" onClick={() => setConfirmOpen(true)} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold text-white" style={{ backgroundColor: brandColor }}>
      <RefreshCw size={15}/>Resubmit product
    </button>
    <ConfirmDialog open={confirmOpen} title={`Resubmit ${productName}?`} message="Techware will review the updated product again. You can reply to the review comments below before resubmitting." confirmLabel="Resubmit for review" loadingLabel="Resubmitting…" loading={saving} onCancel={() => setConfirmOpen(false)} onConfirm={() => void resubmit()}/>
    <AdminToast toast={toast} onDismiss={dismissToast}/>
  </>
}
