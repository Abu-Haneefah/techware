-- Categories & curated product collections for the super admin dashboard.
ALTER TABLE public.categories
  ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT true;

CREATE TABLE IF NOT EXISTS public.collections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  display_order INT NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  auto_new_arrivals BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.product_collections (
  collection_id UUID NOT NULL REFERENCES public.collections(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (collection_id, product_id)
);

CREATE INDEX IF NOT EXISTS product_collections_product_id_idx
  ON public.product_collections(product_id);

INSERT INTO public.categories (name, slug, description, display_order) VALUES
  ('Phones and Gadgets', 'phones-and-gadgets', 'Phones and smart devices from trusted sellers.', 7),
  ('Keyboards and Mice', 'keyboards-and-mice', 'Keyboards, mice, and productivity accessories.', 8),
  ('Chargers and Power', 'chargers-and-power', 'Chargers, adapters, and power accessories.', 9),
  ('Earbuds and Audio', 'earbuds-and-audio', 'Earbuds, headphones, and audio accessories.', 10),
  ('Other Accessories', 'other-accessories', 'Other useful technology accessories.', 11)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.collections (name, slug, description, display_order, auto_new_arrivals) VALUES
  ('Featured', 'featured', 'Hand-picked products from the Techware marketplace.', 1, false),
  ('Top Products', 'top-products', 'Popular products selected by the Techware team.', 2, false),
  ('New Arrivals', 'new-arrivals', 'Recently added products from the marketplace.', 3, true)
ON CONFLICT (slug) DO NOTHING;

ALTER TABLE public.collections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_collections ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read categories" ON public.categories;
CREATE POLICY "Public read visible categories"
  ON public.categories FOR SELECT USING (is_active OR public.is_super_admin());
CREATE POLICY "Super admins manage categories"
  ON public.categories FOR ALL USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());

CREATE POLICY "Public read visible collections"
  ON public.collections FOR SELECT USING (is_active OR public.is_super_admin());
CREATE POLICY "Super admins manage collections"
  ON public.collections FOR ALL USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());

CREATE POLICY "Read collection members for visible collections"
  ON public.product_collections FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.collections collection
      WHERE collection.id = product_collections.collection_id
        AND (collection.is_active OR public.is_super_admin())
    )
  );
CREATE POLICY "Super admins manage collection members"
  ON public.product_collections FOR ALL USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());
