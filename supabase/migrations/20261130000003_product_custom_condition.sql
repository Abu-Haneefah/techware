-- Allow product owners and admins to select Custom and enter a free-text label.
-- Use TEXT plus a check constraint so this migration is safe to run as one SQL batch.
ALTER TABLE public.products
  ALTER COLUMN condition DROP DEFAULT;

ALTER TABLE public.products
  ALTER COLUMN condition TYPE TEXT USING condition::TEXT;

ALTER TABLE public.products
  ALTER COLUMN condition SET DEFAULT 'new';

ALTER TABLE public.products
  DROP CONSTRAINT IF EXISTS products_condition_check;

ALTER TABLE public.products
  ADD CONSTRAINT products_condition_check
  CHECK (condition IN ('new', 'open_box', 'refurbished', 'custom'));

ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS custom_condition TEXT;

ALTER TABLE public.products
  DROP CONSTRAINT IF EXISTS products_custom_condition_check;

ALTER TABLE public.products
  ADD CONSTRAINT products_custom_condition_check
  CHECK (
    (condition = 'custom' AND custom_condition IS NOT NULL AND length(btrim(custom_condition)) BETWEEN 2 AND 80)
    OR (condition <> 'custom' AND custom_condition IS NULL)
  );
