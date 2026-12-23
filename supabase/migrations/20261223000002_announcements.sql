-- Super Admin Announcements table for emailing customers, vendors, or both
-- and keeping a full history of sent broadcasts.

CREATE TABLE IF NOT EXISTS public.announcements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL CHECK (char_length(trim(title)) BETWEEN 1 AND 180),
  message TEXT NOT NULL CHECK (char_length(trim(message)) BETWEEN 1 AND 5000),
  audience TEXT NOT NULL CHECK (audience IN ('customers', 'vendors', 'both')),
  cta_label TEXT CHECK (cta_label IS NULL OR char_length(trim(cta_label)) <= 60),
  cta_url TEXT CHECK (cta_url IS NULL OR char_length(trim(cta_url)) <= 500),
  recipient_count INT NOT NULL DEFAULT 0 CHECK (recipient_count >= 0),
  sent_count INT NOT NULL DEFAULT 0 CHECK (sent_count >= 0),
  failed_count INT NOT NULL DEFAULT 0 CHECK (failed_count >= 0),
  status TEXT NOT NULL DEFAULT 'sent' CHECK (status IN ('sent', 'partial', 'failed')),
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_announcements_created_at
  ON public.announcements(created_at DESC);

ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.announcements FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.announcements TO authenticated;

DROP POLICY IF EXISTS "Super admins manage announcements" ON public.announcements;
CREATE POLICY "Super admins manage announcements"
  ON public.announcements FOR ALL TO authenticated
  USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());
