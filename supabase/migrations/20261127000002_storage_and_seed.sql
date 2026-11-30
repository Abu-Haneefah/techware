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
