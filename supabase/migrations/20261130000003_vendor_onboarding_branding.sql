-- Three-step vendor application fields. Personal data is limited to profile-level
-- contact details; government identity numbers are not collected.
ALTER TABLE public.vendors
  ADD COLUMN IF NOT EXISTS brand_color TEXT NOT NULL DEFAULT '#1d4ed8'
    CHECK (brand_color ~ '^#[0-9A-Fa-f]{6}$');

ALTER TABLE public.vendor_personal_details
  ADD COLUMN IF NOT EXISTS gender TEXT
    CHECK (gender IS NULL OR gender IN ('female', 'male', 'non_binary', 'prefer_not_to_say'));

ALTER TABLE public.vendor_personal_details
  ALTER COLUMN id_type DROP NOT NULL,
  ALTER COLUMN id_number DROP NOT NULL;

-- CAC certificates stay in a private Storage bucket. Vendors may upload to
-- their own auth-user folder; only the vendor and super admins may read them.
DROP POLICY IF EXISTS "Vendor upload private documents" ON storage.objects;
CREATE POLICY "Vendor upload private documents"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'vendor-documents'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Vendor read private documents" ON storage.objects;
CREATE POLICY "Vendor read private documents"
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'vendor-documents'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.is_super_admin()
    )
  );

-- Keep the application status and the profile role in sync as one admin-only action.
CREATE OR REPLACE FUNCTION public.review_vendor_application(
  p_vendor_id UUID,
  p_status public.vendor_status,
  p_rejection_reason TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  target_profile_id UUID;
BEGIN
  IF NOT public.is_super_admin() THEN
    RAISE EXCEPTION 'Only an active super admin can review vendor applications.';
  END IF;
  IF p_status NOT IN ('approved', 'rejected', 'suspended') THEN
    RAISE EXCEPTION 'Unsupported vendor review status.';
  END IF;
  IF p_status = 'rejected' AND NULLIF(trim(p_rejection_reason), '') IS NULL THEN
    RAISE EXCEPTION 'A reason is required when rejecting a vendor application.';
  END IF;

  UPDATE public.vendors
  SET status = p_status,
      rejection_reason = CASE WHEN p_status = 'rejected' THEN trim(p_rejection_reason) ELSE NULL END,
      reviewed_by = auth.uid(),
      reviewed_at = now(),
      updated_at = now()
  WHERE id = p_vendor_id
  RETURNING profile_id INTO target_profile_id;
  IF target_profile_id IS NULL THEN
    RAISE EXCEPTION 'Vendor application not found.';
  END IF;

  UPDATE public.profiles
  SET role = CASE WHEN p_status = 'approved' THEN 'vendor'::public.user_role ELSE 'customer'::public.user_role END,
      updated_at = now()
  WHERE id = target_profile_id;
END;
$$;

REVOKE ALL ON FUNCTION public.review_vendor_application(UUID, public.vendor_status, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.review_vendor_application(UUID, public.vendor_status, TEXT) TO authenticated;
