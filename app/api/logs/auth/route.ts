import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { recordAuthLog } from '@/lib/system-logs'

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json({ error: 'Authentication required.' }, { status: 401 })
    }

    const body = await request.json().catch(() => ({})) as {
      event?: string
      method?: string
    }
    const event = body.event === 'sign_out' ? 'sign_out' : 'sign_in'
    const method =
      body.method === 'google'
        ? 'google'
        : body.method === 'password'
          ? 'password'
          : 'session'

    const { data: profile } = await supabase
      .from('profiles')
      .select('role, email')
      .eq('id', user.id)
      .maybeSingle()

    await recordAuthLog({
      supabase,
      request,
      userId: user.id,
      email: profile?.email || user.email,
      role: profile?.role || null,
      event,
      method,
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Could not record auth log.' },
      { status: 500 },
    )
  }
}
