-- ==============================================================================
-- TECHWARE: COMPLETE SUPABASE POSTGRESQL SCHEMA & RLS
-- ==============================================================================

-- 1. EXTENSIONS
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- 2. ENUMS
DO $$ BEGIN
  CREATE TYPE public.user_role AS ENUM ('customer', 'vendor', 'super_admin');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.vendor_status AS ENUM ('draft', 'pending', 'approved', 'rejected', 'suspended');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.vendor_doc_type AS ENUM ('cac_certificate', 'license', 'id_card', 'proof_of_address', 'other');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.product_condition AS ENUM ('new', 'open_box', 'refurbished', 'custom');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.product_status AS ENUM ('draft', 'pending', 'approved', 'rejected', 'archived');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.order_status AS ENUM ('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'returned');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.payment_status AS ENUM ('pending', 'paid', 'failed', 'refunded');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.return_status AS ENUM ('requested', 'approved', 'rejected', 'received', 'refunded');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 3. PROFILES & ADDRESSES
CREATE TABLE IF NOT EXISTS public.profiles (
  id          UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name   TEXT,
  email       TEXT NOT NULL UNIQUE,
  avatar_url  TEXT,
  phone       TEXT,
  gender      TEXT CHECK (gender IS NULL OR gender IN ('female', 'male', 'non_binary', 'prefer_not_to_say')),
  role        public.user_role NOT NULL DEFAULT 'customer',
  is_active   BOOLEAN NOT NULL DEFAULT true,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.addresses (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  label       TEXT DEFAULT 'Home',
  recipient   TEXT NOT NULL,
  phone       TEXT NOT NULL,
  street      TEXT NOT NULL,
  city        TEXT NOT NULL,
  state       TEXT NOT NULL,
  country     TEXT NOT NULL DEFAULT 'Nigeria',
  is_default  BOOLEAN NOT NULL DEFAULT false,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. VENDORS & MULTI-STEP REGISTRATION
CREATE TABLE IF NOT EXISTS public.vendors (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id        UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  store_name        TEXT NOT NULL,
  whatsapp_phone    TEXT,
  slug              TEXT NOT NULL UNIQUE,
  tagline           TEXT,
  description       TEXT,
  logo_url          TEXT,
  banner_url        TEXT,
  status            public.vendor_status NOT NULL DEFAULT 'pending',
  rejection_reason  TEXT,
  step_progress     INT NOT NULL DEFAULT 1 CHECK (step_progress BETWEEN 1 AND 4),
  reviewed_by       UUID REFERENCES public.profiles(id),
  reviewed_at       TIMESTAMPTZ,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.site_settings (
  id SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  support_email TEXT NOT NULL DEFAULT 'techware9ja@gmail.com',
  support_whatsapp TEXT NOT NULL DEFAULT '+2349069115484',
  announcement_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  announcement_text TEXT NOT NULL DEFAULT 'Free delivery on orders over ₦250,000',
  low_stock_threshold INTEGER NOT NULL DEFAULT 5 CHECK (low_stock_threshold BETWEEN 1 AND 100),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL
);
INSERT INTO public.site_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.vendor_personal_details (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_id     UUID NOT NULL UNIQUE REFERENCES public.vendors(id) ON DELETE CASCADE,
  full_name     TEXT NOT NULL,
  phone         TEXT NOT NULL,
  email         TEXT NOT NULL,
  address       TEXT NOT NULL,
  id_type       TEXT NOT NULL,
  id_number     TEXT NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.vendor_companies (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_id     UUID NOT NULL UNIQUE REFERENCES public.vendors(id) ON DELETE CASCADE,
  company_name  TEXT NOT NULL,
  cac_number    TEXT,
  business_type TEXT NOT NULL,
  address       TEXT NOT NULL,
  city          TEXT NOT NULL,
  state         TEXT NOT NULL,
  phone         TEXT,
  email         TEXT,
  website       TEXT,
  categories    TEXT[] DEFAULT '{}',
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.vendor_documents (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_id     UUID NOT NULL REFERENCES public.vendors(id) ON DELETE CASCADE,
  doc_type      public.vendor_doc_type NOT NULL,
  storage_path  TEXT NOT NULL,
  file_name     TEXT NOT NULL,
  is_verified   BOOLEAN NOT NULL DEFAULT false,
  uploaded_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. CATALOG (CATEGORIES, BRANDS, PRODUCTS)
CREATE TABLE IF NOT EXISTS public.categories (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name          TEXT NOT NULL,
  slug          TEXT NOT NULL UNIQUE,
  description   TEXT,
  image_url     TEXT,
  parent_id     UUID REFERENCES public.categories(id),
  display_order INT NOT NULL DEFAULT 0,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.brands (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name          TEXT NOT NULL,
  slug          TEXT NOT NULL UNIQUE,
  logo_url      TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.products (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_id         UUID REFERENCES public.vendors(id) ON DELETE SET NULL,
  category_id       UUID NOT NULL REFERENCES public.categories(id),
  brand_id          UUID REFERENCES public.brands(id),
  title             TEXT NOT NULL,
  slug              TEXT NOT NULL UNIQUE,
  description       TEXT NOT NULL DEFAULT '',
  specifications    JSONB DEFAULT '{}'::jsonb,
  price             BIGINT NOT NULL CHECK (price >= 0), -- Stored in integer kobo (1 NGN = 100 kobo)
  compare_at_price  BIGINT CHECK (compare_at_price >= 0),
  stock_quantity    INT NOT NULL DEFAULT 0 CHECK (stock_quantity >= 0),
  condition         TEXT NOT NULL DEFAULT 'new' CHECK (condition IN ('new', 'open_box', 'refurbished', 'custom')),
  custom_condition  TEXT,
  warranty_info     TEXT,
  pss_available     BOOLEAN NOT NULL DEFAULT false,
  admin_review_email_sent_at TIMESTAMPTZ,
  status            public.product_status NOT NULL DEFAULT 'draft',
  rejection_reason  TEXT,
  model_3d_path     TEXT,
  average_rating    NUMERIC(3,2) NOT NULL DEFAULT 0.00,
  review_count      INT NOT NULL DEFAULT 0,
  approved_by       UUID REFERENCES public.profiles(id),
  approved_at       TIMESTAMPTZ,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT products_custom_condition_check CHECK (
    (condition = 'custom' AND custom_condition IS NOT NULL AND length(btrim(custom_condition)) BETWEEN 2 AND 80)
    OR (condition <> 'custom' AND custom_condition IS NULL)
  )
);

CREATE TABLE IF NOT EXISTS public.product_images (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id    UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  storage_path  TEXT NOT NULL,
  url           TEXT NOT NULL,
  display_order INT NOT NULL DEFAULT 0,
  is_primary    BOOLEAN NOT NULL DEFAULT false,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Full-text search index on products
CREATE INDEX IF NOT EXISTS products_fts_idx ON public.products USING gin(to_tsvector('english', title || ' ' || description));

-- 6. SHOPPING (WISHLIST, CART, SAVED FOR LATER)
CREATE TABLE IF NOT EXISTS public.wishlist_items (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  product_id  UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, product_id)
);

CREATE TABLE IF NOT EXISTS public.cart_items (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  product_id  UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  quantity    INT NOT NULL DEFAULT 1 CHECK (quantity > 0),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, product_id)
);

CREATE TABLE IF NOT EXISTS public.saved_for_later_items (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  product_id  UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, product_id)
);

-- 7. ORDERS, ORDER ITEMS & PAYMENTS
CREATE TABLE IF NOT EXISTS public.delivery_zones (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  state           TEXT NOT NULL UNIQUE,
  city            TEXT,
  fee             BIGINT NOT NULL DEFAULT 0, -- in kobo
  estimated_days  TEXT NOT NULL DEFAULT '2-4 Business Days',
  is_active       BOOLEAN NOT NULL DEFAULT true
);

CREATE TABLE IF NOT EXISTS public.orders (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id             UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  status              public.order_status NOT NULL DEFAULT 'pending',
  subtotal            BIGINT NOT NULL CHECK (subtotal >= 0),
  delivery_fee        BIGINT NOT NULL DEFAULT 0 CHECK (delivery_fee >= 0),
  discount            BIGINT NOT NULL DEFAULT 0 CHECK (discount >= 0),
  total               BIGINT NOT NULL CHECK (total >= 0),
  payment_status      public.payment_status NOT NULL DEFAULT 'pending',
  payment_provider    TEXT DEFAULT 'whatsapp',
  payment_reference   TEXT UNIQUE,
  delivery_address    JSONB NOT NULL,
  notes               TEXT,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.order_items (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id            UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id          UUID NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
  vendor_id           UUID REFERENCES public.vendors(id) ON DELETE SET NULL,
  title_snapshot      TEXT NOT NULL,
  unit_price_snapshot BIGINT NOT NULL CHECK (unit_price_snapshot >= 0),
  quantity            INT NOT NULL DEFAULT 1 CHECK (quantity > 0),
  status              public.order_status NOT NULL DEFAULT 'pending',
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.returns (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_item_id       UUID NOT NULL REFERENCES public.order_items(id) ON DELETE CASCADE,
  user_id             UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  reason              TEXT NOT NULL,
  status              public.return_status NOT NULL DEFAULT 'requested',
  resolution_notes    TEXT,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 8. REVIEWS
CREATE TABLE IF NOT EXISTS public.reviews (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id    UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  user_id       UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  order_item_id UUID REFERENCES public.order_items(id) ON DELETE SET NULL,
  rating        INT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment       TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(product_id, user_id)
);

-- ==============================================================================
-- 9. FUNCTIONS & TRIGGERS
-- ==============================================================================

-- 9.1 Helper: Check if user is super_admin
CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS BOOLEAN LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'super_admin' AND is_active = true
  );
END;
$$;

-- 9.2 Auto-create profile on Google OAuth / email signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, avatar_url, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', NEW.raw_user_meta_data ->> 'name', ''),
    NEW.raw_user_meta_data ->> 'avatar_url',
    'customer'
  )
  ON CONFLICT (id) DO UPDATE
  SET email = EXCLUDED.email,
      full_name = COALESCE(EXCLUDED.full_name, public.profiles.full_name),
      avatar_url = COALESCE(EXCLUDED.avatar_url, public.profiles.avatar_url);
  RETURN NEW;
END;
$$;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 9.3 Prevent users from changing their own role
CREATE OR REPLACE FUNCTION public.prevent_role_change()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF OLD.role IS DISTINCT FROM NEW.role THEN
    IF NOT public.is_super_admin() THEN
      RAISE EXCEPTION 'Only super administrators can alter user roles.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE TRIGGER on_profile_role_update
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.prevent_role_change();

-- 9.4 Recalculate product rating on review insert/update/delete
CREATE OR REPLACE FUNCTION public.recalc_product_rating()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  target_product_id UUID;
BEGIN
  target_product_id := COALESCE(NEW.product_id, OLD.product_id);
  UPDATE public.products
  SET average_rating = COALESCE((SELECT ROUND(AVG(rating)::numeric, 2) FROM public.reviews WHERE product_id = target_product_id), 0),
      review_count = (SELECT COUNT(*) FROM public.reviews WHERE product_id = target_product_id)
  WHERE id = target_product_id;
  RETURN NULL;
END;
$$;

CREATE OR REPLACE TRIGGER on_review_changed
  AFTER INSERT OR UPDATE OR DELETE ON public.reviews
  FOR EACH ROW EXECUTE FUNCTION public.recalc_product_rating();

-- ==============================================================================
-- 10. ROW LEVEL SECURITY (RLS) POLICIES
-- ==============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.addresses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vendors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vendor_personal_details ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vendor_companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vendor_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.brands ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wishlist_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cart_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_for_later_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.delivery_zones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.returns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;

-- Public / Catalog Reads
CREATE POLICY "Public can read site settings" ON public.site_settings FOR SELECT USING (true);
CREATE POLICY "Super admins update site settings" ON public.site_settings FOR UPDATE TO authenticated USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());
CREATE POLICY "Public read categories" ON public.categories FOR SELECT USING (true);
CREATE POLICY "Public read brands" ON public.brands FOR SELECT USING (true);
CREATE POLICY "Public read delivery zones" ON public.delivery_zones FOR SELECT USING (is_active = true);
CREATE POLICY "Public read approved products" ON public.products FOR SELECT USING (status = 'approved' OR public.is_super_admin());
CREATE POLICY "Public read product images" ON public.product_images FOR SELECT USING (true);
CREATE POLICY "Public read reviews" ON public.reviews FOR SELECT USING (true);
CREATE POLICY "Public read approved vendors" ON public.vendors FOR SELECT USING (status = 'approved' OR profile_id = auth.uid() OR public.is_super_admin());

-- Profiles
CREATE POLICY "Users read own profile" ON public.profiles FOR SELECT USING (auth.uid() = id OR public.is_super_admin());
CREATE POLICY "Users update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);

-- Addresses
CREATE POLICY "Users manage own addresses" ON public.addresses FOR ALL USING (auth.uid() = user_id);

-- Cart, Wishlist, Saved
CREATE POLICY "Users manage own cart" ON public.cart_items FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users manage own wishlist" ON public.wishlist_items FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users manage own saved" ON public.saved_for_later_items FOR ALL USING (auth.uid() = user_id);

-- Orders
CREATE POLICY "Users read own orders" ON public.orders FOR SELECT USING (auth.uid() = user_id OR public.is_super_admin());
CREATE POLICY "Users create orders" ON public.orders FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users read own order items" ON public.order_items FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.orders WHERE id = order_items.order_id AND user_id = auth.uid()) OR public.is_super_admin()
);

-- Vendor Details & Documents (Private to Vendor & Super Admin)
CREATE POLICY "Vendors manage own profile" ON public.vendors FOR ALL USING (profile_id = auth.uid() OR public.is_super_admin());
CREATE POLICY "Vendors manage personal details" ON public.vendor_personal_details FOR ALL USING (
  EXISTS (SELECT 1 FROM public.vendors WHERE id = vendor_personal_details.vendor_id AND profile_id = auth.uid()) OR public.is_super_admin()
);
CREATE POLICY "Vendors manage company details" ON public.vendor_companies FOR ALL USING (
  EXISTS (SELECT 1 FROM public.vendors WHERE id = vendor_companies.vendor_id AND profile_id = auth.uid()) OR public.is_super_admin()
);
CREATE POLICY "Vendors manage documents" ON public.vendor_documents FOR ALL USING (
  EXISTS (SELECT 1 FROM public.vendors WHERE id = vendor_documents.vendor_id AND profile_id = auth.uid()) OR public.is_super_admin()
);

-- Reviews
CREATE POLICY "Authenticated users create reviews" ON public.reviews FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own reviews" ON public.reviews FOR UPDATE USING (auth.uid() = user_id);
-- ==============================================================================
-- TECHWARE: STORAGE BUCKETS & SEED DATA
-- ==============================================================================

-- 1. STORAGE BUCKETS
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES 
  ('product-images', 'product-images', true, 10485760, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('product-models', 'product-models', true, 10485760, ARRAY['model/gltf-binary', 'application/octet-stream']),
  ('vendor-documents', 'vendor-documents', false, 10485760, ARRAY['image/jpeg', 'image/png', 'application/pdf']),
  ('avatars', 'avatars', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp'])
ON CONFLICT (id) DO NOTHING;

-- Storage policies
CREATE POLICY "Public read product images" ON storage.objects FOR SELECT USING (bucket_id = 'product-images');
CREATE POLICY "Public read product models" ON storage.objects FOR SELECT USING (bucket_id = 'product-models');
CREATE POLICY "Public read avatars" ON storage.objects FOR SELECT USING (bucket_id = 'avatars');

-- 2. SEED CATEGORIES
INSERT INTO public.categories (name, slug, description, display_order) VALUES
  ('Laptops', 'laptops', 'High-performance laptops from Dell, HP, Lenovo and more.', 1),
  ('Keyboards', 'keyboards', 'Mechanical, wireless, and ergonomic keyboards.', 2),
  ('Mice', 'mice', 'Precision optical and wireless mice.', 3),
  ('Chargers', 'chargers', 'High-speed Type-C, GaN, and original replacement laptop adapters.', 4),
  ('Phone Cases', 'phone-cases', 'Shockproof and magnetic phone cases.', 5),
  ('Earbuds', 'earbuds', 'True wireless stereo earbuds with active noise cancellation.', 6)
ON CONFLICT (slug) DO NOTHING;

-- 3. SEED BRANDS
INSERT INTO public.brands (name, slug) VALUES
  ('Dell', 'dell'),
  ('HP', 'hp'),
  ('Lenovo', 'lenovo'),
  ('Acer', 'acer'),
  ('Samsung', 'samsung'),
  ('Logitech', 'logitech'),
  ('Apple', 'apple')
ON CONFLICT (slug) DO NOTHING;

-- 4. SEED NIGERIAN DELIVERY ZONES (fees in kobo)
INSERT INTO public.delivery_zones (state, fee, estimated_days) VALUES
  ('Lagos', 250000, 'Same-day or 24 Hours'), -- ₦2,500
  ('FCT - Abuja', 450000, '2 - 3 Business Days'), -- ₦4,500
  ('Rivers', 450000, '2 - 3 Business Days'),
  ('Oyo', 350000, '1 - 2 Business Days'),
  ('Ogun', 300000, '1 - 2 Business Days'),
  ('Kano', 550000, '3 - 4 Business Days'),
  ('Delta', 450000, '2 - 3 Business Days'),
  ('Enugu', 450000, '2 - 3 Business Days')
ON CONFLICT (state) DO NOTHING;

-- 5. SEED INITIAL PRODUCTS (Naira prices stored in kobo: ₦680,000 = 68000000 kobo)
DO $$
DECLARE
  cat_laptops UUID;
  cat_keyboards UUID;
  cat_mice UUID;
  cat_chargers UUID;
  cat_earbuds UUID;
  brand_dell UUID;
  brand_hp UUID;
  brand_lenovo UUID;
  brand_acer UUID;
  brand_logitech UUID;
  brand_samsung UUID;
  p_id UUID;
BEGIN
  SELECT id INTO cat_laptops FROM public.categories WHERE slug = 'laptops';
  SELECT id INTO cat_keyboards FROM public.categories WHERE slug = 'keyboards';
  SELECT id INTO cat_mice FROM public.categories WHERE slug = 'mice';
  SELECT id INTO cat_chargers FROM public.categories WHERE slug = 'chargers';
  SELECT id INTO cat_earbuds FROM public.categories WHERE slug = 'earbuds';

  SELECT id INTO brand_dell FROM public.brands WHERE slug = 'dell';
  SELECT id INTO brand_hp FROM public.brands WHERE slug = 'hp';
  SELECT id INTO brand_lenovo FROM public.brands WHERE slug = 'lenovo';
  SELECT id INTO brand_acer FROM public.brands WHERE slug = 'acer';
  SELECT id INTO brand_logitech FROM public.brands WHERE slug = 'logitech';
  SELECT id INTO brand_samsung FROM public.brands WHERE slug = 'samsung';

  -- Product 1: Dell Inspiron 15 Core i7
  INSERT INTO public.products (
    category_id, brand_id, title, slug, description, specifications,
    price, compare_at_price, stock_quantity, condition, warranty_info, status, average_rating, review_count
  ) VALUES (
    cat_laptops, brand_dell, 'Dell Inspiron 15 Core i7', 'dell-inspiron-15-core-i7',
    'The Dell Inspiron 15 packs serious performance into a sleek modern chassis. Powered by Intel Core i7, it handles office tasks to creative work with ease.',
    '{"Processor": "Intel Core i7-1255U", "RAM": "16GB DDR4", "Storage": "512GB NVMe SSD", "Display": "15.6 FHD IPS", "OS": "Windows 11 Home"}'::jsonb,
    68000000, 75000000, 12, 'new', '1 Year Dell Manufacturer Warranty', 'approved', 4.8, 124
  ) RETURNING id INTO p_id;

  INSERT INTO public.product_images (product_id, storage_path, url, display_order, is_primary) VALUES
    (p_id, 'catalog/dell-1.jpg', 'https://images.unsplash.com/photo-1593642632559-0c6d3fc62b89?w=800&q=80', 1, true);

  -- Product 2: HP Pavilion 14 Core i5
  INSERT INTO public.products (
    category_id, brand_id, title, slug, description, specifications,
    price, compare_at_price, stock_quantity, condition, warranty_info, status, average_rating, review_count
  ) VALUES (
    cat_laptops, brand_hp, 'HP Pavilion 14 Core i5', 'hp-pavilion-14-core-i5',
    'Compact, lightweight, and engineered for productivity. With an Intel Core i5 and micro-edge display, it fits easily into your daily routine.',
    '{"Processor": "Intel Core i5-1235U", "RAM": "8GB DDR4", "Storage": "512GB NVMe SSD", "Display": "14.0 FHD IPS", "OS": "Windows 11 Home"}'::jsonb,
    52000000, 58000000, 8, 'new', '1 Year HP Manufacturer Warranty', 'approved', 4.7, 89
  ) RETURNING id INTO p_id;

  INSERT INTO public.product_images (product_id, storage_path, url, display_order, is_primary) VALUES
    (p_id, 'catalog/hp-1.jpg', 'https://images.unsplash.com/photo-1588872657578-7efd1f1555ed?w=800&q=80', 1, true);

  -- Product 3: Lenovo ThinkPad E14
  INSERT INTO public.products (
    category_id, brand_id, title, slug, description, specifications,
    price, compare_at_price, stock_quantity, condition, warranty_info, status, average_rating, review_count
  ) VALUES (
    cat_laptops, brand_lenovo, 'Lenovo ThinkPad E14 Gen 4', 'lenovo-thinkpad-e14-gen-4',
    'Legendary ThinkPad durability meets modern business computing. Renowned ergonomic keyboard and enterprise security features.',
    '{"Processor": "AMD Ryzen 5 5625U", "RAM": "16GB DDR4", "Storage": "512GB NVMe SSD", "Display": "14.0 FHD Anti-glare", "OS": "Windows 11 Pro"}'::jsonb,
    59500000, 65000000, 15, 'new', '1 Year Lenovo Premier Support', 'approved', 4.9, 210
  ) RETURNING id INTO p_id;

  INSERT INTO public.product_images (product_id, storage_path, url, display_order, is_primary) VALUES
    (p_id, 'catalog/lenovo-1.jpg', 'https://images.unsplash.com/photo-1541807084-5c52b6b3adef?w=800&q=80', 1, true);

  -- Product 4: Logitech MX Master 3S
  INSERT INTO public.products (
    category_id, brand_id, title, slug, description, specifications,
    price, compare_at_price, stock_quantity, condition, warranty_info, status, average_rating, review_count
  ) VALUES (
    cat_mice, brand_logitech, 'Logitech MX Master 3S Wireless Mouse', 'logitech-mx-master-3s',
    'An icon remastered with Quiet Clicks and 8,000 DPI track-on-glass sensor. The ultimate performance mouse for professionals.',
    '{"Sensor": "Darkfield 8000 DPI", "Battery": "Up to 70 days", "Connectivity": "Bluetooth + Logi Bolt", "Weight": "141g"}'::jsonb,
    8500000, 9500000, 30, 'new', '2 Years Logitech Warranty', 'approved', 4.9, 442
  ) RETURNING id INTO p_id;

  INSERT INTO public.product_images (product_id, storage_path, url, display_order, is_primary) VALUES
    (p_id, 'catalog/logi-mouse.jpg', 'https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7?w=800&q=80', 1, true);

  -- Product 5: 65W GaN Fast Charger
  INSERT INTO public.products (
    category_id, brand_id, title, slug, description, specifications,
    price, compare_at_price, stock_quantity, condition, warranty_info, status, average_rating, review_count
  ) VALUES (
    cat_chargers, brand_dell, 'Techware 65W GaN Type-C Fast Charger', '65w-gan-fast-charger',
    'Ultra-compact GaN charger capable of powering Dell, HP, Lenovo laptops, MacBooks, and smartphones via USB-C Power Delivery 3.0.',
    '{"Output": "65W Max", "Ports": "2x USB-C + 1x USB-A", "Tech": "GaN III", "Weight": "120g"}'::jsonb,
    2800000, 3500000, 45, 'new', '6 Months Replacement Warranty', 'approved', 4.8, 88
  ) RETURNING id INTO p_id;

  INSERT INTO public.product_images (product_id, storage_path, url, display_order, is_primary) VALUES
    (p_id, 'catalog/charger.jpg', 'https://images.unsplash.com/photo-1583863788434-e58a36330cf0?w=800&q=80', 1, true);

END $$;
-- ==============================================================================
-- TECHWARE: GRANT TABLE PRIVILEGES TO ANON & AUTHENTICATED ROLES
-- ==============================================================================

-- 1. Schema usage
GRANT USAGE ON SCHEMA public TO postgres, anon, authenticated, service_role;

-- 2. Base permissions on existing tables
GRANT ALL ON ALL TABLES IN SCHEMA public TO postgres, service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO postgres, service_role;
GRANT ALL ON ALL ROUTINES IN SCHEMA public TO postgres, service_role;

-- 3. Public read permissions (controlled by RLS policies)
GRANT SELECT ON ALL TABLES IN SCHEMA public TO anon, authenticated;

-- 4. Authenticated user shopping & account permissions (controlled by RLS policies)
GRANT INSERT, UPDATE, DELETE ON 
  public.cart_items, 
  public.wishlist_items, 
  public.saved_for_later_items, 
  public.orders, 
  public.order_items, 
  public.reviews, 
  public.addresses,
  public.profiles
TO authenticated;

-- 5. Vendor onboarding submission permissions
GRANT INSERT, UPDATE ON 
  public.vendors, 
  public.vendor_personal_details, 
  public.vendor_companies, 
  public.vendor_documents
TO anon, authenticated;

-- 6. Future tables automatic privileges
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO postgres, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT ON TABLES TO anon, authenticated;
