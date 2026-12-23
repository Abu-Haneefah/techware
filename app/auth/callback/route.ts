import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { recordAuthLog } from '@/lib/system-logs'

function getSafeNextPath(value: string | null) {
  if (!value || !value.startsWith('/') || value.startsWith('//')) return '/account'
  return value
}

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url)
  const code = requestUrl.searchParams.get('code')
  const nextPath = getSafeNextPath(requestUrl.searchParams.get('next'))

  if (code) {
    const supabase = await createClient()
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) {
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        const { data: profile } = await supabase.from('profiles').select('role, email').eq('id', user.id).maybeSingle()
        await recordAuthLog({
          supabase,
          request,
          userId: user.id,
          email: profile?.email || user.email,
          role: profile?.role || null,
          event: 'sign_in',
          method: 'google',
        })
        const requestedPath = new URL(nextPath, requestUrl.origin).pathname
        if (profile?.role === 'vendor' && requestedPath === '/account') {
          return NextResponse.redirect(new URL('/vendor/dashboard', requestUrl.origin))
        }
      }
      return NextResponse.redirect(new URL(nextPath, requestUrl.origin))
    }
  }

  return NextResponse.redirect(new URL('/account?auth_error=google', requestUrl.origin))
}
