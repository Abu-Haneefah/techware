'use client'

import React, { createContext, useContext, useEffect, useState, useMemo, useRef } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { ProductCardData } from '@/components/ui/ProductCard'

export interface CartItem {
  id: string
  productId: string
  title: string
  brand: string
  specs?: string
  price: number
  compare_at_price?: number | null
  quantity: number
  stock: number
  image: string
  slug: string
  vendorId?: string | null
}

interface ShopContextType {
  cart: CartItem[]
  wishlist: string[]
  cartCount: number
  wishlistCount: number
  cartSubtotal: number
  addToCart: (product: ProductCardData, quantity?: number) => void
  removeFromCart: (productId: string) => void
  updateQuantity: (productId: string, quantity: number) => void
  clearCart: () => void
  toggleWishlist: (productId: string) => void
  isInWishlist: (productId: string) => boolean
}

const ShopContext = createContext<ShopContextType | undefined>(undefined)

const CART_STORAGE_KEY = 'techware_cart_v1'
const WISHLIST_STORAGE_KEY = 'techware_wishlist_v1'

export function ShopProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>([])
  const [wishlist, setWishlist] = useState<string[]>([])
  const [isLoaded, setIsLoaded] = useState(false)
  const wishlistRef = useRef(wishlist)
  const userIdRef = useRef<string | null>(null)
  const pendingWishlistRef = useRef(new Set<string>())

  useEffect(() => { wishlistRef.current = wishlist }, [wishlist])

  // 1. Initial Load from LocalStorage
  useEffect(() => {
    try {
      const savedCart = localStorage.getItem(CART_STORAGE_KEY)
      if (savedCart) {
        setCart(JSON.parse(savedCart))
      }
      const savedWishlist = localStorage.getItem(WISHLIST_STORAGE_KEY)
      if (savedWishlist) {
        setWishlist(JSON.parse(savedWishlist))
      }
    } catch {
      // Ignore storage read errors
    } finally {
      setIsLoaded(true)
    }
  }, [])

  // 2. Persist to LocalStorage whenever cart or wishlist updates
  useEffect(() => {
    if (!isLoaded) return
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart))
    } catch {
      // Ignore storage write errors
    }
  }, [cart, isLoaded])

  useEffect(() => {
    if (!isLoaded) return
    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlist))
    } catch {
      // Ignore storage write errors
    }
  }, [wishlist, isLoaded])

  // 3. Merge guest saves into the signed-in user's database wishlist.
  useEffect(() => {
    const supabase = createClient()
    let active = true

    async function syncUserWishlist(userId: string) {
      userIdRef.current = userId
      const guestIds = wishlistRef.current
      if (guestIds.length) {
        await supabase.from('wishlist_items').upsert(
          guestIds.map((product_id) => ({ user_id: userId, product_id })),
          { onConflict: 'user_id,product_id', ignoreDuplicates: true },
        )
      }
      const { data, error } = await supabase.from('wishlist_items').select('product_id').eq('user_id', userId)
      if (active && !error) {
        const ids = (data || []).map((row: { product_id: string }) => row.product_id)
        wishlistRef.current = ids
        setWishlist(ids)
      }
    }

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (session?.user) {
        const userId = session.user.id
        window.setTimeout(() => { void syncUserWishlist(userId) }, 0)
      } else if (event === 'SIGNED_OUT') {
        userIdRef.current = null
        wishlistRef.current = []
        setWishlist([])
      }
    })
    void supabase.auth.getSession().then(({ data }) => {
      if (data.session?.user) void syncUserWishlist(data.session.user.id)
    })
    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [isLoaded])

  const addToCart = (product: ProductCardData, quantity = 1) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.productId === product.id)
      if (existing) {
        return prev.map((item) =>
          item.productId === product.id
            ? { ...item, quantity: Math.min(item.stock, item.quantity + quantity) }
            : item
        )
      }
      return [
        ...prev,
        {
          id: `cart-${product.id}`,
          productId: product.id,
          title: product.title,
          brand: product.brand,
          specs: product.specs,
          price: product.price,
          compare_at_price: product.compare_at_price,
          quantity: Math.max(1, quantity),
          stock: product.stock_quantity || 10,
          image: product.image,
          slug: product.slug,
          vendorId: product.vendorId,
        },
      ]
    })
  }

  const removeFromCart = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.productId !== productId))
  }

  const updateQuantity = (productId: string, quantity: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.productId === productId) {
            const newQty = Math.max(1, Math.min(item.stock, quantity))
            return { ...item, quantity: newQty }
          }
          return item
        })
        .filter((item) => item.quantity > 0)
    )
  }

  const clearCart = () => {
    setCart([])
  }

  const toggleWishlist = (productId: string) => {
    if (pendingWishlistRef.current.has(productId)) return
    const previous = wishlistRef.current
    const exists = previous.includes(productId)
    const next = exists ? previous.filter((id) => id !== productId) : [...previous, productId]
    wishlistRef.current = next
    setWishlist(next)

    const userId = userIdRef.current
    if (!userId) return
    pendingWishlistRef.current.add(productId)
    const supabase = createClient()
    void (async () => {
      const result = exists
        ? await supabase.from('wishlist_items').delete().eq('user_id', userId).eq('product_id', productId)
        : await supabase.from('wishlist_items').upsert({ user_id: userId, product_id: productId }, { onConflict: 'user_id,product_id', ignoreDuplicates: true })
      pendingWishlistRef.current.delete(productId)
      if (!result.error || userIdRef.current !== userId) return
      wishlistRef.current = previous
      setWishlist(previous)
      console.error('Could not sync wishlist item:', result.error.message)
    })()
  }

  const isInWishlist = (productId: string) => {
    return wishlist.includes(productId)
  }

  const cartCount = useMemo(() => {
    return cart.reduce((total, item) => total + item.quantity, 0)
  }, [cart])

  const wishlistCount = useMemo(() => {
    return wishlist.length
  }, [wishlist])

  const cartSubtotal = useMemo(() => {
    return cart.reduce((total, item) => total + item.price * item.quantity, 0)
  }, [cart])

  return (
    <ShopContext.Provider
      value={{
        cart,
        wishlist,
        cartCount,
        wishlistCount,
        cartSubtotal,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        toggleWishlist,
        isInWishlist,
      }}
    >
      {children}
    </ShopContext.Provider>
  )
}

export function useShop() {
  const context = useContext(ShopContext)
  if (!context) {
    throw new Error('useShop must be used within a ShopProvider')
  }
  return context
}
