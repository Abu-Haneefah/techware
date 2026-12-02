CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL CHECK (char_length(title) BETWEEN 1 AND 140),
  message TEXT NOT NULL CHECK (char_length(message) BETWEEN 1 AND 1000),
  href TEXT NOT NULL DEFAULT '/notifications',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  read_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS notifications_user_unread_idx
  ON public.notifications(user_id, created_at DESC) WHERE read_at IS NULL;
CREATE INDEX IF NOT EXISTS notifications_user_created_idx
  ON public.notifications(user_id, created_at DESC);

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.notifications TO authenticated;
GRANT UPDATE (read_at) ON public.notifications TO authenticated;

DROP POLICY IF EXISTS "Users read own notifications" ON public.notifications;
CREATE POLICY "Users read own notifications"
  ON public.notifications FOR SELECT TO authenticated
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Users mark own notifications read" ON public.notifications;
CREATE POLICY "Users mark own notifications read"
  ON public.notifications FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- Vendors need to see images attached to their own pending/rejected submissions.
DROP POLICY IF EXISTS "Vendors read own product images" ON public.product_images;
CREATE POLICY "Vendors read own product images"
  ON public.product_images FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.products product
    JOIN public.vendors vendor ON vendor.id = product.vendor_id
    WHERE product.id = product_id AND vendor.profile_id = auth.uid()
  ));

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

DROP POLICY IF EXISTS "Vendors add own product images" ON public.product_images;
CREATE POLICY "Vendors add own product images"
  ON public.product_images FOR INSERT TO authenticated
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.products product
    JOIN public.vendors vendor ON vendor.id = product.vendor_id
    WHERE product.id = product_id AND vendor.profile_id = auth.uid() AND vendor.status = 'approved'
      AND product.status IN ('draft', 'pending', 'approved')
  ));

GRANT SELECT ON public.order_items TO authenticated;
DROP POLICY IF EXISTS "Vendors read own order items" ON public.order_items;
CREATE POLICY "Vendors read own order items"
  ON public.order_items FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.vendors vendor WHERE vendor.id = order_items.vendor_id AND vendor.profile_id = auth.uid()
  ));

-- Reactivating a suspended vendor activates all of that vendor's products.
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

  SELECT status INTO previous_vendor_status FROM public.vendors WHERE id = p_vendor_id FOR UPDATE;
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
    IF previous_vendor_status = 'suspended' THEN
      UPDATE public.products
      SET status = 'approved', rejection_reason = NULL, updated_at = now()
      WHERE vendor_id = p_vendor_id;
    END IF;
    INSERT INTO public.vendor_review_messages(vendor_id, product_id, author_id, author_role, message)
    VALUES (p_vendor_id, NULL, auth.uid(), 'super_admin', 'Your vendor application has been approved. Welcome to Techware.');
  END IF;
END;
$$;
REVOKE ALL ON FUNCTION public.review_vendor_application(UUID, public.vendor_status, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.review_vendor_application(UUID, public.vendor_status, TEXT, TEXT) TO authenticated;

CREATE OR REPLACE FUNCTION public.create_app_notification(
  p_user_id UUID,
  p_title TEXT,
  p_message TEXT,
  p_href TEXT
)
RETURNS VOID
LANGUAGE SQL
SECURITY DEFINER
SET search_path = public
AS $$
  INSERT INTO public.notifications(user_id, title, message, href)
  SELECT p_user_id, left(trim(p_title), 140), left(trim(p_message), 1000),
         CASE WHEN p_href LIKE '/%' AND p_href NOT LIKE '//%' THEN p_href ELSE '/notifications' END
  WHERE p_user_id IS NOT NULL
    AND NULLIF(trim(p_title), '') IS NOT NULL
    AND NULLIF(trim(p_message), '') IS NOT NULL;
$$;
REVOKE ALL ON FUNCTION public.create_app_notification(UUID, TEXT, TEXT, TEXT) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.notify_vendor_status_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  admin_row RECORD;
  notice_title TEXT;
  notice_message TEXT;
BEGIN
  IF TG_OP = 'INSERT' AND NEW.status = 'pending' THEN
    FOR admin_row IN SELECT id FROM public.profiles WHERE role = 'super_admin' AND is_active IS TRUE LOOP
      PERFORM public.create_app_notification(admin_row.id, 'New vendor application', NEW.store_name || ' submitted a vendor application.', '/super-admin?section=vendors');
    END LOOP;
  ELSIF TG_OP = 'UPDATE' AND NEW.status IS DISTINCT FROM OLD.status THEN
    IF NEW.status = 'pending' THEN
      FOR admin_row IN SELECT id FROM public.profiles WHERE role = 'super_admin' AND is_active IS TRUE LOOP
        PERFORM public.create_app_notification(admin_row.id, 'Vendor application resubmitted', NEW.store_name || ' updated their vendor application.', '/super-admin?section=vendors');
      END LOOP;
    ELSIF NEW.status IN ('approved', 'rejected', 'suspended') THEN
      notice_title := CASE NEW.status WHEN 'approved' THEN 'Vendor application approved' WHEN 'rejected' THEN 'Vendor application update' ELSE 'Vendor account suspended' END;
      notice_message := CASE NEW.status WHEN 'approved' THEN 'Your store, ' || NEW.store_name || ', has been approved.' WHEN 'rejected' THEN 'Your vendor application for ' || NEW.store_name || ' needs an update.' ELSE 'Your vendor store, ' || NEW.store_name || ', has been suspended.' END;
      PERFORM public.create_app_notification(NEW.profile_id, notice_title, notice_message, '/vendor/dashboard');
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS notify_vendor_status_change ON public.vendors;
CREATE TRIGGER notify_vendor_status_change
AFTER INSERT OR UPDATE ON public.vendors
FOR EACH ROW EXECUTE FUNCTION public.notify_vendor_status_change();

CREATE OR REPLACE FUNCTION public.notify_vendor_product_status_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  vendor_row RECORD;
  admin_row RECORD;
  notice_title TEXT;
  notice_message TEXT;
  target_status TEXT;
BEGIN
  IF NEW.vendor_id IS NULL THEN RETURN NEW; END IF;
  SELECT id, profile_id, store_name INTO vendor_row FROM public.vendors WHERE id = NEW.vendor_id;
  IF NOT FOUND THEN RETURN NEW; END IF;

  target_status := NEW.status::TEXT;
  IF TG_OP = 'INSERT' AND NEW.status = 'pending' THEN
    FOR admin_row IN SELECT id FROM public.profiles WHERE role = 'super_admin' AND is_active IS TRUE LOOP
      PERFORM public.create_app_notification(admin_row.id, 'Vendor product awaiting review', vendor_row.store_name || ' submitted ' || NEW.title || ' for review.', '/super-admin/products');
    END LOOP;
  ELSIF TG_OP = 'UPDATE' AND NEW.status IS DISTINCT FROM OLD.status THEN
    IF target_status IN ('approved', 'rejected', 'suspended') THEN
      notice_title := CASE target_status WHEN 'approved' THEN 'Product approved' WHEN 'rejected' THEN 'Product needs changes' ELSE 'Product suspended' END;
      notice_message := CASE target_status WHEN 'approved' THEN NEW.title || ' is approved and active in the marketplace.' WHEN 'rejected' THEN NEW.title || ' was returned for changes. Open the review thread for details.' ELSE NEW.title || ' was suspended. Open the review thread for details.' END;
      PERFORM public.create_app_notification(vendor_row.profile_id, notice_title, notice_message, '/vendor/dashboard/products/' || NEW.id::TEXT);
    ELSIF target_status = 'pending' THEN
      FOR admin_row IN SELECT id FROM public.profiles WHERE role = 'super_admin' AND is_active IS TRUE LOOP
        PERFORM public.create_app_notification(admin_row.id, 'Product resubmitted for review', vendor_row.store_name || ' resubmitted ' || NEW.title || '.', '/super-admin/products/' || NEW.id::TEXT);
      END LOOP;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS notify_vendor_product_status_change ON public.products;
CREATE TRIGGER notify_vendor_product_status_change
AFTER INSERT OR UPDATE ON public.products
FOR EACH ROW EXECUTE FUNCTION public.notify_vendor_product_status_change();

CREATE OR REPLACE FUNCTION public.notify_vendor_review_message()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  vendor_row RECORD;
  admin_row RECORD;
  target_href TEXT;
BEGIN
  SELECT profile_id, store_name INTO vendor_row FROM public.vendors WHERE id = NEW.vendor_id;
  IF NEW.product_id IS NULL THEN
    target_href := '/vendor/dashboard';
  ELSE
    target_href := '/vendor/dashboard/products/' || NEW.product_id::TEXT;
  END IF;

  IF NEW.author_role = 'super_admin' THEN
    PERFORM public.create_app_notification(vendor_row.profile_id, 'New Techware review comment', left(NEW.message, 220), target_href);
  ELSE
    FOR admin_row IN SELECT id FROM public.profiles WHERE role = 'super_admin' AND is_active IS TRUE LOOP
      PERFORM public.create_app_notification(admin_row.id, 'Vendor replied to a review', vendor_row.store_name || ' sent a new review reply.', CASE WHEN NEW.product_id IS NULL THEN '/super-admin?section=vendors' ELSE '/super-admin/products/' || NEW.product_id::TEXT END);
    END LOOP;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS notify_vendor_review_message ON public.vendor_review_messages;
CREATE TRIGGER notify_vendor_review_message
AFTER INSERT ON public.vendor_review_messages
FOR EACH ROW EXECUTE FUNCTION public.notify_vendor_review_message();

CREATE OR REPLACE FUNCTION public.notify_order_status_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  admin_row RECORD;
BEGIN
  IF TG_OP = 'INSERT' THEN
    PERFORM public.create_app_notification(NEW.user_id, 'Order received', 'Your Techware order has been received and is being prepared.', '/account');
    FOR admin_row IN SELECT id FROM public.profiles WHERE role = 'super_admin' AND is_active IS TRUE LOOP
      PERFORM public.create_app_notification(admin_row.id, 'New marketplace order', 'A customer placed a new order.', '/super-admin?section=orders');
    END LOOP;
  ELSIF NEW.status IS DISTINCT FROM OLD.status THEN
    PERFORM public.create_app_notification(NEW.user_id, 'Order status updated', 'Your order status is now ' || replace(NEW.status::TEXT, '_', ' ') || '.', '/account');
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS notify_order_status_change ON public.orders;
CREATE TRIGGER notify_order_status_change
AFTER INSERT OR UPDATE ON public.orders
FOR EACH ROW EXECUTE FUNCTION public.notify_order_status_change();

CREATE OR REPLACE FUNCTION public.notify_vendor_order_item_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  vendor_row RECORD;
BEGIN
  IF NEW.vendor_id IS NULL THEN RETURN NEW; END IF;
  SELECT profile_id, store_name INTO vendor_row FROM public.vendors WHERE id = NEW.vendor_id;
  IF NOT FOUND THEN RETURN NEW; END IF;
  IF TG_OP = 'INSERT' THEN
    PERFORM public.create_app_notification(vendor_row.profile_id, 'New customer order', 'A customer ordered ' || NEW.title_snapshot || '.', '/vendor/dashboard');
  ELSIF NEW.status IS DISTINCT FROM OLD.status THEN
    PERFORM public.create_app_notification(vendor_row.profile_id, 'Order status updated', NEW.title_snapshot || ' order status is now ' || replace(NEW.status::TEXT, '_', ' ') || '.', '/vendor/dashboard');
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS notify_vendor_order_item_change ON public.order_items;
CREATE TRIGGER notify_vendor_order_item_change
AFTER INSERT OR UPDATE ON public.order_items
FOR EACH ROW EXECUTE FUNCTION public.notify_vendor_order_item_change();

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
    SELECT id, profile_id, store_name INTO vendor_row FROM public.vendors WHERE id = product_row.vendor_id;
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

DROP POLICY IF EXISTS "Authenticated users create reviews" ON public.reviews;
CREATE POLICY "Authenticated users create reviews"
  ON public.reviews FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.products product
      WHERE product.id = product_id AND product.status = 'approved'
    )
  );

DROP POLICY IF EXISTS "Users update own reviews" ON public.reviews;
CREATE POLICY "Users update own reviews"
  ON public.reviews FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
