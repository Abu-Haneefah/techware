import { createClient } from '@/lib/supabase/client'
import { normalizeNigerianPhone } from '@/lib/phone'
import type { ProductCardData } from '@/components/ui/ProductCard'

export interface LiveProduct extends ProductCardData {
  description: string
  specifications: Record<string, string>
  images: string[]
  category: string
  warranty_info: string
  pss_available: boolean
  video_url?: string | null
  stock_quantity: number
  vendorId?: string | null
  created_at?: string
}

export interface LiveCollection {
  id: string
  name: string
  slug: string
  description: string | null
  display_order: number
  auto_new_arrivals: boolean
  productIds: string[]
}

export interface LiveVendor {
  id: string
  slug: string
  store_name: string
  tagline: string | null
  description: string | null
  logo_url: string | null
  whatsapp_phone: string | null
  created_at: string
}

// Transform database row into frontend product shape
function mapDbProduct(row: Record<string, unknown>): LiveProduct {
  const productImages = (row.product_images as Array<{ url: string; display_order: number }>) || []
  const images = productImages.length > 0
    ? productImages.sort((a, b) => a.display_order - b.display_order).map((img) => img.url)
    : []

  const brandObj = row.brands as { name?: string } | null
  const catObj = row.categories as { slug?: string } | null
  const brandName = brandObj?.name || '—'
  const categorySlug = catObj?.slug || ''

  // Extract human-friendly specs
  const specsObj = (row.specifications as Record<string, string>) || {}
  const specsString = Object.entries(specsObj)
    .slice(0, 2)
    .map(([_, v]) => v)
    .join(' · ')

  return {
    id: String(row.id),
    title: String(row.title),
    slug: String(row.slug),
    vendorId: row.vendor_id ? String(row.vendor_id) : null,
    created_at: row.created_at ? String(row.created_at) : undefined,
    brand: brandName,
    price: Number(row.price),
    compare_at_price: row.compare_at_price ? Number(row.compare_at_price) : undefined,
    condition: row.condition as LiveProduct['condition'],
    condition_label: row.condition === 'custom' ? String(row.custom_condition || 'Custom condition') : undefined,
    average_rating: Number(row.average_rating) || 0,
    review_count: Number(row.review_count) || 0,
    stock_quantity: Number(row.stock_quantity) || 0,
    image: images[0] || '',
    images,
    badge: row.compare_at_price ? 'Special Offer' : undefined,
    badge_color: 'bg-tw-blue text-white',
    specs: specsString,
    category: categorySlug,
    description: String(row.description || ''),
    specifications: specsObj,
    warranty_info: String(row.warranty_info || 'Warranty information not provided.'),
    pss_available: row.pss_available === true,
    video_url: row.video_url ? String(row.video_url) : null,
  }
}

/**
 * Fetch approved products from Supabase.
 */
let liveProductsRequest: Promise<LiveProduct[]> | null = null

export function getLiveProducts(): Promise<LiveProduct[]> {
  if (liveProductsRequest) return liveProductsRequest
  liveProductsRequest = (async () => {
    try {
      const supabase = createClient()
      const { data, error } = await supabase
        .from('products')
        .select(`
        id,
        vendor_id,
        title,
        slug,
        description,
        specifications,
        price,
        compare_at_price,
        stock_quantity,
        condition,
        custom_condition,
        warranty_info,
        pss_available,
        video_url,
        average_rating,
        review_count,
        status,
        created_at,
        categories ( id, name, slug ),
        brands ( id, name, slug ),
        product_images ( url, display_order, is_primary )
        `)
        .eq('status', 'approved')
        .order('created_at', { ascending: false })

      if (error) throw error
      return (data || []).map(mapDbProduct)
    } catch {
      return []
    }
  })().finally(() => { liveProductsRequest = null })
  return liveProductsRequest
}

/**
 * Fetch single product by slug
 */
export async function getLiveProductBySlug(slug: string): Promise<LiveProduct | null> {
  try {
    const supabase = createClient()
    const { data, error } = await supabase
      .from('products')
      .select(`
        id,
        vendor_id,
        title,
        slug,
        description,
        specifications,
        price,
        compare_at_price,
        stock_quantity,
        condition,
        custom_condition,
        warranty_info,
        pss_available,
        video_url,
        average_rating,
        review_count,
        status,
        created_at,
        categories ( id, name, slug ),
        brands ( id, name, slug ),
        product_images ( url, display_order, is_primary )
      `)
      .eq('slug', slug)
      .eq('status', 'approved')
      .single()

    if (error || !data) return null

    return mapDbProduct(data)
  } catch {
    return null
  }
}

/**
 * Fetch categories from Supabase
 */
export async function getLiveCategories() {
  try {
    const supabase = createClient()
    const { data, error } = await supabase
      .from('categories')
      .select('id, name, slug, description, image_url, display_order')
      .eq('is_active', true)
      .order('display_order', { ascending: true })

    if (error) throw error
    return data || []
  } catch {
    return []
  }
}

/** Fetch visible curated collections and their manually assigned products. */
export async function getLiveCollections(): Promise<LiveCollection[]> {
  try {
    const supabase = createClient()
    const [{ data: collections, error: collectionsError }, { data: assignments, error: assignmentsError }] = await Promise.all([
      supabase.from('collections').select('id, name, slug, description, display_order, auto_new_arrivals').eq('is_active', true).order('display_order', { ascending: true }),
      supabase.from('product_collections').select('collection_id, product_id'),
    ])
    if (collectionsError) throw collectionsError
    if (assignmentsError) throw assignmentsError
    const productIdsByCollection = new Map<string, string[]>()
    for (const assignment of assignments || []) {
      productIdsByCollection.set(assignment.collection_id, [...(productIdsByCollection.get(assignment.collection_id) || []), assignment.product_id])
    }
    return (collections || []).map((collection) => ({ ...collection, productIds: productIdsByCollection.get(collection.id) || [] }))
  } catch {
    return []
  }
}

/** Fetch public, approved vendor storefront details. */
export async function getLiveVendors(): Promise<LiveVendor[]> {
  try {
    const supabase = createClient()
    const { data, error } = await supabase
      .from('vendors')
      .select('id, slug, store_name, tagline, description, logo_url, whatsapp_phone, created_at')
      .eq('status', 'approved')
      .order('store_name', { ascending: true })
    if (error) throw error
    return (data || []) as LiveVendor[]
  } catch {
    return []
  }
}

/**
 * Submit vendor registration to Supabase
 */
export async function submitVendorApplication(formData: {
  firstName: string
  lastName: string
  email: string
  phone: string
  gender: string | null
  companyName: string
  businessType: string
  cacNumber: string
  businessEmail: string
  businessPhone: string
  businessAddress: string
  city: string
  state: string
  categories: string[]
  logoUrl: string
  brandColor: string
  tagline: string
}) {
  const supabase = createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) throw new Error('Sign in to your Techware account before applying as a vendor.')
  const { data: existingVendor, error: existingVendorError } = await supabase.from('vendors').select('id, status, slug').eq('profile_id', user.id).maybeSingle()
  if (existingVendorError) throw new Error(`Could not check your existing application: ${existingVendorError.message}`)
  if (existingVendor && !['pending', 'rejected', 'draft'].includes(existingVendor.status)) {
    throw new Error(`Your vendor application cannot be edited while its status is ${existingVendor.status}.`)
  }

  const slug = formData.companyName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '') || `vendor-${Date.now()}`

  const fullName = `${formData.firstName.trim()} ${formData.lastName.trim()}`
  const { error: profileError } = await supabase.from('profiles').update({
    full_name: fullName,
    phone: normalizeNigerianPhone(formData.phone),
    gender: formData.gender,
  }).eq('id', user.id)
  if (profileError) throw new Error(`Could not update your account profile: ${profileError.message}`)

  const vendorPayload = {
    store_name: formData.companyName.trim(),
    slug: existingVendor?.slug || `${slug}-${Math.floor(1000 + Math.random() * 9000)}`,
    status: 'pending',
    step_progress: 3,
    tagline: formData.tagline.trim() || formData.categories.join(' · '),
    whatsapp_phone: normalizeNigerianPhone(formData.businessPhone),
    logo_url: formData.logoUrl || null,
    brand_color: formData.brandColor,
  }
  const { data: vendor, error: vendorError } = existingVendor
    ? await supabase.from('vendors').update({
      ...vendorPayload,
      rejection_reason: null,
      reviewed_at: null,
      reviewed_by: null,
    }).eq('id', existingVendor.id).select('id').single()
    : await supabase.from('vendors').insert({
      ...vendorPayload,
      profile_id: user.id,
    }).select('id').single()
  if (vendorError || !vendor) throw new Error(vendorError?.message || 'Could not create your vendor application.')

  const vendorId = vendor.id
  const [personalResult, businessResult] = await Promise.all([
    supabase.from('vendor_personal_details').upsert({
      vendor_id: vendorId,
      full_name: fullName,
      phone: normalizeNigerianPhone(formData.phone),
      email: formData.email,
      address: formData.businessAddress?.trim() || `${formData.city}, ${formData.state}`.trim(),
      gender: formData.gender,
      id_type: null,
      id_number: null,
    }, { onConflict: 'vendor_id' }),
    supabase.from('vendor_companies').upsert({
      vendor_id: vendorId,
      company_name: formData.companyName.trim(),
      cac_number: formData.cacNumber.trim() || null,
      business_type: formData.businessType,
      address: formData.businessAddress.trim(),
      city: formData.city.trim(),
      state: formData.state,
      email: formData.businessEmail.trim(),
      phone: normalizeNigerianPhone(formData.businessPhone),
      categories: formData.categories,
    }, { onConflict: 'vendor_id' }),
  ])
  if (personalResult.error || businessResult.error) {
    if (!existingVendor) await supabase.from('vendors').delete().eq('id', vendorId)
    throw new Error(personalResult.error?.message || businessResult.error?.message || 'Could not save vendor business details.')
  }

  return { success: true, vendorId }
}

export interface CreateOrderInput {
  deliveryAddress: {
    firstName: string
    lastName: string
    email: string
    phone: string
    address: string
    city: string
    state: string
    zip?: string
  }
  deliveryOption: {
    id: string
    label: string
    fee: number
  }
  paymentMethod: 'whatsapp'
  items: Array<{
    id: string
    productId: string
    title: string
    specs?: string
    price: number
    quantity: number
    image?: string
    vendorId?: string | null
  }>
  subtotal: number
  deliveryFee: number
  total: number
  notes?: string
}

export interface PlacedOrderSummary {
  orderId: string
  orderReference: string
  createdAt: string
  deliveryAddress: CreateOrderInput['deliveryAddress']
  deliveryOption: CreateOrderInput['deliveryOption']
  paymentMethod: CreateOrderInput['paymentMethod']
  items: CreateOrderInput['items']
  subtotal: number
  deliveryFee: number
  total: number
  status: 'pending' | 'processing' | 'confirmed'
  vendorContacts?: Array<{ id: string; name: string; phone: string }>
}

/**
 * Create an order in Supabase and persist to local storage for instant customer reference
 */
export async function createLiveOrder(input: CreateOrderInput): Promise<{
  success: boolean
  order: PlacedOrderSummary
  savedToSupabase: boolean
  error?: string
}> {
  const supabase = createClient()
  const deliveryAddress = {
    ...input.deliveryAddress,
    phone: normalizeNigerianPhone(input.deliveryAddress.phone),
  }
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) throw new Error('Sign in to your Techware account before placing an order.')
  const orderRef = `TW-${Math.floor(100000 + Math.random() * 900000)}`
  let orderId = `ord-${Date.now()}`
  let savedToSupabase = false
  const isUuid = (str: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(str)
  let orderItems = input.items

  // Older carts may not have captured the vendor id yet. Resolve it from the
  // live catalog so marketplace orders still go to the correct WhatsApp chat.
  const unresolvedIds = orderItems.filter((item) => !item.vendorId && isUuid(item.productId)).map((item) => item.productId)
  if (unresolvedIds.length > 0) {
    try {
      const { data: products } = await supabase.from('products').select('id, vendor_id').in('id', unresolvedIds)
      const vendorsByProduct = new Map((products || []).map((product) => [product.id, product.vendor_id]))
      orderItems = orderItems.map((item) => ({ ...item, vendorId: item.vendorId || vendorsByProduct.get(item.productId) || null }))
    } catch {
      // Keep the cached cart data if the catalog cannot be reached.
    }
  }

  try {
    {
      const { data: orderData, error: orderError } = await supabase
        .from('orders')
        .insert({
          user_id: user.id,
          status: 'pending',
          subtotal: input.subtotal,
          delivery_fee: input.deliveryFee,
          discount: 0,
          total: input.total,
          payment_status: 'pending',
          payment_provider: 'whatsapp',
          payment_reference: orderRef,
          delivery_address: deliveryAddress,
          notes: input.notes || `Delivery: ${input.deliveryOption.label}`,
        })
        .select('id')
        .single()

      if (!orderError && orderData?.id) {
        orderId = orderData.id
        savedToSupabase = true

        // Insert order items
        const orderItemsToInsert = orderItems
          .filter((item) => isUuid(item.productId))
          .map((item) => ({
            order_id: orderId,
            product_id: item.productId,
            vendor_id: item.vendorId || null,
            title_snapshot: item.title,
            unit_price_snapshot: item.price,
            quantity: item.quantity,
            status: 'pending' as const,
          }))

        if (orderItemsToInsert.length > 0) {
          await supabase.from('order_items').insert(orderItemsToInsert)
        }
      }
    }
  } catch (err) {
    console.warn('Supabase order creation skipped (saving locally):', err)
  }

  const orderSummary: PlacedOrderSummary = {
    orderId,
    orderReference: orderRef,
    createdAt: new Date().toISOString(),
    deliveryAddress,
    deliveryOption: input.deliveryOption,
    paymentMethod: input.paymentMethod,
    items: orderItems,
    subtotal: input.subtotal,
    deliveryFee: input.deliveryFee,
    total: input.total,
    status: 'pending',
  }

  const vendorIds = Array.from(new Set(orderItems.map((item) => item.vendorId).filter((id): id is string => Boolean(id))))
  if (vendorIds.length > 0) {
    const { data: vendors } = await supabase
      .from('vendors')
      .select('id, store_name, whatsapp_phone')
      .in('id', vendorIds)
      .eq('status', 'approved')
    orderSummary.vendorContacts = (vendors || [])
      .map((vendor) => ({ id: vendor.id, name: vendor.store_name, phone: normalizeNigerianPhone(vendor.whatsapp_phone || '') }))
  }
  if (orderItems.some((item) => !item.vendorId)) {
    orderSummary.vendorContacts = [...(orderSummary.vendorContacts || []), { id: 'techware', name: 'Techware', phone: normalizeNigerianPhone('09069115484') }]
  }

  // Persist locally for immediate customer access & receipt retention
  try {
    if (typeof window !== 'undefined') {
      const existing = localStorage.getItem('techware_placed_orders')
      const orders = existing ? JSON.parse(existing) : []
      orders.unshift(orderSummary)
      localStorage.setItem('techware_placed_orders', JSON.stringify(orders.slice(0, 20)))
    }
  } catch {
    // Ignore storage write errors
  }

  return {
    success: true,
    order: orderSummary,
    savedToSupabase,
  }
}

/**
 * Log an action to the system logs table.
 * This should be called after important admin actions.
 */
export async function logAction({
  supabase,
  level,
  category,
  message,
  relatedEntityType,
  relatedEntityId,
  ipAddress,
  userAgent,
}: {
  supabase: ReturnType<typeof createClient>
  level: 'debug' | 'info' | 'warning' | 'error' | 'critical'
  category: string
  message: string
  userId?: string
  relatedEntityType?: string
  relatedEntityId?: string
  ipAddress?: string
  userAgent?: string
}) {
  const { error } = await supabase.rpc('log_system_event', {
    p_level: level,
    p_category: category,
    p_message: message,
    p_related_entity_type: relatedEntityType || null,
    p_related_entity_id: relatedEntityId || null,
    p_ip_address: ipAddress || null,
    p_user_agent: userAgent || null,
  })
  if (error) {
    console.warn('Could not write system log:', error.message)
  }
}




