-- CAC details are optional during vendor onboarding and can be completed later.
ALTER TABLE public.vendor_companies
  ALTER COLUMN cac_number DROP NOT NULL;
