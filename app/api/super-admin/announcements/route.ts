import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { getRequestClientInfo } from '@/lib/system-logs'

const AUDIENCES = ['customers', 'vendors', 'both'] as const
type Audience = (typeof AUDIENCES)[number]

const announcementSchema = z.object({
  title: z.string().trim().min(1, 'Announcement subject is required.').max(180, 'Subject must be 180 characters or fewer.'),
  message: z.string().trim().min(1, 'Announcement message is required.').max(5000, 'Message must be 5,000 characters or fewer.'),
  audience: z.enum(AUDIENCES),
  ctaLabel: z.string().trim().max(60, 'Button label must be 60 characters or fewer.').optional().default(''),
  ctaUrl: z.string().trim().max(500, 'Button link must be 500 characters or fewer.').optional().default(''),
})

type RecipientRow = {
  id: string
  full_name: string | null
  email: string | null
  role: string
}

const escapeHtml = (value: string) => {
  const replacements: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }
  return value.replace(/[&<>"']/g, (character) => replacements[character] || character)
}

function normalizeCtaUrl(rawUrl: string, siteUrl: string): string | null {
  const trimmed = rawUrl.trim()
  if (!trimmed) return null
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return `${siteUrl.replace(/\/$/, '')}${trimmed}`
  }
  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString()
    }
    return null
  } catch {
    return null
  }
}

async function authorizeSuperAdmin() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return { error: NextResponse.json({ error: 'Sign in as a super admin.' }, { status: 401 }) }
  }
  const { data: profile } = await supabase
    .from('profiles')
    .select('id, full_name, email, role, is_active')
    .eq('id', user.id)
    .maybeSingle()
  if (!profile || profile.role !== 'super_admin' || profile.is_active !== true) {
    return { error: NextResponse.json({ error: 'Only an active super admin can manage announcements.' }, { status: 403 }) }
  }
  return { supabase, user, profile }
}

function getTargetRoles(audience: Audience): Array<'customer' | 'vendor'> {
  if (audience === 'customers') return ['customer']
  if (audience === 'vendors') return ['vendor']
  return ['customer', 'vendor']
}

function dedupeRecipients(rows: RecipientRow[]) {
  const seen = new Set<string>()
  const unique: Array<{ id: string; name: string; email: string; role: string }> = []
  for (const row of rows) {
    const email = row.email?.trim().toLowerCase()
    if (!email || !email.includes('@') || seen.has(email)) continue
    seen.add(email)
    unique.push({
      id: row.id,
      name: row.full_name?.trim() || (row.role === 'vendor' ? 'Techware Partner' : 'Valued Customer'),
      email,
      role: row.role,
    })
  }
  return unique
}

async function getAudienceCounts(supabase: Awaited<ReturnType<typeof createClient>>) {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, email, role')
    .in('role', ['customer', 'vendor'])
    .eq('is_active', true)
  if (error || !data) {
    return { customers: 0, vendors: 0, both: 0 }
  }
  const customers = new Set<string>()
  const vendors = new Set<string>()
  const both = new Set<string>()
  for (const row of data) {
    const email = row.email?.trim().toLowerCase()
    if (!email || !email.includes('@')) continue
    both.add(email)
    if (row.role === 'customer') customers.add(email)
    if (row.role === 'vendor') vendors.add(email)
  }
  return { customers: customers.size, vendors: vendors.size, both: both.size }
}

function buildAnnouncementEmail({
  recipientName,
  title,
  message,
  audience,
  ctaLabel,
  ctaUrl,
  siteUrl,
}: {
  recipientName: string
  title: string
  message: string
  audience: Audience
  ctaLabel: string
  ctaUrl: string | null
  siteUrl: string
}) {
  const badgeLabel =
    audience === 'vendors'
      ? 'TECHWARE VENDOR ANNOUNCEMENT'
      : audience === 'customers'
        ? 'TECHWARE ANNOUNCEMENT'
        : 'TECHWARE MARKETPLACE ANNOUNCEMENT'

  const formattedMessage = escapeHtml(message).replace(/\r?\n/g, '<br/>')
  const ctaMarkup =
    ctaUrl && ctaLabel
      ? `<p style="margin:26px 0 8px"><a href="${escapeHtml(ctaUrl)}" style="display:inline-block;padding:13px 22px;background:#1d4ed8;color:#ffffff;border-radius:8px;text-decoration:none;font-weight:bold;font-size:14px">${escapeHtml(ctaLabel)}</a></p>`
      : ''

  const htmlContent = `<div style="font-family:Arial,sans-serif;color:#17243d;line-height:1.65;max-width:600px;margin:0 auto">
  <div style="padding:24px 28px;background:#0b1b3f;border-radius:14px 14px 0 0">
    <p style="margin:0;color:#93c5fd;font-size:11px;font-weight:bold;letter-spacing:1.6px">${escapeHtml(badgeLabel)}</p>
    <h1 style="margin:10px 0 0;color:#ffffff;font-size:22px;line-height:1.3">${escapeHtml(title)}</h1>
  </div>
  <div style="padding:26px 28px;border:1px solid #e2e8f0;border-top:0;border-radius:0 0 14px 14px;background:#ffffff">
    <p style="margin:0 0 14px">Hello ${escapeHtml(recipientName)},</p>
    <p style="margin:0 0 16px;color:#334155">${formattedMessage}</p>
    ${ctaMarkup}
    <hr style="border:0;border-top:1px solid #e2e8f0;margin:24px 0 16px"/>
    <p style="margin:0;color:#64748b;font-size:12px">You received this announcement because you have an active account on <a href="${escapeHtml(siteUrl)}" style="color:#1d4ed8;text-decoration:none;font-weight:bold">Techware</a>.<br/>The Techware Team</p>
  </div>
</div>`

  const textContent = [
    `Hello ${recipientName},`,
    '',
    title,
    '',
    message,
    ctaUrl && ctaLabel ? `\n${ctaLabel}: ${ctaUrl}` : '',
    '',
    '—',
    `You received this announcement because you have an active account on Techware (${siteUrl}).`,
    'The Techware Team',
  ]
    .filter((line, idx, arr) => !(line === '' && arr[idx - 1] === ''))
    .join('\n')

  return { htmlContent, textContent }
}

export async function GET() {
  try {
    const auth = await authorizeSuperAdmin()
    if ('error' in auth) return auth.error
    const { supabase } = auth

    const [counts, historyResult] = await Promise.all([
      getAudienceCounts(supabase),
      supabase
        .from('announcements')
        .select('id, title, message, audience, cta_label, cta_url, recipient_count, sent_count, failed_count, status, created_by, created_at')
        .order('created_at', { ascending: false })
        .limit(100),
    ])

    const migrationMissing =
      Boolean(historyResult.error?.message?.toLowerCase().includes('announcements')) ||
      historyResult.error?.code === '42P01'

    const rows = migrationMissing ? [] : (historyResult.data || [])
    const creatorIds = Array.from(
      new Set(rows.map((row) => row.created_by).filter((id): id is string => Boolean(id))),
    )

    const creatorsById: Record<string, { full_name: string | null; email: string }> = {}
    if (creatorIds.length > 0) {
      const { data: creators } = await supabase
        .from('profiles')
        .select('id, full_name, email')
        .in('id', creatorIds)
      for (const creator of creators || []) {
        creatorsById[creator.id] = {
          full_name: creator.full_name,
          email: creator.email,
        }
      }
    }

    const announcements = rows.map((row) => ({
      ...row,
      creator_name: row.created_by ? creatorsById[row.created_by]?.full_name || null : null,
      creator_email: row.created_by ? creatorsById[row.created_by]?.email || null : null,
    }))

    return NextResponse.json({
      counts,
      announcements,
      migrationMissing,
    })
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Could not load announcements.' },
      { status: 500 },
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await authorizeSuperAdmin()
    if ('error' in auth) return auth.error
    const { supabase, user } = auth

    const rawBody = await request.json().catch(() => null)
    const parsed = announcementSchema.safeParse(rawBody)
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0]?.message || 'Check your announcement details and try again.'
      return NextResponse.json({ error: firstIssue }, { status: 400 })
    }

    const { title, message, audience, ctaLabel, ctaUrl } = parsed.data
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://techware-zeta.vercel.app'
    const normalizedCtaUrl = ctaUrl ? normalizeCtaUrl(ctaUrl, siteUrl) : null
    if (ctaUrl && !normalizedCtaUrl) {
      return NextResponse.json(
        { error: 'Button link must start with "/", "https://", or "http://".' },
        { status: 400 },
      )
    }
    if (ctaUrl && !ctaLabel) {
      return NextResponse.json(
        { error: 'Add a button label when including a button link.' },
        { status: 400 },
      )
    }
    if (ctaLabel && !ctaUrl) {
      return NextResponse.json(
        { error: 'Add a button link when including a button label.' },
        { status: 400 },
      )
    }

    const apiKey = process.env.BREVO_API_KEY
    const senderEmail = process.env.BREVO_SENDER_EMAIL
    const senderName = process.env.BREVO_SENDER_NAME || 'Techware'
    if (!apiKey || !senderEmail) {
      return NextResponse.json(
        { error: 'Email is not configured. Add BREVO_API_KEY and BREVO_SENDER_EMAIL to the server environment.' },
        { status: 503 },
      )
    }

    const roles = getTargetRoles(audience)
    const { data: recipientRows, error: recipientError } = await supabase
      .from('profiles')
      .select('id, full_name, email, role')
      .in('role', roles)
      .eq('is_active', true)

    if (recipientError) {
      return NextResponse.json({ error: recipientError.message }, { status: 500 })
    }

    const recipients = dedupeRecipients((recipientRows || []) as RecipientRow[])
    if (recipients.length === 0) {
      const label = audience === 'both' ? 'customers or vendors' : audience
      return NextResponse.json(
        { error: `No active ${label} with valid email addresses were found.` },
        { status: 400 },
      )
    }

    let sentCount = 0
    let failedCount = 0
    let lastErrorMessage = ''

    const batchSize = 10
    for (let index = 0; index < recipients.length; index += batchSize) {
      const batch = recipients.slice(index, index + batchSize)
      const results = await Promise.allSettled(
        batch.map(async (recipient) => {
          const { htmlContent, textContent } = buildAnnouncementEmail({
            recipientName: recipient.name,
            title,
            message,
            audience,
            ctaLabel,
            ctaUrl: normalizedCtaUrl,
            siteUrl,
          })

          const mailResponse = await fetch('https://api.brevo.com/v3/smtp/email', {
            method: 'POST',
            headers: {
              'api-key': apiKey,
              'content-type': 'application/json',
              accept: 'application/json',
            },
            body: JSON.stringify({
              sender: { name: senderName, email: senderEmail },
              to: [{ email: recipient.email, name: recipient.name }],
              subject: title,
              htmlContent,
              textContent,
            }),
          })

          if (!mailResponse.ok) {
            const payload = await mailResponse.json().catch(() => null) as { message?: string } | null
            throw new Error(payload?.message || `Brevo returned HTTP ${mailResponse.status}`)
          }
        }),
      )

      for (const result of results) {
        if (result.status === 'fulfilled') {
          sentCount += 1
        } else {
          failedCount += 1
          lastErrorMessage =
            result.reason instanceof Error ? result.reason.message : 'Email delivery failed.'
        }
      }
    }

    const status: 'sent' | 'partial' | 'failed' =
      sentCount === 0 ? 'failed' : failedCount > 0 ? 'partial' : 'sent'

    const { data: savedRow, error: saveError } = await supabase
      .from('announcements')
      .insert({
        title,
        message,
        audience,
        cta_label: ctaLabel || null,
        cta_url: normalizedCtaUrl,
        recipient_count: recipients.length,
        sent_count: sentCount,
        failed_count: failedCount,
        status,
        created_by: user.id,
      })
      .select('id, title, message, audience, cta_label, cta_url, recipient_count, sent_count, failed_count, status, created_by, created_at')
      .maybeSingle()

    const { ipAddress, userAgent } = getRequestClientInfo(request)
    const audienceLabel =
      audience === 'both' ? 'customers & vendors' : audience
    void supabase.rpc('log_system_event', {
      p_level: status === 'failed' ? 'error' : status === 'partial' ? 'warning' : 'info',
      p_category: 'announcement',
      p_message: `Announcement "${title}" sent to ${sentCount}/${recipients.length} ${audienceLabel}${failedCount > 0 ? ` (${failedCount} failed)` : ''}.`,
      p_related_entity_type: savedRow ? 'announcement' : null,
      p_related_entity_id: savedRow?.id || null,
      p_ip_address: ipAddress,
      p_user_agent: userAgent,
    })

    if (status === 'failed') {
      return NextResponse.json(
        {
          error: lastErrorMessage || 'Could not deliver the announcement email to any recipient.',
          sentCount,
          failedCount,
          recipientCount: recipients.length,
          announcement: savedRow || null,
        },
        { status: 502 },
      )
    }

    return NextResponse.json({
      success: true,
      sentCount,
      failedCount,
      recipientCount: recipients.length,
      status,
      announcement: savedRow || null,
      warning: saveError
        ? 'Emails were sent, but announcement history could not be saved. Run the announcements SQL migration.'
        : undefined,
    })
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Could not send announcement.' },
      { status: 500 },
    )
  }
}
