-- Vendor/admin conversation for application and product review notes.
CREATE TABLE IF NOT EXISTS public.vendor_review_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_id UUID NOT NULL REFERENCES public.vendors(id) ON DELETE CASCADE,
  product_id UUID REFERENCES public.products(id) ON DELETE CASCADE,
  author_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  author_role TEXT NOT NULL CHECK (author_role IN ('vendor', 'super_admin')),
  message TEXT NOT NULL CHECK (char_length(trim(message)) BETWEEN 1 AND 2000),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS vendor_review_messages_thread_idx
  ON public.vendor_review_messages(vendor_id, product_id, created_at);
ALTER TABLE public.vendor_review_messages ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT ON public.vendor_review_messages TO authenticated;

DROP POLICY IF EXISTS "Vendor participants read review messages" ON public.vendor_review_messages;
CREATE POLICY "Vendor participants read review messages"
  ON public.vendor_review_messages FOR SELECT TO authenticated
  USING (
    public.is_super_admin()
    OR EXISTS (SELECT 1 FROM public.vendors vendor WHERE vendor.id = vendor_id AND vendor.profile_id = auth.uid())
  );
DROP POLICY IF EXISTS "Vendor participants send review messages" ON public.vendor_review_messages;
CREATE POLICY "Vendor participants send review messages"
  ON public.vendor_review_messages FOR INSERT TO authenticated
  WITH CHECK (
    author_id = auth.uid()
    AND (
      (author_role = 'super_admin' AND public.is_super_admin())
      OR (author_role = 'vendor' AND EXISTS (
        SELECT 1 FROM public.vendors vendor WHERE vendor.id = vendor_id AND vendor.profile_id = auth.uid()
      ))
    )
    AND (product_id IS NULL OR EXISTS (
      SELECT 1 FROM public.products product WHERE product.id = product_id AND product.vendor_id = vendor_id
    ))
  );

-- Vendors can read their own product submissions, including drafts and review notes.
DROP POLICY IF EXISTS "Public read approved products" ON public.products;
CREATE POLICY "Public and owners read products"
  ON public.products FOR SELECT
  USING (
    (status = 'approved' AND (vendor_id IS NULL OR EXISTS (
      SELECT 1 FROM public.vendors vendor WHERE vendor.id = products.vendor_id AND vendor.status = 'approved'
    )))
    OR public.is_super_admin()
    OR EXISTS (SELECT 1 FROM public.vendors vendor WHERE vendor.id = vendor_id AND vendor.profile_id = auth.uid())
  );

DROP POLICY IF EXISTS "Vendors create own products" ON public.products;
CREATE POLICY "Vendors create own products"
  ON public.products FOR INSERT TO authenticated
  WITH CHECK (
    vendor_id IS NOT NULL
    AND status IN ('draft', 'pending')
    AND EXISTS (SELECT 1 FROM public.vendors vendor WHERE vendor.id = vendor_id AND vendor.profile_id = auth.uid() AND vendor.status = 'approved')
  );
DROP POLICY IF EXISTS "Vendors update own unapproved products" ON public.products;
CREATE POLICY "Vendors update own unapproved products"
  ON public.products FOR UPDATE TO authenticated
  USING (
    status IN ('draft', 'pending', 'rejected')
    AND EXISTS (SELECT 1 FROM public.vendors vendor WHERE vendor.id = vendor_id AND vendor.profile_id = auth.uid() AND vendor.status = 'approved')
  )
  WITH CHECK (
    status IN ('draft', 'pending', 'rejected')
    AND EXISTS (SELECT 1 FROM public.vendors vendor WHERE vendor.id = vendor_id AND vendor.profile_id = auth.uid() AND vendor.status = 'approved')
  );
DROP POLICY IF EXISTS "Vendors delete own unapproved products" ON public.products;
CREATE POLICY "Vendors delete own unapproved products"
  ON public.products FOR DELETE TO authenticated
  USING (
    status IN ('draft', 'rejected')
    AND EXISTS (SELECT 1 FROM public.vendors vendor WHERE vendor.id = vendor_id AND vendor.profile_id = auth.uid() AND vendor.status = 'approved')
  );

DROP POLICY IF EXISTS "Vendors read own product images" ON public.product_images;
CREATE POLICY "Vendors read own product images"
  ON public.product_images FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.products product
    JOIN public.vendors vendor ON vendor.id = product.vendor_id
    WHERE product.id = product_id AND vendor.profile_id = auth.uid()
  ));

DROP POLICY IF EXISTS "Vendors add own product images" ON public.product_images;
CREATE POLICY "Vendors add own product images"
  ON public.product_images FOR INSERT TO authenticated
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.products product
    JOIN public.vendors vendor ON vendor.id = product.vendor_id
    WHERE product.id = product_id AND vendor.profile_id = auth.uid() AND vendor.status = 'approved'
      AND product.status IN ('draft', 'pending')
  ));
DROP POLICY IF EXISTS "Vendors delete own unapproved product images" ON public.product_images;
CREATE POLICY "Vendors delete own unapproved product images"
  ON public.product_images FOR DELETE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.products product
    JOIN public.vendors vendor ON vendor.id = product.vendor_id
    WHERE product.id = product_id AND vendor.profile_id = auth.uid() AND vendor.status = 'approved'
      AND product.status IN ('draft', 'rejected')
  ));

DROP POLICY IF EXISTS "Vendors upload product media" ON storage.objects;
CREATE POLICY "Vendors upload product media"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id IN ('product-images', 'product-videos')
    AND (storage.foldername(name))[1] = auth.uid()::text
    AND EXISTS (SELECT 1 FROM public.vendors vendor WHERE vendor.profile_id = auth.uid() AND vendor.status = 'approved')
  );
DROP POLICY IF EXISTS "Vendors delete product media" ON storage.objects;
CREATE POLICY "Vendors delete product media"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id IN ('product-images', 'product-videos')
    AND (storage.foldername(name))[1] = auth.uid()::text
    AND EXISTS (SELECT 1 FROM public.vendors vendor WHERE vendor.profile_id = auth.uid() AND vendor.status = 'approved')
  );

CREATE OR REPLACE FUNCTION public.set_vendor_product_stock(p_product_id UUID, p_stock_quantity INT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF p_stock_quantity < 0 THEN RAISE EXCEPTION 'Stock cannot be negative.'; END IF;
  UPDATE public.products product
  SET stock_quantity = p_stock_quantity, updated_at = now()
  FROM public.vendors vendor
  WHERE product.id = p_product_id
    AND product.vendor_id = vendor.id
    AND vendor.profile_id = auth.uid()
    AND vendor.status = 'approved'
    AND product.status = 'approved';
  IF NOT FOUND THEN RAISE EXCEPTION 'Approved product not found for this vendor.'; END IF;
END;
$$;
REVOKE ALL ON FUNCTION public.set_vendor_product_stock(UUID, INT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_vendor_product_stock(UUID, INT) TO authenticated;

CREATE OR REPLACE FUNCTION public.review_vendor_product(
  p_product_id UUID,
  p_status public.product_status,
  p_review_reason TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  target_vendor_id UUID;
BEGIN
  IF NOT public.is_super_admin() THEN RAISE EXCEPTION 'Only an active super admin can review vendor products.'; END IF;
  IF p_status NOT IN ('approved', 'rejected', 'suspended') THEN RAISE EXCEPTION 'Unsupported vendor product review status.'; END IF;
  IF p_status IN ('rejected', 'suspended') AND NULLIF(trim(p_review_reason), '') IS NULL THEN
    RAISE EXCEPTION 'A reason is required to reject or suspend a product.';
  END IF;
  UPDATE public.products
  SET status = p_status,
      rejection_reason = CASE WHEN p_status IN ('rejected', 'suspended') THEN trim(p_review_reason) ELSE NULL END,
      approved_by = CASE WHEN p_status = 'approved' THEN auth.uid() ELSE NULL END,
      approved_at = CASE WHEN p_status = 'approved' THEN now() ELSE NULL END,
      updated_at = now()
  WHERE id = p_product_id AND vendor_id IS NOT NULL
  RETURNING vendor_id INTO target_vendor_id;
  IF target_vendor_id IS NULL THEN RAISE EXCEPTION 'Vendor product not found.'; END IF;
  IF p_status IN ('rejected', 'suspended') THEN
    INSERT INTO public.vendor_review_messages(vendor_id, product_id, author_id, author_role, message)
    VALUES (target_vendor_id, p_product_id, auth.uid(), 'super_admin', trim(p_review_reason));
  END IF;
END;
$$;
REVOKE ALL ON FUNCTION public.review_vendor_product(UUID, public.product_status, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.review_vendor_product(UUID, public.product_status, TEXT) TO authenticated;

DROP FUNCTION IF EXISTS public.review_vendor_application(UUID, public.vendor_status, TEXT);
CREATE OR REPLACE FUNCTION public.review_vendor_application(
  p_vendor_id UUID,
  p_status public.vendor_status,
  p_rejection_reason TEXT DEFAULT NULL,
  p_review_reason TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  target_profile_id UUID;
  previous_vendor_status public.vendor_status;
  review_note TEXT;
BEGIN
  IF NOT public.is_super_admin() THEN RAISE EXCEPTION 'Only an active super admin can review vendor applications.'; END IF;
  IF p_status NOT IN ('approved', 'rejected', 'suspended') THEN RAISE EXCEPTION 'Unsupported vendor review status.'; END IF;
  review_note := COALESCE(NULLIF(trim(p_review_reason), ''), NULLIF(trim(p_rejection_reason), ''));
  IF p_status IN ('rejected', 'suspended') AND review_note IS NULL THEN
    RAISE EXCEPTION 'A reason is required when rejecting or suspending a vendor.';
  END IF;

  SELECT status INTO previous_vendor_status
  FROM public.vendors
  WHERE id = p_vendor_id
  FOR UPDATE;
  IF previous_vendor_status IS NULL THEN RAISE EXCEPTION 'Vendor application not found.'; END IF;

  UPDATE public.vendors
  SET status = p_status,
      rejection_reason = CASE WHEN p_status IN ('rejected', 'suspended') THEN review_note ELSE NULL END,
      reviewed_by = auth.uid(), reviewed_at = now(), updated_at = now()
  WHERE id = p_vendor_id
  RETURNING profile_id INTO target_profile_id;
  IF target_profile_id IS NULL THEN RAISE EXCEPTION 'Vendor application not found.'; END IF;

  UPDATE public.profiles
  SET role = CASE WHEN p_status IN ('approved', 'suspended') THEN 'vendor'::public.user_role ELSE 'customer'::public.user_role END,
      updated_at = now()
  WHERE id = target_profile_id;

  IF p_status IN ('rejected', 'suspended') THEN
    INSERT INTO public.vendor_review_messages(vendor_id, product_id, author_id, author_role, message)
    VALUES (p_vendor_id, NULL, auth.uid(), 'super_admin', review_note);
    IF p_status = 'suspended' THEN
      WITH suspended_products AS (
        UPDATE public.products
        SET status = 'suspended', rejection_reason = review_note, updated_at = now()
        WHERE vendor_id = p_vendor_id AND status <> 'suspended'
        RETURNING id
      )
      INSERT INTO public.vendor_review_messages(vendor_id, product_id, author_id, author_role, message)
      SELECT p_vendor_id, id, auth.uid(), 'super_admin', review_note FROM suspended_products;
    END IF;
  ELSIF p_status = 'approved' THEN
    -- Unsuspending an existing vendor also makes all of their products active again.
    -- Initial approval leaves pending vendor submissions for product review.
    IF previous_vendor_status = 'suspended' THEN
      UPDATE public.products
      SET status = 'approved',
          rejection_reason = NULL,
          updated_at = now()
      WHERE vendor_id = p_vendor_id;
    END IF;
    INSERT INTO public.vendor_review_messages(vendor_id, product_id, author_id, author_role, message)
    VALUES (p_vendor_id, NULL, auth.uid(), 'super_admin', 'Your vendor application has been approved. Welcome to Techware.');
  END IF;
END;
$$;
REVOKE ALL ON FUNCTION public.review_vendor_application(UUID, public.vendor_status, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.review_vendor_application(UUID, public.vendor_status, TEXT, TEXT) TO authenticated;
