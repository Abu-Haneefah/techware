-- Marks whether a product supports the PSS (Pay Small Small) installment option.
-- One-time payment remains the default for every product.
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS pss_available BOOLEAN NOT NULL DEFAULT false;
