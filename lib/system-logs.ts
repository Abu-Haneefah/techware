import type { NextRequest } from 'next/server'
import type { createClient } from '@/lib/supabase/server'

type ServerSupabase = Awaited<ReturnType<typeof createClient>>

export function getRequestClientInfo(request: NextRequest) {
  const forwarded = request.headers.get('x-forwarded-for')
  const ipAddress = forwarded
    ? forwarded.split(',')[0]?.trim() || null
    : request.headers.get('x-real-ip')?.trim() || null
  const userAgent = request.headers.get('user-agent')?.trim() || null
  return { ipAddress, userAgent }
}

export async function recordAuthLog({
  supabase,
  request,
  userId,
  email,
  role,
  event,
  method,
}: {
  supabase: ServerSupabase
  request: NextRequest
  userId: string
  email?: string | null
  role?: string | null
  event: 'sign_in' | 'sign_out'
  method: 'google' | 'password' | 'session'
}) {
  try {
    const { ipAddress, userAgent } = getRequestClientInfo(request)
    const labelRole = role ? role.replaceAll('_', ' ') : 'user'
    const labelEmail = email || userId
    const methodLabel =
      method === 'google' ? 'Google OAuth' : method === 'password' ? 'email & password' : 'session'
    const message =
      event === 'sign_in'
        ? `${labelEmail} (${labelRole}) signed in via ${methodLabel}.`
        : `${labelEmail} (${labelRole}) signed out.`

    const { error } = await supabase.rpc('log_system_event', {
      p_level: 'info',
      p_category: 'auth',
      p_message: message,
      p_related_entity_type: 'profile',
      p_related_entity_id: userId,
      p_ip_address: ipAddress,
      p_user_agent: userAgent,
    })

    if (error) {
      console.warn('Could not write auth system log:', error.message)
    }
  } catch (err) {
    console.warn('Auth system log failed:', err)
  }
}
