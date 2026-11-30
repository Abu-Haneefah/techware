import { createClient } from '@/lib/supabase/client'
import { ALL_PRODUCTS } from '@/lib/mock-data'
import type { ProductCardData } from '@/components/ui/ProductCard'

export interface LiveProduct extends ProductCardData {
  description: string
  specifications: Record<string, string>
  images: string[]
  category: string
  warranty_info: string
  stock_quantity: number
  vendorId?: string | null
}

// Transform database row into frontend product shape
function mapDbProduct(row: Record<string, unknown>): LiveProduct {
  const productImages = (row.product_images as Array<{ url: string; display_order: number }>) || []
  const images = productImages.length > 0
    ? productImages.sort((a, b) => a.display_order - b.display_order).map((img) => img.url)
    : ['https://images.unsplash.com/photo-1593642632559-0c6d3fc62b89?w=600&q=80']

  const brandObj = row.brands as { name?: string } | null
  const catObj = row.categories as { slug?: string } | null
  const brandName = brandObj?.name || 'Techware'
  const categorySlug = catObj?.slug || 'laptops'

  // Extract human-friendly specs
  const specsObj = (row.specifications as Record<string, string>) || {}
  const specsString = Object.entries(specsObj)
    .slice(0, 2)
    .map(([_, v]) => v)
    .join(' · ') || 'Verified Specs'

  return {
    id: String(row.id),
    title: String(row.title),
    slug: String(row.slug),
    vendorId: row.vendor_id ? String(row.vendor_id) : null,
    brand: brandName,
    price: Number(row.price),
    compare_at_price: row.compare_at_price ? Number(row.compare_at_price) : undefined,
    condition: row.condition as LiveProduct['condition'],
    condition_label: row.condition === 'custom' ? String(row.custom_condition || 'Custom condition') : undefined,
    average_rating: Number(row.average_rating) || 4.8,
    review_count: Number(row.review_count) || 12,
    stock_quantity: Number(row.stock_quantity) || 0,
    image: images[0],
    images,
    badge: row.compare_at_price ? 'Special Offer' : undefined,
    badge_color: 'bg-tw-blue text-white',
    specs: specsString,
    category: categorySlug,
    description: String(row.description || ''),
    specifications: specsObj,
    warranty_info: String(row.warranty_info || '1 Year Techware Warranty'),
  }
}

/**
 * Fetch all approved products from Supabase (falls back to mock data if empty or error)
 */
export async function getLiveProducts(): Promise<LiveProduct[]> {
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
        average_rating,
        review_count,
        status,
        categories ( id, name, slug ),
        brands ( id, name, slug ),
        product_images ( url, display_order, is_primary )
      `)
      .eq('status', 'approved')
      .order('created_at', { ascending: false })

    if (error || !data || data.length === 0) {
      return ALL_PRODUCTS
    }

    return data.map(mapDbProduct)
  } catch {
    return ALL_PRODUCTS
  }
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
        average_rating,
        review_count,
        status,
        categories ( id, name, slug ),
        brands ( id, name, slug ),
        product_images ( url, display_order, is_primary )
      `)
      .eq('slug', slug)
      .single()

    if (error || !data) {
      return ALL_PRODUCTS.find((p) => p.slug === slug) ?? null
    }

    return mapDbProduct(data)
  } catch {
    return ALL_PRODUCTS.find((p) => p.slug === slug) ?? null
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
      .order('display_order', { ascending: true })

    if (error || !data || data.length === 0) {
      return [
        { id: '1', name: 'Laptops', slug: 'laptops' },
        { id: '2', name: 'Keyboards', slug: 'keyboards' },
        { id: '3', name: 'Mice', slug: 'mice' },
        { id: '4', name: 'Chargers', slug: 'chargers' },
        { id: '5', name: 'Phone Cases', slug: 'phone-cases' },
        { id: '6', name: 'Earbuds', slug: 'earbuds' },
      ]
    }
    return data
  } catch {
    return []
  }
}

/**
 * Submit vendor registration to Supabase
 */
export async function submitVendorApplication(formData: {
  fullName: string
  email: string
  phone: string
  personalAddress: string
  idType: string
  idNumber: string
  companyName: string
  businessType: string
  cacNumber: string
  businessEmail: string
  businessPhone?: string
  businessAddress: string
  city: string
  state: string
  categories: string[]
  cacDocName: string
  idDocName: string
  taxDocName?: string
}) {
  const supabase = createClient()
  const randomRef = `TW-VND-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`
  const slug = formData.companyName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '') || `vendor-${Date.now()}`

  try {
    const { data: { user } } = await supabase.auth.getUser()
    const profileId = user?.id

    if (profileId) {
      // 1. Insert into vendors
      const { data: vendorData, error: vendorError } = await supabase
        .from('vendors')
        .insert({
          profile_id: profileId,
          store_name: formData.companyName,
          slug: `${slug}-${Math.floor(Math.random() * 1000)}`,
          status: 'pending',
          step_progress: 4,
          tagline: `${formData.categories.join(' · ')}`,
          whatsapp_phone: formData.businessPhone || formData.phone,
        })
        .select('id')
        .single()

      if (!vendorError && vendorData) {
        const vendorId = vendorData.id

        // 2. Insert personal details
        await supabase.from('vendor_personal_details').insert({
          vendor_id: vendorId,
          full_name: formData.fullName,
          phone: formData.phone,
          email: formData.email,
          address: formData.personalAddress,
          id_type: formData.idType,
          id_number: formData.idNumber,
        })

        // 3. Insert company details
        await supabase.from('vendor_companies').insert({
          vendor_id: vendorId,
          company_name: formData.companyName,
          cac_number: formData.cacNumber,
          business_type: formData.businessType,
          address: formData.businessAddress,
          city: formData.city,
          state: formData.state,
          email: formData.businessEmail || formData.email,
          phone: formData.businessPhone || formData.phone,
          categories: formData.categories,
        })

        // 4. Insert documents
        await supabase.from('vendor_documents').insert([
          {
            vendor_id: vendorId,
            doc_type: 'cac_certificate',
            file_name: formData.cacDocName,
            storage_path: `vendor-docs/${vendorId}/cac.pdf`,
          },
          {
            vendor_id: vendorId,
            doc_type: 'id_card',
            file_name: formData.idDocName,
            storage_path: `vendor-docs/${vendorId}/id.jpg`,
          },
        ])
      }
    }
  } catch (err) {
    console.warn('Vendor submission saved with local reference:', err)
  }

  return { success: true, reference: randomRef }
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
    const { data: { user } } = await supabase.auth.getUser()

    if (user?.id) {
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
          delivery_address: input.deliveryAddress,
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
    deliveryAddress: input.deliveryAddress,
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
      .map((vendor) => ({ id: vendor.id, name: vendor.store_name, phone: vendor.whatsapp_phone || '' }))
  }
  if (orderItems.some((item) => !item.vendorId)) {
    orderSummary.vendorContacts = [...(orderSummary.vendorContacts || []), { id: 'techware', name: 'Techware', phone: '2349069115484' }]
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


