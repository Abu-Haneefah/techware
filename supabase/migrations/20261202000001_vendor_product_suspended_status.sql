-- A product may be suspended independently of its vendor account.
ALTER TYPE public.product_status ADD VALUE IF NOT EXISTS 'suspended';
