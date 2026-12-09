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
    const { data: product, error: productError } = await supabase.from('products').select('title, vendor_id, price, category_id, brand_id').eq('id', params.productId).single()
    if (productError || !product?.vendor_id) return NextResponse.json({ error: 'Vendor product was not found.' }, { status: 404 })
    const [{ data: vendor, error: vendorError }, { data: image }, { data: category }, { data: brand }] = await Promise.all([
      supabase.from('vendors').select('store_name, profile_id').eq('id', product.vendor_id).single(),
      supabase.from('product_images').select('url').eq('product_id', params.productId).order('is_primary', { ascending: false }).order('display_order').limit(1).maybeSingle(),
      supabase.from('categories').select('name').eq('id', product.category_id).maybeSingle(),
      product.brand_id ? supabase.from('brands').select('name').eq('id', product.brand_id).maybeSingle() : Promise.resolve({ data: null, error: null }),
    ])
    if (vendorError || !vendor) return NextResponse.json({ error: 'Vendor was not found.' }, { status: 404 })
    const { data: recipient, error: recipientError } = await supabase.from('profiles').select('full_name, email').eq('id', vendor.profile_id).maybeSingle()
    if (recipientError || !recipient?.email) return NextResponse.json({ error: 'Could not find the vendor email address.' }, { status: 404 })

    const apiKey = process.env.BREVO_API_KEY
    const senderEmail = process.env.BREVO_SENDER_EMAIL
    if (!apiKey || !senderEmail) return NextResponse.json({ error: 'Email is not configured. Add BREVO_API_KEY and BREVO_SENDER_EMAIL to the server environment.' }, { status: 503 })

    const status = body.status as ProductStatus
    const price = `₦${(Number(product.price || 0) / 100).toLocaleString('en-NG', { maximumFractionDigits: 2 })}`
    const subject = status === 'approved'
      ? `Your product ${product.title} has been approved`
      : status === 'rejected' ? `Changes needed for ${product.title}` : `Your product ${product.title} has been suspended`
    const message = status === 'approved'
      ? `Your product ${product.title} has been approved and is now live on the Techware marketplace.`
      : status === 'rejected'
        ? `Your product ${product.title} needs changes before it can be listed. Please review Techware’s note and resubmit it from your vendor dashboard.`
        : `Your product ${product.title} has been suspended and is no longer live on the Techware marketplace. Please review Techware’s note in your vendor dashboard.`
    const dashboardUrl = `${process.env.NEXT_PUBLIC_SITE_URL || 'https://techware-zeta.vercel.app'}/vendor/dashboard/products/${params.productId}`
    const name = recipient.full_name || vendor.store_name
    const reviewNote = body.reason?.trim()
    const imageMarkup = image?.url
      ? `<img src="${escapeHtml(image.url)}" alt="${escapeHtml(product.title)}" style="display:block;width:100%;max-width:440px;max-height:300px;object-fit:contain;border-radius:12px;margin:18px auto;background:#f4f7fb"/>`
      : ''
    const detailsMarkup = `<table role="presentation" style="width:100%;border-collapse:collapse;margin:16px 0;background:#f8fafc;border-radius:10px"><tr><td style="padding:9px 12px;color:#64748b">Store</td><td style="padding:9px 12px;text-align:right;font-weight:bold">${escapeHtml(vendor.store_name)}</td></tr><tr><td style="padding:9px 12px;color:#64748b">Price</td><td style="padding:9px 12px;text-align:right;font-weight:bold">${escapeHtml(price)}</td></tr><tr><td style="padding:9px 12px;color:#64748b">Category</td><td style="padding:9px 12px;text-align:right;font-weight:bold">${escapeHtml(category?.name || '—')}</td></tr><tr><td style="padding:9px 12px;color:#64748b">Brand</td><td style="padding:9px 12px;text-align:right;font-weight:bold">${escapeHtml(brand?.name || '—')}</td></tr></table>`
    const reviewMarkup = reviewNote ? `<div style="margin:18px 0;padding:14px 16px;border-left:4px solid #f59e0b;border-radius:8px;background:#fffbeb"><b>Techware review note</b><p style="margin:6px 0 0">${escapeHtml(reviewNote)}</p></div>` : ''
    const response = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: { 'api-key': apiKey, 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({
        sender: { name: process.env.BREVO_SENDER_NAME || 'Techware', email: senderEmail },
        to: [{ email: recipient.email, name }],
        subject,
        htmlContent: `<div style="max-width:560px;margin:auto;font-family:Arial,sans-serif;color:#17243d;line-height:1.6"><div style="padding:22px 24px;border-radius:16px;background:#0b1b3f;color:#fff"><p style="margin:0;color:#93c5fd;font-size:11px;font-weight:bold;letter-spacing:2px">TECHWARE VENDOR UPDATE</p><h2 style="margin:8px 0 0;color:#fff">${escapeHtml(subject)}</h2></div><div style="padding:8px 4px"><p>Hello ${escapeHtml(name)},</p><p>${escapeHtml(message)}</p>${imageMarkup}<h3 style="margin-bottom:4px;color:#0b1b3f">Product details</h3>${detailsMarkup}${reviewMarkup}<p><a href="${escapeHtml(dashboardUrl)}" style="display:inline-block;padding:12px 18px;background:#1d4ed8;color:white;border-radius:8px;text-decoration:none;font-weight:bold">Open product in vendor dashboard</a></p><p style="margin-top:24px;color:#64748b;font-size:12px">Techware Vendor Support</p></div></div>`,
        textContent: `Hello ${name},\n\n${message}\n\nProduct: ${product.title}\nStore: ${vendor.store_name}\nPrice: ${price}\nCategory: ${category?.name || '—'}\nBrand: ${brand?.name || '—'}${reviewNote ? `\nTechware review note: ${reviewNote}` : ''}${image?.url ? `\nProduct image: ${image.url}` : ''}\n\nOpen the product: ${dashboardUrl}\n\nTechware Vendor Support`,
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
