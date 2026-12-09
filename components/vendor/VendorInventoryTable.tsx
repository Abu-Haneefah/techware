'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { Save } from 'lucide-react'
import MiniSpinner from '@/components/admin/MiniSpinner'
import AdminToast from '@/components/admin/AdminToast'
import { useAdminToast } from '@/components/admin/useAdminToast'
import { createClient } from '@/lib/supabase/client'

const stockSchema = z.object({ stock: z.string().regex(/^\d+$/, 'Stock must be a non-negative whole number.') })
type InventoryProduct = { id: string; title: string; stock_quantity: number; status: string }

function StockRow({ product, disabled, saving, onSave }: { product: InventoryProduct; disabled: boolean; saving: boolean; onSave: (stock: string) => Promise<void> }) {
  const { register, handleSubmit, formState: { errors } } = useForm<{ stock: string }>({ resolver: zodResolver(stockSchema), defaultValues: { stock: String(product.stock_quantity) } })
  return <form onSubmit={handleSubmit((values) => onSave(values.stock))} className="flex items-start gap-2"><div className="min-w-0 flex-1"><label className="sr-only" htmlFor={`stock-${product.id}`}>New stock quantity for {product.title}</label><input id={`stock-${product.id}`} {...register('stock')} inputMode="numeric" disabled={disabled || saving} className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-blue-400 disabled:bg-slate-50"/>{errors.stock && <p className="mt-1 text-[10px] text-rose-600">{errors.stock.message}</p>}</div><button type="submit" disabled={disabled || saving} className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg px-3 text-xs font-bold text-white disabled:opacity-50" style={{ backgroundColor: 'var(--vendor-brand, #1d4ed8)' }}>{saving ? <MiniSpinner size={14}/> : <Save size={14}/>}Save</button></form>
}

export default function VendorInventoryTable({ products, vendorStatus }: { products: InventoryProduct[]; vendorStatus: string }) {
  const supabase = createClient()
  const { toast, showToast, dismissToast } = useAdminToast()
  const [savingId, setSavingId] = useState('')
  async function save(product: InventoryProduct, stock: string) {
    setSavingId(product.id)
    const { error } = await supabase.rpc('set_vendor_product_stock', { p_product_id: product.id, p_stock_quantity: Number(stock) })
    setSavingId('')
    if (error) { showToast('error', error.message || 'Could not update inventory.'); return }
    showToast('success', 'Inventory updated.')
    window.location.reload()
  }

  return <>
    <div className="mb-6"><p className="text-sm text-slate-500">Track available units across your live listings.</p><h2 className="mt-1 text-2xl font-black text-[#0b1b3f]">Inventory</h2></div>
    {vendorStatus === 'suspended' && <p className="mb-4 rounded-xl bg-amber-50 p-3 text-xs text-amber-800">Inventory updates are disabled while your vendor account is suspended.</p>}
    <div className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm"><div className="hidden grid-cols-[minmax(0,1fr)_120px_210px] gap-4 border-b border-slate-100 bg-slate-50 px-5 py-3 text-[10px] font-bold uppercase tracking-wide text-slate-400 sm:grid"><span>Product</span><span>Available</span><span>Update stock</span></div>
      {products.length ? products.map((product) => <div key={product.id} className="grid gap-3 border-b border-slate-50 p-4 sm:grid-cols-[minmax(0,1fr)_120px_210px] sm:items-center sm:gap-4 sm:px-5"><div className="min-w-0"><p className="truncate text-sm font-bold text-[#0b1b3f]">{product.title}</p><p className="mt-1 text-[11px] text-slate-400">{product.status}</p></div><div><span className="text-[10px] font-bold uppercase text-slate-400 sm:hidden">Available: </span><b className={product.stock_quantity < 5 ? 'text-amber-700' : 'text-slate-700'}>{product.stock_quantity}</b><span className="ml-1 text-xs text-slate-400">units</span></div><StockRow product={product} disabled={vendorStatus === 'suspended'} saving={savingId === product.id} onSave={(stock) => save(product, stock)}/></div>) : <p className="p-10 text-center text-sm text-slate-400">Approved products will appear here.</p>}
    </div><AdminToast toast={toast} onDismiss={dismissToast}/>
  </>
}
