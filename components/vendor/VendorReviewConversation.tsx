'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { Send } from 'lucide-react'
import MiniSpinner from '@/components/admin/MiniSpinner'
import AdminToast from '@/components/admin/AdminToast'
import { useAdminToast } from '@/components/admin/useAdminToast'
import { createClient } from '@/lib/supabase/client'

const messageSchema = z.object({ message: z.string().trim().min(1, 'Write a message first.').max(2000, 'Keep your message under 2,000 characters.') })
type MessageValues = z.infer<typeof messageSchema>
type ReviewMessage = { id: string; author_id: string; author_role: 'vendor' | 'super_admin'; message: string; created_at: string }

export default function VendorReviewConversation({ vendorId, productId, role, disabled = false }: { vendorId: string; productId?: string | null; role: 'vendor' | 'super_admin'; disabled?: boolean }) {
  const supabase = useMemo(() => createClient(), [])
  const [messages, setMessages] = useState<ReviewMessage[]>([])
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const { toast, showToast, dismissToast } = useAdminToast()
  const { register, handleSubmit, reset, formState: { errors } } = useForm<MessageValues>({ resolver: zodResolver(messageSchema), defaultValues: { message: '' } })

  const loadMessages = useCallback(async () => {
    let query = supabase.from('vendor_review_messages').select('id, author_id, author_role, message, created_at').eq('vendor_id', vendorId)
    query = productId ? query.eq('product_id', productId) : query.is('product_id', null)
    const { data, error } = await query.order('created_at', { ascending: true })
    if (error) showToast('error', 'Could not load the review conversation.')
    else setMessages((data || []) as ReviewMessage[])
    setLoading(false)
  }, [productId, showToast, supabase, vendorId])

  useEffect(() => { void loadMessages() }, [loadMessages])

  const send = handleSubmit(async (values) => {
    setSending(true)
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Sign in again to send a reply.')
      const { error } = await supabase.from('vendor_review_messages').insert({
        vendor_id: vendorId,
        product_id: productId || null,
        author_id: user.id,
        author_role: role,
        message: values.message.trim(),
      })
      if (error) throw error
      reset({ message: '' })
      showToast('success', 'Reply sent.')
      await loadMessages()
    } catch (error) {
      showToast('error', error instanceof Error ? error.message : 'Could not send your reply.')
    } finally {
      setSending(false)
    }
  })

  return <section className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm sm:p-5">
    <div className="mb-4"><p className="text-[10px] font-bold uppercase tracking-[.16em] text-slate-400">Review conversation</p><h2 className="mt-1 text-base font-extrabold text-[#0b1b3f]">Questions and feedback</h2></div>
    <div className="max-h-80 space-y-3 overflow-y-auto rounded-xl bg-slate-50 p-3">
      {loading ? <div className="grid min-h-20 place-items-center"><MiniSpinner size={18} className="text-slate-400"/></div> : messages.length ? messages.map((item) => {
        const mine = item.author_role === role
        return <article key={item.id} className={`max-w-[92%] rounded-xl p-3 ${mine ? 'ml-auto text-white' : 'bg-white text-slate-700 shadow-sm'}`} style={mine ? { backgroundColor: 'var(--vendor-brand, #1d4ed8)' } : undefined}>
          <div className={`mb-1 flex items-center justify-between gap-3 text-[10px] ${mine ? 'text-white/75' : 'text-slate-400'}`}><b>{item.author_role === 'super_admin' ? 'Techware Admin' : 'Vendor'}</b><time>{new Date(item.created_at).toLocaleString('en-NG', { dateStyle: 'medium', timeStyle: 'short' })}</time></div>
          <p className="whitespace-pre-wrap break-words text-xs leading-5">{item.message}</p>
        </article>
      }) : <p className="py-4 text-center text-xs text-slate-400">No review comments yet. Replies will appear here.</p>}
    </div>
    {!disabled && <form onSubmit={send} className="mt-3"><label htmlFor={`review-message-${productId || vendorId}`} className="sr-only">Write a reply</label><div className="flex items-end gap-2"><textarea id={`review-message-${productId || vendorId}`} {...register('message')} rows={2} maxLength={2000} placeholder="Write a reply…" className="min-h-11 flex-1 resize-y rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-50"/><button type="submit" disabled={sending} className="inline-flex h-10 items-center gap-2 rounded-xl px-3 text-xs font-bold text-white disabled:opacity-50" style={{ backgroundColor: 'var(--vendor-brand, #1d4ed8)' }}>{sending ? <MiniSpinner size={15}/> : <Send size={15}/>}<span className="hidden sm:inline">Reply</span></button></div>{errors.message && <p className="mt-1 text-[11px] text-rose-600">{errors.message.message}</p>}</form>}
    <AdminToast toast={toast} onDismiss={dismissToast}/>
  </section>
}
