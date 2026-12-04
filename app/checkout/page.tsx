'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  ChevronRight, MapPin, User, Phone, Mail, Truck,
  Shield, CheckCircle, ShoppingBag, ArrowLeft, Loader2, Copy,
  Check, MessageCircle, ExternalLink
} from 'lucide-react'
import { useShop } from '@/context/ShopContext'
import { createLiveOrder, type PlacedOrderSummary } from '@/lib/supabase-service'
import CustomSelect from '@/components/ui/CustomSelect'
import { createClient } from '@/lib/supabase/client'
import SignInPromptModal from '@/components/account/SignInPromptModal'
import MiniSpinner from '@/components/admin/MiniSpinner'

function formatPrice(kobo: number) {
  return '₦' + (kobo / 100).toLocaleString('en-NG')
}

const NIGERIAN_STATES = [
  'Abia','Adamawa','Akwa Ibom','Anambra','Bauchi','Bayelsa','Benue','Borno','Cross River',
  'Delta','Ebonyi','Edo','Ekiti','Enugu','FCT Abuja','Gombe','Imo','Jigawa','Kaduna',
  'Kano','Katsina','Kebbi','Kogi','Kwara','Lagos','Nasarawa','Niger','Ogun','Ondo',
  'Osun','Oyo','Plateau','Rivers','Sokoto','Taraba','Yobe','Zamfara',
]

const DELIVERY_OPTIONS = [
  { id: 'standard', label: 'Standard Delivery', sub: '3–5 business days', price: 250000 },
  { id: 'express', label: 'Express Delivery', sub: '1–2 business days', price: 500000 },
  { id: 'same-day', label: 'Same-Day (Lagos only)', sub: 'Order before 12pm', price: 800000 },
]

export default function CheckoutPage() {
  const { cart, cartSubtotal, clearCart } = useShop()
  const [authState, setAuthState] = useState<'checking' | 'signed_in' | 'signed_out'>('checking')

  useEffect(() => {
    let active = true
    void createClient().auth.getUser().then(({ data }) => { if (active) setAuthState(data.user ? 'signed_in' : 'signed_out') })
    return () => { active = false }
  }, [])

  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [delivery, setDelivery] = useState('standard')
  const payMethod = 'whatsapp' as const
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [copiedRef, setCopiedRef] = useState(false)
  const [placedOrder, setPlacedOrder] = useState<PlacedOrderSummary | null>(null)

  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    state: 'Lagos',
    zip: '',
    notes: '',
  })

  const [formErrors, setFormErrors] = useState<Record<string, string>>({})

  const selectedDelivery = DELIVERY_OPTIONS.find((d) => d.id === delivery) ?? DELIVERY_OPTIONS[0]
  const deliveryFee = selectedDelivery.price
  const total = cartSubtotal + deliveryFee

  const update = (field: string, value: string) => {
    setForm((f) => ({ ...f, [field]: value }))
    if (formErrors[field]) {
      setFormErrors((errs) => {
        const next = { ...errs }
        delete next[field]
        return next
      })
    }
  }

  const validateStep1 = () => {
    const errors: Record<string, string> = {}
    if (!form.firstName.trim()) errors.firstName = 'First name is required'
    if (!form.lastName.trim()) errors.lastName = 'Last name is required'
    if (!form.email.trim() || !form.email.includes('@')) errors.email = 'Valid email is required'
    if (!form.phone.trim() || form.phone.length < 8) errors.phone = 'Valid phone number is required'
    if (!form.address.trim()) errors.address = 'Street address is required'
    if (!form.city.trim()) errors.city = 'City is required'
    if (!form.state.trim()) errors.state = 'Please select a state'

    setFormErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleNextToDelivery = () => {
    if (validateStep1()) {
      setStep(2)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  const handlePlaceOrder = async () => {
    if (cart.length === 0) {
      setErrorMessage('Your cart is empty.')
      return
    }

    setIsSubmitting(true)
    setErrorMessage('')

    try {
      const result = await createLiveOrder({
        deliveryAddress: {
          firstName: form.firstName,
          lastName: form.lastName,
          email: form.email,
          phone: form.phone,
          address: form.address,
          city: form.city,
          state: form.state,
          zip: form.zip,
        },
        deliveryOption: {
          id: selectedDelivery.id,
          label: selectedDelivery.label,
          fee: deliveryFee,
        },
        paymentMethod: payMethod,
        items: cart.map((item) => ({
          id: item.id,
          productId: item.productId,
          title: item.title,
          specs: item.specs,
          price: item.price,
          quantity: item.quantity,
          image: item.image,
          vendorId: item.vendorId,
        })),
        subtotal: cartSubtotal,
        deliveryFee,
        total,
        notes: form.notes,
      })

      if (result.success && result.order) {
        setPlacedOrder(result.order)
        clearCart()
        window.scrollTo({ top: 0, behavior: 'smooth' })
      } else {
        setErrorMessage(result.error || 'Failed to place order. Please try again.')
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'An error occurred while creating your order.'
      setErrorMessage(msg)
    } finally {
      setIsSubmitting(false)
    }
  }

  const copyOrderRef = (refText: string) => {
    navigator.clipboard.writeText(refText)
    setCopiedRef(true)
    setTimeout(() => setCopiedRef(false), 2000)
  }

  // If order was placed, show the rich confirmation screen
  if (placedOrder) {
    const whatsappMsg = encodeURIComponent(
      `Hi Techware! I just placed order ${placedOrder.orderReference} (${formatPrice(placedOrder.total)}). My name is ${placedOrder.deliveryAddress.firstName} ${placedOrder.deliveryAddress.lastName}. Please confirm delivery.`
    )
    const vendorContactIds = new Set(placedOrder.vendorContacts?.map((vendor) => vendor.id) || [])
    const missingVendorContact = placedOrder.items.some((item) => item.vendorId && !vendorContactIds.has(item.vendorId))
    const hasVendorItems = placedOrder.items.some((item) => item.vendorId)
    const whatsappLinks = placedOrder.vendorContacts?.length
      ? placedOrder.vendorContacts.filter((vendor) => vendor.phone).map((vendor) => ({
          name: vendor.name,
          url: `https://wa.me/${vendor.phone.replace(/\D/g, '').replace(/^0/, '234')}?text=${encodeURIComponent(`Hi ${vendor.name}, I placed order ${placedOrder.orderReference}. Items: ${placedOrder.items.filter((item) => vendor.id === 'techware' ? !item.vendorId : item.vendorId === vendor.id).map((item) => `${item.title} x${item.quantity}`).join(', ')}. Please confirm availability, delivery, and your payment details.`)}`,
        }))
      : hasVendorItems ? [] : [{ name: 'Techware', url: `https://wa.me/2349069115484?text=${whatsappMsg}` }]

    return (
      <div className="min-h-screen bg-tw-grey py-12 px-4 md:px-6">
        <div className="max-w-2xl mx-auto space-y-6">
          <div className="bg-white rounded-3xl shadow-card p-6 md:p-10 text-center space-y-5 border border-gray-100">
            <div className="w-20 h-20 rounded-full bg-tw-green/10 text-tw-green flex items-center justify-center mx-auto ring-8 ring-tw-green/5">
              <CheckCircle size={44} className="stroke-[2.5]" />
            </div>

            <div>
              <span className="text-xs font-bold tracking-wider text-tw-green uppercase bg-tw-green/10 px-3 py-1 rounded-full">
                Order Placed
              </span>
              <h1 className="text-2xl md:text-3xl font-black text-tw-navy mt-3">
                Thank You for Your Order!
              </h1>
              <p className="text-sm text-gray-500 mt-1 max-w-md mx-auto">
                Your order is saved. Continue to WhatsApp to confirm availability, delivery, and payment directly with the vendor.
              </p>
            </div>

            {/* Order Reference Box */}
            <div className="bg-gray-50 border border-gray-200/80 rounded-2xl p-4 flex items-center justify-between max-w-md mx-auto">
              <div className="text-left">
                <p className="text-xs text-gray-400 font-semibold uppercase tracking-wider">Order Reference</p>
                <p className="text-lg font-black text-tw-navy font-mono">{placedOrder.orderReference}</p>
              </div>
              <button
                onClick={() => copyOrderRef(placedOrder.orderReference)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-gray-200 bg-white text-xs font-semibold text-tw-navy hover:bg-gray-50 transition-colors"
              >
                {copiedRef ? <><Check size={14} className="text-tw-green" /> Copied</> : <><Copy size={14} /> Copy</>}
              </button>
            </div>

            {/* Receipt Summary */}
            <div className="text-left border-t border-gray-100 pt-6 space-y-4">
              <h3 className="font-bold text-tw-navy text-sm">Order Summary ({placedOrder.items.length} item{placedOrder.items.length > 1 ? 's' : ''})</h3>
              <div className="space-y-3">
                {placedOrder.items.map((item) => (
                  <div key={item.id} className="flex items-center justify-between text-sm py-1 border-b border-gray-50">
                    <div className="flex items-center gap-3">
                      {item.image && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={item.image} alt={item.title} className="w-10 h-10 rounded-lg object-cover bg-gray-50 flex-shrink-0" />
                      )}
                      <div>
                        <p className="font-semibold text-tw-navy leading-tight">{item.title}</p>
                        <p className="text-xs text-gray-400">Qty: {item.quantity}</p>
                      </div>
                    </div>
                    <span className="font-bold text-tw-navy">{formatPrice(item.price * item.quantity)}</span>
                  </div>
                ))}
              </div>

              <div className="space-y-1.5 pt-2 text-sm">
                <div className="flex justify-between text-gray-500">
                  <span>Subtotal</span>
                  <span>{formatPrice(placedOrder.subtotal)}</span>
                </div>
                <div className="flex justify-between text-gray-500">
                  <span>Delivery ({placedOrder.deliveryOption.label})</span>
                  <span>{formatPrice(placedOrder.deliveryFee)}</span>
                </div>
                <div className="flex justify-between font-black text-tw-navy text-base pt-2 border-t border-gray-100">
                  <span>Order Total</span>
                  <span>{formatPrice(placedOrder.total)}</span>
                </div>
              </div>
            </div>

            {/* Delivery address & method info */}
            <div className="text-left bg-blue-50/60 border border-blue-100/80 rounded-2xl p-4 text-xs text-tw-navy space-y-1.5">
              <p className="font-bold text-sm text-tw-blue flex items-center gap-1.5">
                <Truck size={16} /> Delivery Address
              </p>
              <p className="font-medium text-gray-700">
                {placedOrder.deliveryAddress.firstName} {placedOrder.deliveryAddress.lastName} ({placedOrder.deliveryAddress.phone})
              </p>
              <p className="text-gray-600">
                {placedOrder.deliveryAddress.address}, {placedOrder.deliveryAddress.city}, {placedOrder.deliveryAddress.state}
              </p>
              <p className="text-gray-400 pt-1">
                Estimated Delivery: <strong className="text-tw-navy">{placedOrder.deliveryOption.label}</strong>
              </p>
            </div>

            {/* Action buttons */}
            <div className="space-y-3 pt-2">
              {missingVendorContact && <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-800">At least one vendor has not provided a WhatsApp number. Contact Techware support before sending payment for that item.</p>}
              {whatsappLinks.length === 0 && <a href={`https://wa.me/2349069115484?text=${whatsappMsg}`} target="_blank" rel="noopener noreferrer" className="block rounded-xl border border-amber-200 bg-amber-50 p-3 text-center text-xs font-semibold text-amber-800">Ask Techware support for the vendor&apos;s WhatsApp contact</a>}
              {whatsappLinks.map(({ name, url }) => (
                <a
                  key={name}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-3.5 px-6 rounded-2xl bg-tw-green hover:bg-tw-green-dark text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm transition-all"
                >
                  <MessageCircle size={18} /> Chat with {name} to pay <ExternalLink size={14} />
                </a>
              ))}

              <div className="flex gap-3">
                <Link
                  href="/products"
                  className="btn-outline flex-1 py-3 text-sm justify-center rounded-2xl"
                >
                  Continue Shopping
                </Link>
                <Link
                  href="/account"
                  className="btn-primary flex-1 py-3 text-sm justify-center rounded-2xl"
                >
                  View in My Account
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // Empty cart fallback
  if (cart.length === 0) {
    return (
      <div className="min-h-screen bg-tw-grey py-16 px-4">
        <div className="max-w-md mx-auto text-center bg-white rounded-3xl shadow-card p-8 md:p-10 space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-blue-50 text-tw-blue flex items-center justify-center mx-auto">
            <ShoppingBag size={32} />
          </div>
          <h1 className="text-xl font-bold text-tw-navy">Your Cart is Empty</h1>
          <p className="text-sm text-gray-500">
            You don&apos;t have any items in your cart to checkout yet. Browse our laptops and tech accessories!
          </p>
          <div className="pt-2">
            <Link href="/products" className="btn-primary w-full justify-center">
              Explore Products
            </Link>
          </div>
        </div>
      </div>
    )
  }

  const StepDot = ({ num, label }: { num: number; label: string }) => (
    <div className={`flex items-center gap-2 ${step >= num ? 'text-tw-blue' : 'text-gray-400'}`}>
      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold border-2 transition-all duration-300 ${
        step > num ? 'bg-tw-green border-tw-green text-white' :
        step === num ? 'bg-tw-blue border-tw-blue text-white' :
        'border-gray-300 text-gray-400'
      }`}>
        {step > num ? <CheckCircle size={16} /> : num}
      </div>
      <span className={`text-sm font-semibold hidden sm:block ${step >= num ? 'text-tw-navy' : 'text-gray-400'}`}>{label}</span>
    </div>
  )

  if (authState === 'checking') return <main className="grid min-h-[70vh] place-items-center bg-tw-grey"><MiniSpinner size={26} className="text-tw-blue"/></main>
  if (authState === 'signed_out') return <main className="min-h-[70vh] bg-tw-grey"><SignInPromptModal open returnTo="/checkout" onClose={() => { window.location.href = '/' }}/></main>

  return (
    <div className="min-h-screen bg-tw-grey">
      {/* Breadcrumb */}
      <div className="bg-white border-b border-gray-100">
        <div className="container-max mx-auto px-4 md:px-6 lg:px-8 py-3">
          <nav className="flex items-center gap-2 text-sm text-gray-500">
            <Link href="/" className="hover:text-tw-blue transition-colors">Home</Link>
            <ChevronRight size={14} />
            <Link href="/cart" className="hover:text-tw-blue transition-colors">Cart</Link>
            <ChevronRight size={14} />
            <span className="text-tw-navy font-medium">Checkout</span>
          </nav>
        </div>
      </div>

      {/* Step indicator */}
      <div className="bg-white border-b border-gray-100">
        <div className="container-max mx-auto px-4 md:px-6 lg:px-8 py-4">
          <div className="flex items-center gap-3 md:gap-6">
            <StepDot num={1} label="Delivery Info" />
            <div className={`flex-1 h-0.5 max-w-16 rounded transition-colors duration-300 ${step >= 2 ? 'bg-tw-blue' : 'bg-gray-200'}`} />
            <StepDot num={2} label="Delivery Method" />
            <div className={`flex-1 h-0.5 max-w-16 rounded transition-colors duration-300 ${step >= 3 ? 'bg-tw-blue' : 'bg-gray-200'}`} />
            <StepDot num={3} label="Payment" />
          </div>
        </div>
      </div>

      <div className="container-max mx-auto px-4 md:px-6 lg:px-8 py-8">
        {errorMessage && (
          <div className="mb-6 p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-sm font-medium">
            {errorMessage}
          </div>
        )}

        <div className="grid lg:grid-cols-3 gap-6">

          {/* Main form steps */}
          <div className="lg:col-span-2 space-y-5">

            {/* Step 1: Delivery Info */}
            {step === 1 && (
              <div className="bg-white rounded-2xl shadow-card p-6 md:p-8 space-y-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-black text-tw-navy flex items-center gap-2">
                    <MapPin size={20} className="text-tw-blue" /> Delivery Information
                  </h2>
                  <span className="text-xs text-gray-400 font-medium">Step 1 of 3</span>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  {[
                    { label: 'First Name', field: 'firstName', icon: User, placeholder: 'Chukwuemeka', type: 'text' },
                    { label: 'Last Name', field: 'lastName', icon: User, placeholder: 'Okafor', type: 'text' },
                    { label: 'Email Address', field: 'email', icon: Mail, placeholder: 'you@example.com', type: 'email' },
                    { label: 'Phone Number', field: 'phone', icon: Phone, placeholder: '08012345678', type: 'tel' },
                  ].map(({ label, field, icon: Icon, placeholder, type }) => (
                    <div key={field}>
                      <label className="block text-sm font-semibold text-tw-navy mb-1.5">{label} *</label>
                      <div className="relative">
                        <Icon size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                        <input
                          type={type}
                          value={form[field as keyof typeof form]}
                          onChange={(e) => update(field, e.target.value)}
                          placeholder={placeholder}
                          className={`w-full pl-9 pr-4 py-2.5 border rounded-xl text-sm outline-none transition-all ${
                            formErrors[field]
                              ? 'border-red-400 ring-2 ring-red-100'
                              : 'border-gray-200 focus:border-tw-blue focus:ring-2 focus:ring-tw-blue/10'
                          }`}
                        />
                      </div>
                      {formErrors[field] && (
                        <p className="text-xs text-red-500 mt-1">{formErrors[field]}</p>
                      )}
                    </div>
                  ))}
                </div>

                <div>
                  <label className="block text-sm font-semibold text-tw-navy mb-1.5">Street Address *</label>
                  <input
                    type="text"
                    value={form.address}
                    onChange={(e) => update('address', e.target.value)}
                    placeholder="e.g. 15 Admiralty Way, Lekki Phase 1"
                    className={`w-full px-4 py-2.5 border rounded-xl text-sm outline-none transition-all ${
                      formErrors.address
                        ? 'border-red-400 ring-2 ring-red-100'
                        : 'border-gray-200 focus:border-tw-blue focus:ring-2 focus:ring-tw-blue/10'
                    }`}
                  />
                  {formErrors.address && (
                    <p className="text-xs text-red-500 mt-1">{formErrors.address}</p>
                  )}
                </div>

                <div className="grid sm:grid-cols-3 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-sm font-semibold text-tw-navy mb-1.5">City / Town *</label>
                    <input
                      type="text"
                      value={form.city}
                      onChange={(e) => update('city', e.target.value)}
                      placeholder="e.g. Ikeja, Lagos"
                      className={`w-full px-4 py-2.5 border rounded-xl text-sm outline-none transition-all ${
                        formErrors.city
                          ? 'border-red-400 ring-2 ring-red-100'
                          : 'border-gray-200 focus:border-tw-blue focus:ring-2 focus:ring-tw-blue/10'
                      }`}
                    />
                    {formErrors.city && (
                      <p className="text-xs text-red-500 mt-1">{formErrors.city}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-tw-navy mb-1.5">State *</label>
                    <CustomSelect ariaLabel="Delivery state" value={form.state} onValueChange={(value) => update('state', value)} triggerClassName="rounded-xl border-gray-200 px-4 py-2.5" options={NIGERIAN_STATES.map((state) => ({ value: state, label: state }))} />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-tw-navy mb-1.5">Order Notes (Optional)</label>
                  <textarea
                    rows={2}
                    value={form.notes}
                    onChange={(e) => update('notes', e.target.value)}
                    placeholder="Specific delivery instructions, gate code, landmarks..."
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm outline-none focus:border-tw-blue focus:ring-2 focus:ring-tw-blue/10 transition-all resize-none"
                  />
                </div>

                <button onClick={handleNextToDelivery} className="btn-primary w-full py-3.5 justify-center">
                  Continue to Delivery <ChevronRight size={18} />
                </button>
              </div>
            )}

            {/* Step 2: Delivery Method */}
            {step === 2 && (
              <div className="bg-white rounded-2xl shadow-card p-6 md:p-8 space-y-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-black text-tw-navy flex items-center gap-2">
                    <Truck size={20} className="text-tw-blue" /> Delivery Method
                  </h2>
                  <span className="text-xs text-gray-400 font-medium">Step 2 of 3</span>
                </div>

                <div className="space-y-3">
                  {DELIVERY_OPTIONS.map(({ id, label, sub, price }) => (
                    <label
                      key={id}
                      className={`flex items-center justify-between p-4 rounded-xl border-2 cursor-pointer transition-all duration-150 ${
                        delivery === id
                          ? 'border-tw-blue bg-blue-50'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <input
                          type="radio"
                          name="delivery"
                          value={id}
                          checked={delivery === id}
                          onChange={() => setDelivery(id)}
                          className="text-tw-blue"
                        />
                        <div>
                          <p className="font-semibold text-sm text-tw-navy">{label}</p>
                          <p className="text-xs text-gray-500">{sub}</p>
                        </div>
                      </div>
                      <span className={`text-sm font-bold ${delivery === id ? 'text-tw-blue' : 'text-tw-navy'}`}>
                        {price === 0 ? 'FREE' : formatPrice(price)}
                      </span>
                    </label>
                  ))}
                </div>

                <div className="flex gap-3">
                  <button onClick={() => setStep(1)} className="btn-outline flex-1 py-3 justify-center">
                    <ArrowLeft size={16} /> Back
                  </button>
                  <button onClick={() => setStep(3)} className="btn-primary flex-1 py-3 justify-center">
                    Continue to Payment <ChevronRight size={18} />
                  </button>
                </div>
              </div>
            )}

            {/* Step 3: Payment */}
            {step === 3 && (
              <div className="bg-white rounded-2xl shadow-card p-6 md:p-8 space-y-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-black text-tw-navy flex items-center gap-2">
                    <MessageCircle size={20} className="text-tw-green" /> Payment Method
                  </h2>
                  <span className="text-xs text-gray-400 font-medium">Step 3 of 3</span>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center gap-3 p-4 rounded-xl border-2 border-tw-green bg-emerald-50">
                    <MessageCircle size={20} className="text-tw-green" />
                    <div>
                      <p className="font-semibold text-sm text-tw-navy">Pay directly with the vendor on WhatsApp</p>
                      <p className="text-xs text-gray-500">Place your order, then continue in the vendor&apos;s chat to confirm and pay.</p>
                    </div>
                  </div>
                </div>

                {payMethod === 'whatsapp' && (
                  <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-100 space-y-2">
                    <p className="text-sm font-semibold text-tw-navy flex items-center gap-1.5">
                      <MessageCircle size={16} className="text-tw-green" /> Direct WhatsApp Assistance
                    </p>
                    <p className="text-xs text-gray-600">
                      Your itemized order opens in the vendor&apos;s WhatsApp chat so you can confirm availability, delivery and payment directly.
                    </p>
                  </div>
                )}

                <div className="flex gap-3">
                  <button onClick={() => setStep(2)} className="btn-outline flex-1 py-3 justify-center">
                    <ArrowLeft size={16} /> Back
                  </button>
                  <button
                    onClick={handlePlaceOrder}
                    disabled={isSubmitting}
                    className="btn-primary flex-1 py-3.5 justify-center flex items-center gap-2"
                  >
                    {isSubmitting ? (
                      <><Loader2 size={18} className="animate-spin" /> Placing Order...</>
                    ) : (
                      <>Place Order — {formatPrice(total)}</>
                    )}
                  </button>
                </div>

                <div className="flex items-center justify-center gap-2 text-xs text-gray-400">
                  <Shield size={14} /> Your order is backed by Techware Buyer Protection & 7-Day Return Guarantee
                </div>
              </div>
            )}
          </div>

          {/* Order summary sidebar */}
          <div className="space-y-4">
            <div className="bg-white rounded-2xl shadow-card p-5 space-y-4 lg:sticky lg:top-24">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-tw-navy">Order Summary</h3>
                <span className="text-xs text-gray-400 font-semibold">{cart.length} item{cart.length > 1 ? 's' : ''}</span>
              </div>

              {/* Items from live cart */}
              <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                {cart.map((item) => (
                  <div key={item.id} className="flex gap-3 items-start py-1">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={item.image} alt={item.title} className="w-12 h-12 rounded-xl object-cover bg-gray-50 flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-tw-navy leading-tight line-clamp-2">{item.title}</p>
                      {item.specs && <p className="text-xs text-gray-400">{item.specs}</p>}
                      <p className="text-xs text-gray-500 mt-0.5">Qty: {item.quantity}</p>
                    </div>
                    <p className="text-xs font-bold text-tw-navy flex-shrink-0">{formatPrice(item.price * item.quantity)}</p>
                  </div>
                ))}
              </div>

              <div className="border-t border-gray-100 pt-4 space-y-2 text-sm">
                <div className="flex justify-between text-gray-600">
                  <span>Subtotal</span><span className="font-medium">{formatPrice(cartSubtotal)}</span>
                </div>
                <div className="flex justify-between text-gray-600">
                  <span>Delivery ({selectedDelivery.label})</span>
                  <span className={`font-medium ${deliveryFee === 0 ? 'text-tw-green' : ''}`}>
                    {deliveryFee === 0 ? 'FREE' : formatPrice(deliveryFee)}
                  </span>
                </div>
                <div className="flex justify-between font-black text-tw-navy text-base pt-2 border-t border-gray-100">
                  <span>Total</span><span>{formatPrice(total)}</span>
                </div>
              </div>

              {/* Trust badges */}
              <div className="text-xs text-gray-400 text-center pt-2 border-t border-gray-100 space-y-1">
                <p className="flex items-center justify-center gap-1"><Shield size={12} className="text-tw-green" /> Secure checkout</p>
                <p>Genuine products · Fast delivery · 7-day returns</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
