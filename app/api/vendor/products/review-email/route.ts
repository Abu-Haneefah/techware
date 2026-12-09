import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'

const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (character) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[character] || character))

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Sign in as a vendor.' }, { status: 401 })

    const { productId } = await request.json() as { productId?: string }
    if (!productId || !/^[0-9a-f-]{36}$/i.test(productId)) {
      return NextResponse.json({ error: 'A valid product ID is required.' }, { status: 400 })
    }

    const { data: vendor, error: vendorError } = await supabase
      .from('vendors').select('id, store_name, status').eq('profile_id', user.id).maybeSingle()
    if (vendorError || !vendor || vendor.status !== 'approved') {
      return NextResponse.json({ error: 'An approved vendor account is required.' }, { status: 403 })
    }

    const sentAt = new Date().toISOString()
    const { data: product, error: claimError } = await supabase
      .from('products')
      .update({ admin_review_email_sent_at: sentAt })
      .eq('id', productId)
      .eq('vendor_id', vendor.id)
      .eq('status', 'pending')
      .is('admin_review_email_sent_at', null)
      .select('id, title')
      .maybeSingle()
    if (claimError) return NextResponse.json({ error: claimError.message }, { status: 500 })
    if (!product) return NextResponse.json({ error: 'This product is not awaiting review or its notification was already sent.' }, { status: 409 })

    const apiKey = process.env.BREVO_API_KEY
    const senderEmail = process.env.BREVO_SENDER_EMAIL
    const recipientEmail = process.env.SUPER_ADMIN_NOTIFICATION_EMAIL || 'techware9ja@gmail.com'
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://techware-zeta.vercel.app'
    if (!apiKey || !senderEmail) {
      await supabase.from('products').update({ admin_review_email_sent_at: null }).eq('id', product.id).eq('admin_review_email_sent_at', sentAt)
      return NextResponse.json({ error: 'Email is not configured. Add BREVO_API_KEY and BREVO_SENDER_EMAIL.' }, { status: 503 })
    }

    const reviewUrl = `${siteUrl}/super-admin/products/${product.id}`
    const subject = `Product awaiting review: ${product.title}`
    const textContent = `${vendor.store_name} submitted “${product.title}” for review.\n\nReview it in the super admin dashboard: ${reviewUrl}`
    const response = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: { 'api-key': apiKey, 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({
        sender: { name: process.env.BREVO_SENDER_NAME || 'Techware', email: senderEmail },
        to: [{ email: recipientEmail, name: 'Techware Super Admin' }],
        subject,
        textContent,
        htmlContent: `<div style="font-family:Arial,sans-serif;color:#17243d;line-height:1.6"><h2 style="color:#0b1b3f">A vendor product needs review</h2><p><strong>${escapeHtml(vendor.store_name)}</strong> submitted a product for approval.</p><p style="font-size:18px;font-weight:bold">${escapeHtml(product.title)}</p><p><a href="${escapeHtml(reviewUrl)}" style="display:inline-block;padding:12px 18px;background:#1d4ed8;color:white;border-radius:8px;text-decoration:none;font-weight:bold">Review product</a></p><p>Techware</p></div>`,
      }),
    })
    if (!response.ok) {
      await supabase.from('products').update({ admin_review_email_sent_at: null }).eq('id', product.id).eq('admin_review_email_sent_at', sentAt)
      const payload = await response.json().catch(() => null) as { message?: string } | null
      return NextResponse.json({ error: payload?.message || 'Brevo could not send the review notification.' }, { status: 502 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Could not send the product review notification.' }, { status: 500 })
  }
}
