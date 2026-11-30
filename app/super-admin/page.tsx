import { requireSuperAdmin } from '@/lib/supabase/require-super-admin'
import SuperAdminDashboard from './DashboardClient'

export const dynamic = 'force-dynamic'

export default async function SuperAdminPage() {
  await requireSuperAdmin()
  return <SuperAdminDashboard />
}
