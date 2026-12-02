-- Let an approved vendor update their own live listing without changing its status.
DROP POLICY IF EXISTS "Vendors update own approved products" ON public.products;
CREATE POLICY "Vendors update own approved products"
  ON public.products FOR UPDATE TO authenticated
  USING (
    status = 'approved'
    AND EXISTS (SELECT 1 FROM public.vendors vendor WHERE vendor.id = vendor_id AND vendor.profile_id = auth.uid() AND vendor.status = 'approved')
  )
  WITH CHECK (
    status = 'approved'
    AND EXISTS (SELECT 1 FROM public.vendors vendor WHERE vendor.id = vendor_id AND vendor.profile_id = auth.uid() AND vendor.status = 'approved')
  );

-- Existing live listings can receive more photos from their vendor.
DROP POLICY IF EXISTS "Vendors add own product images" ON public.product_images;
CREATE POLICY "Vendors add own product images"
  ON public.product_images FOR INSERT TO authenticated
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.products product
    JOIN public.vendors vendor ON vendor.id = product.vendor_id
    WHERE product.id = product_id AND vendor.profile_id = auth.uid() AND vendor.status = 'approved'
      AND product.status IN ('draft', 'pending', 'approved')
  ));

-- Vendor sales summaries only expose their own order line items.
GRANT SELECT ON public.order_items TO authenticated;
DROP POLICY IF EXISTS "Vendors read own order items" ON public.order_items;
CREATE POLICY "Vendors read own order items"
  ON public.order_items FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.vendors vendor WHERE vendor.id = order_items.vendor_id AND vendor.profile_id = auth.uid()
  ));

-- Signed-in customers can review active products. Reviews create inbox notices for the vendor and admins.
DROP POLICY IF EXISTS "Authenticated users create reviews" ON public.reviews;
CREATE POLICY "Authenticated users create reviews"
  ON public.reviews FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (SELECT 1 FROM public.products product WHERE product.id = product_id AND product.status = 'approved')
  );

DROP POLICY IF EXISTS "Users update own reviews" ON public.reviews;
CREATE POLICY "Users update own reviews"
  ON public.reviews FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.notify_product_review()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  product_row RECORD;
  vendor_row RECORD;
  admin_row RECORD;
  reviewer_name TEXT;
  review_message TEXT;
BEGIN
  SELECT id, title, vendor_id INTO product_row FROM public.products WHERE id = NEW.product_id;
  IF NOT FOUND THEN RETURN NEW; END IF;
  SELECT COALESCE(NULLIF(trim(full_name), ''), 'A customer') INTO reviewer_name FROM public.profiles WHERE id = NEW.user_id;
  review_message := reviewer_name || ' left a ' || NEW.rating::TEXT || '-star review on ' || product_row.title || '.';

  IF product_row.vendor_id IS NOT NULL THEN
    SELECT profile_id INTO vendor_row FROM public.vendors WHERE id = product_row.vendor_id;
    IF FOUND THEN
      PERFORM public.create_app_notification(vendor_row.profile_id, 'New product review', review_message, '/vendor/dashboard/products/' || NEW.product_id::TEXT);
    END IF;
  END IF;
  FOR admin_row IN SELECT id FROM public.profiles WHERE role = 'super_admin' AND is_active IS TRUE LOOP
    PERFORM public.create_app_notification(admin_row.id, 'New customer product review', review_message, '/super-admin/products/' || NEW.product_id::TEXT);
  END LOOP;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS notify_product_review ON public.reviews;
CREATE TRIGGER notify_product_review
AFTER INSERT ON public.reviews
FOR EACH ROW EXECUTE FUNCTION public.notify_product_review();
