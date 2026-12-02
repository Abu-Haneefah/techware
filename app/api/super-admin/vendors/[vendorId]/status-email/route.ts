import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'

type VendorStatus = 'approved' | 'rejected' | 'suspended'
const escapeHtml = (value: string) => {
  const replacements: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }
  return value.replace(/[&<>"']/g, (character) => replacements[character] || character)
}

export async function POST(request: NextRequest, { params }: { params: { vendorId: string } }) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Sign in as a super admin.' }, { status: 401 })
    const { data: profile } = await supabase.from('profiles').select('role, is_active').eq('id', user.id).maybeSingle()
    if (profile?.role !== 'super_admin' || profile.is_active !== true) {
      return NextResponse.json({ error: 'Only an active super admin can send vendor status email.' }, { status: 403 })
    }
    const body = await request.json() as { status?: VendorStatus; reason?: string }
    if (!body.status || !['approved', 'rejected', 'suspended'].includes(body.status)) {
      return NextResponse.json({ error: 'Unsupported vendor status.' }, { status: 400 })
    }

    const { data: vendor, error: vendorError } = await supabase.from('vendors').select('store_name, profile_id').eq('id', params.vendorId).single()
    if (vendorError || !vendor) return NextResponse.json({ error: 'Vendor record was not found.' }, { status: 404 })
    const { data: recipient, error: recipientError } = await supabase.from('profiles').select('full_name, email').eq('id', vendor.profile_id).maybeSingle()
    if (vendorError || recipientError || !vendor || !recipient?.email) {
      return NextResponse.json({ error: 'Could not find the vendor email address.' }, { status: 404 })
    }

    const apiKey = process.env.BREVO_API_KEY
    const senderEmail = process.env.BREVO_SENDER_EMAIL
    if (!apiKey || !senderEmail) {
      return NextResponse.json({ error: 'Email is not configured. Add BREVO_API_KEY and BREVO_SENDER_EMAIL to the server environment.' }, { status: 503 })
    }

    const status = body.status as VendorStatus
    const name = recipient.full_name || vendor.store_name
    const subject = status === 'approved'
      ? 'Your Techware vendor account is approved'
      : status === 'rejected' ? 'An update about your Techware vendor application' : 'Your Techware vendor account has been suspended'
    const message = status === 'approved'
      ? `Your store, ${vendor.store_name}, has been approved. Sign in to your vendor dashboard to start adding products for review.`
      : `${vendor.store_name} has been ${status}. Techware’s note: ${body.reason?.trim() || 'Please contact Techware support for more information.'}`
    const htmlContent = `<div style="font-family:Arial,sans-serif;color:#17243d;line-height:1.6"><h2 style="color:#0b1b3f">${escapeHtml(subject)}</h2><p>Hello ${escapeHtml(name)},</p><p>${escapeHtml(message)}</p><p><a href="${escapeHtml(process.env.NEXT_PUBLIC_SITE_URL || 'https://techware-zeta.vercel.app')}/vendor/login" style="display:inline-block;padding:12px 18px;background:#1d4ed8;color:white;border-radius:8px;text-decoration:none;font-weight:bold">Open vendor dashboard</a></p><p>Techware</p></div>`
    const mailResponse = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: { 'api-key': apiKey, 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({
        sender: { name: process.env.BREVO_SENDER_NAME || 'Techware', email: senderEmail },
        to: [{ email: recipient.email, name }],
        subject,
        htmlContent,
        textContent: `Hello ${name},\n\n${message}\n\nSign in at ${process.env.NEXT_PUBLIC_SITE_URL || 'https://techware-zeta.vercel.app'}/vendor/login\n\nTechware`,
      }),
    })
    if (!mailResponse.ok) {
      const payload = await mailResponse.json().catch(() => null) as { message?: string } | null
      return NextResponse.json({ error: payload?.message || 'Brevo could not send the notification.' }, { status: 502 })
    }
    return NextResponse.json({ success: true })
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Could not send vendor status email.' }, { status: 500 })
  }
}
