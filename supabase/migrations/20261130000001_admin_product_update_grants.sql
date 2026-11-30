-- Allow signed-in users to issue product updates at the SQL privilege layer.
-- RLS below still restricts which rows can actually be changed.
GRANT UPDATE ON TABLE public.products TO authenticated;
GRANT UPDATE ON TABLE public.product_images TO authenticated;

-- Recreate these policies idempotently so this migration also repairs projects
-- where the earlier dashboard policy script was not applied.
DROP POLICY IF EXISTS "Super admins manage products" ON public.products;
CREATE POLICY "Super admins manage products"
  ON public.products FOR ALL
  USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());

DROP POLICY IF EXISTS "Super admins manage product images" ON public.product_images;
CREATE POLICY "Super admins manage product images"
  ON public.product_images FOR ALL
  USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());
