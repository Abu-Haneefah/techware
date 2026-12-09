'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ChevronRight, ShoppingBag, Trash2, Plus, Minus, ArrowRight, Tag, MessageCircle } from 'lucide-react'
import { useShop } from '@/context/ShopContext'
import { createClient } from '@/lib/supabase/client'
import SignInPromptModal from '@/components/account/SignInPromptModal'

type WhatsAppOrderLink = { vendorId: string; name: string; url: string }

function formatPrice(kobo: number) {
  return '₦' + (kobo / 100).toLocaleString('en-NG')
}

export default function CartPage() {
  const { cart: items, updateQuantity, removeFromCart: removeItem } = useShop()
  const [coupon, setCoupon] = useState('')
  const [couponApplied, setCouponApplied] = useState(false)
  const [openingWhatsApp, setOpeningWhatsApp] = useState(false)
  const [orderError, setOrderError] = useState('')
  const [whatsappOrders, setWhatsappOrders] = useState<WhatsAppOrderLink[]>([])
  const [showSignInPrompt, setShowSignInPrompt] = useState(false)

  const updateQty = (productId: string, currentQty: number, delta: number) => {
    updateQuantity(productId, currentQty + delta)
  }

  const subtotal = items.reduce((acc, item) => acc + item.price * item.quantity, 0)
  const delivery = subtotal >= 15000000 ? 0 : 250000 // Free delivery above ₦150,000
  const discount = couponApplied ? Math.round(subtotal * 0.05) : 0
  const total = subtotal + delivery - discount

  const orderViaWhatsApp = async () => {
    if (!items.length || openingWhatsApp) return
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setShowSignInPrompt(true); return }
    setOpeningWhatsApp(true)
    setOrderError('')
    setWhatsappOrders([])
    try {
      const { data: productRows, error: productError } = await supabase
        .from('products')
        .select('id, title, price, vendor_id')
        .in('id', items.map((item) => item.productId))
      if (productError) throw productError

      const products = new Map((productRows || []).map((row) => [String(row.id), row]))
      const vendorIds = Array.from(new Set((productRows || []).map((row) => row.vendor_id).filter((id): id is string => Boolean(id))))
      const { data: vendorRows, error: vendorError } = vendorIds.length
        ? await supabase.from('vendors').select('id, store_name, whatsapp_phone').in('id', vendorIds).eq('status', 'approved')
        : { data: [], error: null }
      if (vendorError) throw vendorError
      const vendors = new Map((vendorRows || []).map((vendor) => [vendor.id, vendor]))
      let customer = { name: '', email: '', phone: '', address: '' }
      {
        const [{ data: profile }, { data: address }] = await Promise.all([
          supabase.from('profiles').select('full_name, email, phone').eq('id', user.id).maybeSingle(),
          supabase.from('addresses').select('recipient, phone, street, city, state').eq('user_id', user.id).order('is_default', { ascending: false }).order('created_at', { ascending: false }).limit(1).maybeSingle(),
        ])
        customer = {
          name: profile?.full_name || user.user_metadata?.full_name || user.user_metadata?.name || '',
          email: profile?.email || user.email || '',
          phone: address?.phone || profile?.phone || '',
          address: address ? [address.street, address.city, address.state].filter(Boolean).join(', ') : '',
        }
        if (address?.recipient && !customer.name) customer.name = address.recipient
      }

      const groups = new Map<string, { name: string; phone: string; lines: string[]; total: number }>()
      for (const item of items) {
        const product = products.get(item.productId)
        if (!product) throw new Error(`“${item.title}” is no longer available. Please refresh your cart.`)
        const vendorId = product.vendor_id || 'techware'
        const vendor = vendorId === 'techware' ? null : vendors.get(vendorId)
        const group: { name: string; phone: string; lines: string[]; total: number } = groups.get(vendorId) || {
          name: vendor?.store_name || 'Techware',
          phone: vendor?.whatsapp_phone || (vendorId === 'techware' ? '2349069115484' : ''),
          lines: [],
          total: 0,
        }
        const price = Number(product.price ?? item.price)
        group.lines.push(`• ${product.title} × ${item.quantity} — ${formatPrice(price * item.quantity)}`)
        group.total += price * item.quantity
        groups.set(vendorId, group)
      }

      if (Array.from(groups.values()).some((group) => !group.phone)) {
        throw new Error('A vendor has not added a WhatsApp number yet. Please contact Techware support before ordering these items.')
      }
      const customerLines = [
        customer.name && `Customer: ${customer.name}`,
        customer.email && `Email: ${customer.email}`,
        customer.phone && `Phone: ${customer.phone}`,
        customer.address && `Delivery address: ${customer.address}`,
      ].filter(Boolean)
      const preparedOrders = Array.from(groups.entries()).map(([vendorId, vendor]) => {
        const message = [
          `Hi ${vendor.name}, I would like to order the following items:`,
          ...vendor.lines,
          `Items subtotal: ${formatPrice(vendor.total)}`,
          ...customerLines,
          'Please confirm availability, delivery fee, and payment details.',
        ].join('\n')
        const phone = vendor.phone.replace(/\D/g, '').replace(/^0/, '234')
        return {
          vendorId,
          name: vendor.name,
          url: `https://wa.me/${phone}?text=${encodeURIComponent(message)}`,
        }
      })
      setWhatsappOrders(preparedOrders)
    } catch (error) {
      setOrderError(error instanceof Error ? error.message : 'Could not prepare your WhatsApp order. Please try again.')
    } finally {
      setOpeningWhatsApp(false)
    }
  }

  return <>
    <div className="min-h-screen bg-tw-grey">
      {/* Breadcrumb */}
      <div className="bg-white border-b border-gray-100">
        <div className="container-max mx-auto px-4 md:px-6 lg:px-8 py-3">
          <nav className="flex items-center gap-2 text-sm text-gray-500">
            <Link href="/" className="hover:text-tw-blue transition-colors">Home</Link>
            <ChevronRight size={14} />
            <span className="text-tw-navy font-medium">Cart</span>
          </nav>
        </div>
      </div>

      <div className="container-max mx-auto px-4 md:px-6 lg:px-8 py-8">
        <h1 className="text-2xl md:text-3xl font-black text-tw-navy mb-6 flex items-center gap-3">
          <ShoppingBag size={28} className="text-tw-blue" />
          Shopping Cart
          <span className="text-base font-normal text-gray-400">({items.length} items)</span>
        </h1>

        {items.length === 0 ? (
          <div className="bg-white rounded-2xl p-16 text-center shadow-card">
            <ShoppingBag size={56} className="text-gray-200 mx-auto mb-4" />
            <h2 className="text-lg font-bold text-tw-navy mb-2">Your cart is empty</h2>
            <p className="text-gray-500 text-sm mb-6">Looks like you haven&apos;t added anything yet.</p>
            <Link href="/products" className="btn-primary inline-flex">Start Shopping</Link>
          </div>
        ) : (
          <div className="grid lg:grid-cols-3 gap-6">
            {/* Cart items */}
            <div className="lg:col-span-2 space-y-4">
              {/* Free delivery banner */}
              {delivery > 0 && (
                <div className="bg-tw-blue/5 border border-tw-blue/20 rounded-2xl px-5 py-3 flex items-center gap-3">
                  <div className="w-2 h-2 rounded-full bg-tw-blue animate-pulse" />
                  <p className="text-sm text-tw-navy">
                    Add <span className="font-bold text-tw-blue">{formatPrice(15000000 - subtotal)}</span> more for free delivery!
                  </p>
                </div>
              )}

              {items.map((item) => (
                <div key={item.id} className="bg-white rounded-2xl shadow-card p-4 md:p-5 flex gap-4">
                  {/* Image */}
                  <Link href={`/product/${item.slug}`} className="flex-shrink-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.image}
                      alt={item.title}
                      className="w-20 h-20 md:w-24 md:h-24 rounded-xl object-cover bg-gray-50"
                    />
                  </Link>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-xs font-semibold text-tw-blue uppercase tracking-wider">{item.brand}</span>
                        <Link href={`/product/${item.slug}`}>
                          <h3 className="text-sm md:text-base font-semibold text-tw-navy hover:text-tw-blue transition-colors leading-snug mt-0.5 line-clamp-2">
                            {item.title}
                          </h3>
                        </Link>
                        <p className="text-xs text-gray-400 mt-0.5">{item.specs}</p>
                      </div>
                      <button
                        onClick={() => removeItem(item.productId)}
                        className="flex-shrink-0 w-8 h-8 rounded-xl flex items-center justify-center text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors"
                        aria-label="Remove item"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>

                    <div className="flex items-center justify-between mt-3 flex-wrap gap-3">
                      {/* Quantity */}
                      <div className="flex items-center border border-gray-200 rounded-xl overflow-hidden">
                        <button
                          onClick={() => updateQty(item.productId, item.quantity, -1)}
                          className="px-3 py-1.5 hover:bg-gray-50 text-gray-600 hover:text-tw-navy transition-colors"
                        >
                          <Minus size={14} />
                        </button>
                        <span className="px-3 py-1.5 text-sm font-semibold text-tw-navy min-w-[2.5rem] text-center border-x border-gray-200">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => updateQty(item.productId, item.quantity, 1)}
                          className="px-3 py-1.5 hover:bg-gray-50 text-gray-600 hover:text-tw-navy transition-colors"
                        >
                          <Plus size={14} />
                        </button>
                      </div>

                      {/* Price */}
                      <div className="text-right">
                        <div className="text-base md:text-lg font-black text-tw-navy">
                          {formatPrice(item.price * item.quantity)}
                        </div>
                        {item.quantity > 1 && (
                          <div className="text-xs text-gray-400">{formatPrice(item.price)} each</div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}

              {/* Continue shopping */}
              <Link
                href="/products"
                className="flex items-center gap-2 text-sm font-semibold text-tw-blue hover:text-tw-blue-dark transition-colors"
              >
                <ArrowRight size={16} className="rotate-180" />
                Continue Shopping
              </Link>
            </div>

            {/* Order summary */}
            <div className="space-y-4">
              {/* Coupon */}
              <div className="bg-white rounded-2xl shadow-card p-5">
                <h3 className="font-bold text-tw-navy mb-3 flex items-center gap-2">
                  <Tag size={16} className="text-tw-green" />
                  Coupon Code
                </h3>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={coupon}
                    onChange={(e) => setCoupon(e.target.value.toUpperCase())}
                    placeholder="Enter code"
                    disabled={couponApplied}
                    className="flex-1 px-3 py-2.5 border border-gray-200 rounded-xl text-sm outline-none focus:border-tw-blue transition-colors disabled:bg-gray-50 disabled:text-gray-400"
                  />
                  <button
                    onClick={() => {
                      if (coupon === 'SAVE5') setCouponApplied(true)
                      else alert('Invalid coupon code. Try SAVE5')
                    }}
                    disabled={couponApplied || !coupon}
                    className="btn-green text-sm py-2.5 px-4 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {couponApplied ? '✓' : 'Apply'}
                  </button>
                </div>
                {couponApplied && (
                  <p className="text-xs text-tw-green font-medium mt-2">✓ Coupon SAVE5 applied — 5% off!</p>
                )}
                <p className="text-xs text-gray-400 mt-2">Try: <span className="font-mono font-semibold">SAVE5</span></p>
              </div>

              {/* Summary */}
              <div className="bg-white rounded-2xl shadow-card p-5 space-y-4">
                <h3 className="font-bold text-tw-navy text-lg">Order Summary</h3>

                <div className="space-y-2 text-sm">
                  <div className="flex justify-between text-gray-600">
                    <span>Subtotal ({items.reduce((a, i) => a + i.quantity, 0)} items)</span>
                    <span className="font-medium text-tw-navy">{formatPrice(subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-gray-600">
                    <span>Delivery</span>
                    <span className={`font-medium ${delivery === 0 ? 'text-tw-green' : 'text-tw-navy'}`}>
                      {delivery === 0 ? 'FREE' : formatPrice(delivery)}
                    </span>
                  </div>
                  {discount > 0 && (
                    <div className="flex justify-between text-tw-green">
                      <span>Discount (SAVE5)</span>
                      <span className="font-medium">-{formatPrice(discount)}</span>
                    </div>
                  )}
                </div>

                <div className="border-t border-gray-100 pt-3 flex justify-between items-center">
                  <span className="font-bold text-tw-navy">Total</span>
                  <span className="text-2xl font-black text-tw-navy">{formatPrice(total)}</span>
                </div>

                {delivery === 0 && (
                  <p className="text-xs text-tw-green font-medium text-center">🎉 You qualify for free delivery!</p>
                )}

                <button type="button" disabled className="flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-xl bg-gray-100 py-3 text-sm font-semibold text-gray-400" aria-disabled="true" title="Orders are completed through WhatsApp for now">
                  Checkout unavailable <ArrowRight size={16} />
                </button>

                <button type="button" onClick={() => void orderViaWhatsApp()} disabled={openingWhatsApp} className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-tw-green/30 bg-tw-green/5 py-3 text-sm font-semibold text-tw-green-dark transition-colors hover:bg-tw-green/10 disabled:cursor-wait disabled:opacity-60">
                  <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
                  {openingWhatsApp ? 'Preparing your order…' : 'Order via WhatsApp'}
                </button>
                {orderError && <p role="alert" className="rounded-lg bg-amber-50 p-3 text-xs leading-5 text-amber-800">{orderError}</p>}
                {whatsappOrders.length > 0 && <div className="space-y-2" aria-live="polite">
                  <p className="text-xs font-semibold text-gray-600">Your order details are ready. Continue with each vendor:</p>
                  {whatsappOrders.map((order) => <a key={order.vendorId} href={order.url} target="_blank" rel="noopener noreferrer" onClick={async (event) => { event.preventDefault(); const popup=window.open('about:blank','_blank'); const {data:{user}}=await createClient().auth.getUser(); if(!user){popup?.close();setShowSignInPrompt(true);return} if(popup)popup.location.href=order.url;else window.location.href=order.url }} className="flex w-full items-center justify-center gap-2 rounded-xl bg-tw-green px-3 py-2.5 text-sm font-bold text-white transition-colors hover:bg-tw-green-dark">
                    <MessageCircle size={16} /> Chat with {order.name}
                  </a>)}
                </div>}

                {/* Security note */}
                <div className="flex items-center justify-center gap-2 text-xs text-gray-400">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-3.5 h-3.5"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
                  Confirm availability and payment directly with the vendor
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
    <SignInPromptModal open={showSignInPrompt} returnTo="/cart" onClose={() => setShowSignInPrompt(false)}/>
  </>
}
