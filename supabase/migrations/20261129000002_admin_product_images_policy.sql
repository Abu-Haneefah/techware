-- Allow the super admin to maintain image ordering and primary-image selection.
DROP POLICY IF EXISTS "Super admins manage product images" ON public.product_images;
CREATE POLICY "Super admins manage product images"
  ON public.product_images FOR ALL
  USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());
