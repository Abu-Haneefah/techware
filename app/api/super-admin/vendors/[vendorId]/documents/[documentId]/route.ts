import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(_request: NextRequest, { params }: { params: { vendorId: string; documentId: string } }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: profile } = await supabase.from('profiles').select('role, is_active').eq('id', user.id).maybeSingle()
  if (profile?.role !== 'super_admin' || !profile.is_active) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const { data: document, error } = await supabase
    .from('vendor_documents')
    .select('storage_path')
    .eq('id', params.documentId)
    .eq('vendor_id', params.vendorId)
    .maybeSingle()
  if (error || !document) return NextResponse.json({ error: 'Document not found' }, { status: 404 })

  const { data: signed, error: signedError } = await supabase.storage
    .from('vendor-documents')
    .createSignedUrl(document.storage_path, 60)
  if (signedError || !signed?.signedUrl) {
    return NextResponse.json({ error: 'Could not create a secure document link' }, { status: 500 })
  }
  return NextResponse.redirect(signed.signedUrl)
}
