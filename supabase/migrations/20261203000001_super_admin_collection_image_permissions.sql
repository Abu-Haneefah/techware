-- Repair SQL privileges for super-admin collection assignment and image editing.
-- RLS policies continue to limit mutations to super admins.
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.collections TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.product_collections TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.product_images TO authenticated;

DROP POLICY IF EXISTS "Super admins manage collections" ON public.collections;
CREATE POLICY "Super admins manage collections"
  ON public.collections FOR ALL TO authenticated
  USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());

DROP POLICY IF EXISTS "Super admins manage collection members" ON public.product_collections;
CREATE POLICY "Super admins manage collection members"
  ON public.product_collections FOR ALL TO authenticated
  USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());

DROP POLICY IF EXISTS "Super admins manage product images" ON public.product_images;
CREATE POLICY "Super admins manage product images"
  ON public.product_images FOR ALL TO authenticated
  USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());
