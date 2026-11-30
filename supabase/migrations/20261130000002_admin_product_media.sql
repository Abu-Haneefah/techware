-- Product creation uploads supporting media to Storage before publishing.
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS video_url TEXT,
  ADD COLUMN IF NOT EXISTS video_storage_path TEXT;

GRANT INSERT, DELETE ON TABLE public.products TO authenticated;
GRANT INSERT, DELETE ON TABLE public.product_images TO authenticated;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'product-videos',
  'product-videos',
  true,
  52428800,
  ARRAY['video/mp4', 'video/webm']
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "Public read product videos" ON storage.objects;
CREATE POLICY "Public read product videos" ON storage.objects
  FOR SELECT USING (bucket_id = 'product-videos');

DROP POLICY IF EXISTS "Super admins upload product media" ON storage.objects;
CREATE POLICY "Super admins upload product media" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id IN ('product-images', 'product-videos')
    AND public.is_super_admin()
  );

DROP POLICY IF EXISTS "Super admins update product media" ON storage.objects;
CREATE POLICY "Super admins update product media" ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id IN ('product-images', 'product-videos')
    AND public.is_super_admin()
  )
  WITH CHECK (
    bucket_id IN ('product-images', 'product-videos')
    AND public.is_super_admin()
  );

DROP POLICY IF EXISTS "Super admins delete product media" ON storage.objects;
CREATE POLICY "Super admins delete product media" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id IN ('product-images', 'product-videos')
    AND public.is_super_admin()
  );
