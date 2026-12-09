'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import {
  ArrowRight,
  Shield,
  Award,
  Truck,
  User,
  Package,
  Heart,
  LogOut,
  MapPin,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import type { User as SupabaseUser } from '@supabase/supabase-js'
import type { Profile } from '@/types'
import type { PlacedOrderSummary } from '@/lib/supabase-service'
import ProfileQuickEdit from '@/components/account/ProfileQuickEdit'
import TechwareLoader from '@/components/admin/TechwareLoader'
import ConfirmDialog from '@/components/admin/ConfirmDialog'
import AdminToast from '@/components/admin/AdminToast'
import { useAdminToast } from '@/components/admin/useAdminToast'

export default function AccountPage() {
  const { toast, showToast, dismissToast } = useAdminToast()
  const [user, setUser] = useState<SupabaseUser | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [checkingAuth, setCheckingAuth] = useState(true)
  const [loading, setLoading] = useState(false)
  const [profileEditorOpen, setProfileEditorOpen] = useState(false)
  const [confirmLogout, setConfirmLogout] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const [authMessage, setAuthMessage] = useState<{ type: 'error' | 'success'; text: string } | null>(null)
  const [placedOrders, setPlacedOrders] = useState<PlacedOrderSummary[]>([])

  useEffect(() => {
    try {
      const stored = localStorage.getItem('techware_placed_orders')
      if (stored) {
        setPlacedOrders(JSON.parse(stored))
      }
    } catch {
      // Ignore
    }
  }, [])

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    if (params.get('auth_error') === 'google') {
      setAuthMessage({
        type: 'error',
        text: 'Google sign-in could not be completed. Please try again.',
      })
      params.delete('auth_error')
      const query = params.toString()
      window.history.replaceState({}, '', `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`)
    }
  }, [])

  useEffect(() => {
    const supabase = createClient()

    async function checkUser() {
      try {
        const { data: { user } } = await supabase.auth.getUser()
        if (user) {
          setUser(user)
          const { data: prof } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', user.id)
            .single()
          setProfile(prof || null)
        }
      } catch (err) {
        console.error('Error checking user auth:', err)
      } finally {
        setCheckingAuth(false)
      }
    }

    checkUser()

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        setUser(session.user)
      } else {
        setUser(null)
        setProfile(null)
      }
    })

    return () => {
      subscription.unsubscribe()
    }
  }, [])

  const handleGoogleSignIn = async () => {
    setLoading(true)
    setAuthMessage(null)
    try {
      const supabase = createClient()
      const params = new URLSearchParams(window.location.search)
      const requestedNext = params.get('next')
      const nextPath = requestedNext && requestedNext.startsWith('/') && !requestedNext.startsWith('//')
        ? requestedNext
        : '/account'
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`,
        },
      })
      if (error) {
        setAuthMessage({ type: 'error', text: error.message })
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to initialize Google login'
      setAuthMessage({ type: 'error', text: msg })
    } finally {
      setLoading(false)
    }
  }

  const handleSignOut = async () => {
    const supabase = createClient()
    setSigningOut(true)
    const { error } = await supabase.auth.signOut({ scope: 'local' })
    setSigningOut(false)
    if (error) {
      showToast('error', error.message || 'Could not sign out. Please try again.')
      return
    }
    setConfirmLogout(false)
    setUser(null)
    setProfile(null)
  }

  if (checkingAuth) {
    return <TechwareLoader title="Checking your account" message="Preparing your Techware profile…" />
  }

  if (loading) {
    return <TechwareLoader title="Connecting to Google" message="Securely signing you in to Techware…" />
  }

  // --- LOGGED IN USER DASHBOARD ---
  if (user) {
    const displayName = profile?.full_name || user.user_metadata?.full_name || user.email?.split('@')[0] || 'Customer'
    const role = profile?.role || 'customer'

    return (
      <>
      <div className="min-h-screen bg-tw-grey pb-20">
        {/* Header */}
        <div className="bg-gradient-to-r from-tw-navy via-tw-blue to-tw-navy py-12 text-white">
          <div className="container-max mx-auto px-4 md:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 overflow-hidden rounded-2xl bg-white/20 border border-white/30 flex items-center justify-center text-white text-2xl font-black">
                  {profile?.avatar_url ? <img src={profile.avatar_url} alt="" className="h-full w-full object-cover" /> : displayName.charAt(0).toUpperCase()}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h1 className="text-2xl font-black">{displayName}</h1>
                    <span className="px-2.5 py-0.5 rounded-full bg-tw-green text-white text-xs font-bold capitalize">
                      {role}
                    </span>
                  </div>
                  <p className="text-xs text-white/70 mt-0.5">{user.email}</p>
                </div>
              </div>

              <button
                onClick={() => setConfirmLogout(true)}
                className="btn-outline-white py-2 px-4 text-xs inline-flex items-center gap-1.5"
              >
                <LogOut size={14} /> Sign Out
              </button>
            </div>
          </div>
        </div>

        {/* Dashboard Content */}
        <div className="container-max mx-auto px-4 md:px-6 lg:px-8 pt-8">
          <div className="grid md:grid-cols-3 gap-6">
            <div className="bg-white rounded-3xl p-6 shadow-card border border-gray-100 flex flex-col justify-between">
              <div>
                <div className="w-12 h-12 rounded-2xl bg-blue-50 text-tw-blue flex items-center justify-center mb-4">
                  <Package size={22} />
                </div>
                <h3 className="font-bold text-tw-navy text-base mb-1">My Orders</h3>
                <p className="text-xs text-gray-500 mb-4">
                  Track ongoing shipments, view receipts, and request returns.
                </p>
              </div>
              <div className="pt-4 border-t border-gray-100 flex items-center justify-between">
                <span className="text-xs text-gray-400">
                  {placedOrders.length} {placedOrders.length === 1 ? 'Order' : 'Orders'}
                </span>
                <Link href={placedOrders.length > 0 ? '#recent-orders' : '/products'} className="text-xs text-tw-blue font-bold hover:underline inline-flex items-center gap-1">
                  {placedOrders.length > 0 ? 'View Details' : 'Shop Now'} <ArrowRight size={13} />
                </Link>
              </div>
            </div>

            <div className="bg-white rounded-3xl p-6 shadow-card border border-gray-100 flex flex-col justify-between">
              <div>
                <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-500 flex items-center justify-center mb-4">
                  <Heart size={22} />
                </div>
                <h3 className="font-bold text-tw-navy text-base mb-1">Saved Wishlist</h3>
                <p className="text-xs text-gray-500 mb-4">
                  View your favorite laptops and accessories saved for later purchase.
                </p>
              </div>
              <div className="pt-4 border-t border-gray-100 flex items-center justify-between">
                <span className="text-xs text-gray-400">Saved Items</span>
                <Link href="/wishlist" className="text-xs text-tw-blue font-bold hover:underline inline-flex items-center gap-1">
                  View Wishlist <ArrowRight size={13} />
                </Link>
              </div>
            </div>

            <div className="bg-white rounded-3xl p-6 shadow-card border border-gray-100 flex flex-col justify-between">
              <div>
                <div className="w-12 h-12 rounded-2xl bg-green-50 text-tw-green flex items-center justify-center mb-4">
                  <MapPin size={22} />
                </div>
                <h3 className="font-bold text-tw-navy text-base mb-1">Shipping Addresses</h3>
                <p className="text-xs text-gray-500 mb-4">
                  Manage your default shipping address for faster checkout across Nigeria.
                </p>
              </div>
              <div className="pt-4 border-t border-gray-100 flex items-center justify-between">
                <span className="text-xs text-gray-400">Default Address</span>
                <Link href="/checkout" className="text-xs text-tw-blue font-bold hover:underline inline-flex items-center gap-1">
                  Manage <ArrowRight size={13} />
                </Link>
              </div>
            </div>
          </div>

          {/* Recent Orders List */}
          {placedOrders.length > 0 && (
            <div id="recent-orders" className="mt-8 bg-white rounded-3xl p-6 md:p-8 shadow-card border border-gray-100 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-tw-navy flex items-center gap-2">
                  <Package size={18} className="text-tw-blue" /> Recent Orders
                </h2>
                <span className="text-xs text-gray-400 font-medium">
                  {placedOrders.length} order{placedOrders.length > 1 ? 's' : ''} recorded
                </span>
              </div>

              <div className="space-y-4">
                {placedOrders.map((ord) => {
                  const whatsappMsg = encodeURIComponent(
                    `Hi Techware, checking status for order ${ord.orderReference}`
                  )
                  return (
                    <div key={ord.orderReference} className="border border-gray-100 rounded-2xl p-4 md:p-5 bg-gray-50/50 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-gray-100">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-tw-navy text-sm">{ord.orderReference}</span>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-tw-blue uppercase">
                              {ord.status}
                            </span>
                          </div>
                          <p className="text-xs text-gray-400 mt-0.5">
                            Placed on {new Date(ord.createdAt).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' })}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-black text-tw-navy">
                            ₦{(ord.total / 100).toLocaleString('en-NG')}
                          </p>
                          <p className="text-[11px] text-gray-400">{ord.deliveryOption.label}</p>
                        </div>
                      </div>

                      <div className="space-y-2">
                        {ord.items.map((item) => (
                          <div key={item.id} className="flex items-center justify-between text-xs text-gray-600">
                            <span className="truncate max-w-xs">{item.title} (x{item.quantity})</span>
                            <span className="font-semibold text-tw-navy">₦{((item.price * item.quantity) / 100).toLocaleString('en-NG')}</span>
                          </div>
                        ))}
                      </div>

                      <div className="pt-2 flex flex-wrap items-center justify-between gap-3 text-xs">
                        <span className="text-gray-500">
                          Ship to: <strong className="text-tw-navy">{ord.deliveryAddress.city}, {ord.deliveryAddress.state}</strong>
                        </span>
                        <a
                          href={`https://wa.me/2349069115484?text=${whatsappMsg}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-tw-green/10 text-tw-green-dark hover:bg-tw-green/20 rounded-xl font-semibold transition-colors"
                        >
                          Track via WhatsApp →
                        </a>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          <div className="mt-8 bg-white rounded-3xl p-6 md:p-8 shadow-card border border-gray-100">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-tw-navy flex items-center gap-2"><User size={18} className="text-tw-blue" /> Account Overview</h2>
              <button type="button" onClick={() => setProfileEditorOpen(!profileEditorOpen)} className="rounded-lg border border-blue-100 px-3 py-2 text-xs font-bold text-tw-blue hover:bg-blue-50">{profileEditorOpen ? 'Close editor' : 'Edit profile'}</button>
            </div>
            {profileEditorOpen && <ProfileQuickEdit
              userId={user.id}
              initialName={displayName}
              initialEmail={user.email || ''}
              initialPhone={profile?.phone || null}
              initialGender={profile?.gender || null}
              initialAvatarUrl={profile?.avatar_url || null}
              onSaved={(updated) => {
                setProfile((current) => current ? { ...current, ...updated } : current)
                window.dispatchEvent(new CustomEvent('techware:profile-updated', { detail: updated }))
              }}
            />}
            <div className="grid sm:grid-cols-2 md:grid-cols-4 gap-4 text-xs">
              <div className="p-3.5 bg-tw-grey rounded-2xl">
                <span className="text-gray-400 block mb-0.5">Account Email</span>
                <span className="font-bold text-tw-navy break-all">{user.email}</span>
              </div>
              <div className="p-3.5 bg-tw-grey rounded-2xl">
                <span className="text-gray-400 block mb-0.5">Member Since</span>
                <span className="font-bold text-tw-navy">
                  {new Date(user.created_at).toLocaleDateString('en-NG', { month: 'short', year: 'numeric' })}
                </span>
              </div>
              <div className="p-3.5 bg-tw-grey rounded-2xl">
                <span className="text-gray-400 block mb-0.5">Account Role</span>
                <span className="font-bold text-tw-navy capitalize">{role}</span>
              </div>
              <div className="p-3.5 bg-tw-grey rounded-2xl">
                <span className="text-gray-400 block mb-0.5">Security</span>
                <span className="font-bold text-tw-green flex items-center gap-1">
                  <CheckCircle2 size={13} /> Techware Verified
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
      <ConfirmDialog open={confirmLogout} title="Log out of Techware?" message="You’ll be signed out of your account and returned to the marketplace." confirmLabel="Yes, log out" loading={signingOut} onCancel={() => setConfirmLogout(false)} onConfirm={() => void handleSignOut()} />
      <AdminToast toast={toast} onDismiss={dismissToast} />
      </>
    )
  }

  // --- SIGN IN / SIGN UP FORM ---
  return (
    <div className="min-h-screen bg-tw-grey flex">
      <div className="hidden lg:flex lg:w-1/2 bg-hero-gradient relative overflow-hidden flex-col justify-between p-12">
        <div
          className="absolute inset-0 opacity-10"
          style={{
            backgroundImage:
              'linear-gradient(rgba(255,255,255,.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.1) 1px, transparent 1px)',
            backgroundSize: '40px 40px',
          }}
        />
        <div className="absolute -top-32 -right-32 w-96 h-96 rounded-full bg-tw-blue-light/20 blur-3xl" />
        <div className="absolute -bottom-16 -left-16 w-64 h-64 rounded-full bg-tw-green/10 blur-3xl" />

        <div className="relative z-10">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center relative border border-white/30">
              <span className="text-white font-black text-xl leading-none">T</span>
              <div className="absolute bottom-1.5 right-1.5 w-2 h-2 bg-tw-green rounded-full" />
            </div>
            <span className="text-white font-bold text-xl tracking-tight">
              techware<span className="text-tw-green">.</span>
            </span>
          </Link>
        </div>

        <div className="relative z-10 space-y-6">
          <h2 className="text-4xl font-black text-white leading-tight">
            Your trusted tech<br />
            <span className="text-tw-green">marketplace.</span>
          </h2>
          <p className="text-white/70 text-lg max-w-xs">
            Sign in to access your orders, wishlist, and exclusive member deals.
          </p>

          <div className="space-y-3">
            {[
              { icon: Shield, text: 'Genuine products guaranteed' },
              { icon: Award, text: 'Warranty on every purchase' },
              { icon: Truck, text: 'Fast delivery across Nigeria' },
            ].map(({ icon: Icon, text }) => (
              <div key={text} className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-tw-green/20 flex items-center justify-center">
                  <Icon size={15} className="text-tw-green" />
                </div>
                <span className="text-white/80 text-sm">{text}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10">
          <p className="text-white/40 text-sm italic">&quot;See it from every side.&quot;</p>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center px-4 py-6 sm:p-8 md:p-10">
        <div className="w-full max-w-md space-y-6 sm:space-y-8">
          <div className="lg:hidden flex justify-center">
            <Link href="/" className="inline-flex items-center gap-2">
              <div className="w-9 h-9 bg-tw-blue rounded-xl flex items-center justify-center relative">
                <span className="text-white font-black text-lg">T</span>
                <div className="absolute bottom-1 right-1 w-2 h-2 bg-tw-green rounded-full" />
              </div>
              <span className="text-tw-navy font-bold text-lg">
                techware<span className="text-tw-green">.</span>
              </span>
            </Link>
          </div>

          <div className="text-center lg:text-left">
            <h1 className="text-2xl sm:text-3xl font-black text-tw-navy">
              Welcome to Techware
            </h1>
            <p className="text-gray-500 text-sm mt-2">
              Sign in or create your account with Google.
            </p>
          </div>

          {authMessage && (
            <div
              className={`p-4 rounded-2xl flex items-start gap-3 text-xs leading-relaxed ${
                authMessage.type === 'error'
                  ? 'bg-red-50 text-red-700 border border-red-200'
                  : 'bg-green-50 text-green-800 border border-green-200'
              }`}
            >
              {authMessage.type === 'error' ? (
                <AlertCircle size={16} className="text-red-500 flex-shrink-0 mt-0.5" />
              ) : (
                <CheckCircle2 size={16} className="text-tw-green flex-shrink-0 mt-0.5" />
              )}
              <span>{authMessage.text}</span>
            </div>
          )}

          <button
            onClick={handleGoogleSignIn}
            disabled={loading}
            className="w-full min-h-11 sm:h-12 flex items-center justify-center gap-2.5 sm:gap-3 px-3 sm:px-4 border-2 border-gray-200 rounded-xl text-sm font-semibold text-gray-700 hover:border-tw-blue hover:text-tw-navy transition-all duration-150 bg-white hover:shadow-card disabled:opacity-70 disabled:cursor-not-allowed"
          >
            <svg viewBox="0 0 24 24" className="w-5 h-5">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
            </svg>
            Continue with Google
          </button>

          <p className="text-center text-[10px] leading-5 text-gray-400">By continuing, you agree to our <Link href="/terms" className="font-semibold text-tw-blue hover:underline">Terms of Service</Link> and acknowledge our <Link href="/privacy" className="font-semibold text-tw-blue hover:underline">Privacy Policy</Link>.</p>

          <div className="text-center pt-2 border-t border-gray-100">
            <p className="text-xs text-gray-400">
              Want to sell on Techware?{' '}
              <Link href="/vendor/register" className="text-tw-blue font-semibold hover:underline">
                Register as a Vendor
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
