import { redirect } from 'next/navigation'

export default function AdminProductEntryPage({ params }: { params: { id: string } }) {
  redirect(`/super-admin/products/${params.id}`)
}
