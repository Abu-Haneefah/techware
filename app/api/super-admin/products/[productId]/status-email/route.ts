import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'

type ProductStatus = 'approved' | 'rejected' | 'suspended'
const escapeHtml = (value: string) => {
  const replacements: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }
  return value.replace(/[&<>"']/g, (character) => replacements[character] || character)
}

export async function POST(request: NextRequest, { params }: { params: { productId: string } }) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Sign in as a super admin.' }, { status: 401 })
    const { data: profile } = await supabase.from('profiles').select('role, is_active').eq('id', user.id).maybeSingle()
    if (profile?.role !== 'super_admin' || profile.is_active !== true) {
      return NextResponse.json({ error: 'Only an active super admin can send product status email.' }, { status: 403 })
    }

    const body = await request.json() as { status?: ProductStatus; reason?: string }
    if (!body.status || !['approved', 'rejected', 'suspended'].includes(body.status)) {
      return NextResponse.json({ error: 'Unsupported product status.' }, { status: 400 })
    }
    const { data: product, error: productError } = await supabase.from('products').select('title, vendor_id').eq('id', params.productId).single()
    if (productError || !product?.vendor_id) return NextResponse.json({ error: 'Vendor product was not found.' }, { status: 404 })
    const { data: vendor, error: vendorError } = await supabase.from('vendors').select('store_name, profile_id').eq('id', product.vendor_id).single()
    if (vendorError || !vendor) return NextResponse.json({ error: 'Vendor was not found.' }, { status: 404 })
    const { data: recipient, error: recipientError } = await supabase.from('profiles').select('full_name, email').eq('id', vendor.profile_id).maybeSingle()
    if (recipientError || !recipient?.email) return NextResponse.json({ error: 'Could not find the vendor email address.' }, { status: 404 })

    const apiKey = process.env.BREVO_API_KEY
    const senderEmail = process.env.BREVO_SENDER_EMAIL
    if (!apiKey || !senderEmail) return NextResponse.json({ error: 'Email is not configured. Add BREVO_API_KEY and BREVO_SENDER_EMAIL to the server environment.' }, { status: 503 })

    const status = body.status as ProductStatus
    const subject = status === 'approved'
      ? `Your product ${product.title} is approved`
      : status === 'rejected' ? `Changes needed for ${product.title}` : `Your product ${product.title} has been suspended`
    const message = status === 'approved'
      ? `${product.title} from ${vendor.store_name} has been approved and is now active on the Techware marketplace.`
      : `${product.title} from ${vendor.store_name} has been ${status}. Techware’s review note: ${body.reason?.trim() || 'Please sign in to your vendor dashboard to view the review thread.'}`
    const dashboardUrl = `${process.env.NEXT_PUBLIC_SITE_URL || 'https://techware-zeta.vercel.app'}/vendor/dashboard/products/${params.productId}`
    const name = recipient.full_name || vendor.store_name
    const response = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: { 'api-key': apiKey, 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({
        sender: { name: process.env.BREVO_SENDER_NAME || 'Techware', email: senderEmail },
        to: [{ email: recipient.email, name }],
        subject,
        htmlContent: `<div style="font-family:Arial,sans-serif;color:#17243d;line-height:1.6"><h2 style="color:#0b1b3f">${escapeHtml(subject)}</h2><p>Hello ${escapeHtml(name)},</p><p>${escapeHtml(message)}</p><p><a href="${escapeHtml(dashboardUrl)}" style="display:inline-block;padding:12px 18px;background:#1d4ed8;color:white;border-radius:8px;text-decoration:none;font-weight:bold">View product review</a></p><p>Techware</p></div>`,
        textContent: `Hello ${name},\n\n${message}\n\nView the review: ${dashboardUrl}\n\nTechware`,
      }),
    })
    if (!response.ok) {
      const payload = await response.json().catch(() => null) as { message?: string } | null
      return NextResponse.json({ error: payload?.message || 'Brevo could not send the product update.' }, { status: 502 })
    }
    return NextResponse.json({ success: true })
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Could not send product status email.' }, { status: 500 })
  }
}
