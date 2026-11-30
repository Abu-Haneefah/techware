-- Admin dashboard permissions and vendor WhatsApp checkout contacts.
-- Vendor contact is deliberately separate from private registration documents.
ALTER TABLE public.vendors
  ADD COLUMN IF NOT EXISTS whatsapp_phone TEXT;

UPDATE public.vendors AS vendor
SET whatsapp_phone = company.phone
FROM public.vendor_companies AS company
WHERE company.vendor_id = vendor.id
  AND NULLIF(trim(vendor.whatsapp_phone), '') IS NULL
  AND NULLIF(trim(company.phone), '') IS NOT NULL;

ALTER TABLE public.orders
  ALTER COLUMN payment_provider SET DEFAULT 'whatsapp';

-- The existing schema grants super admins catalog reads but omitted the write
-- policies needed for reviewing products and operating orders.
CREATE POLICY "Super admins manage products"
  ON public.products FOR ALL
  USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());

CREATE POLICY "Super admins manage orders"
  ON public.orders FOR ALL
  USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());

CREATE POLICY "Super admins manage order items"
  ON public.order_items FOR ALL
  USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());
