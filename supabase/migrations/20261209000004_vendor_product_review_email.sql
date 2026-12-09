-- Track whether the review email for this pending vendor product was sent.
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS admin_review_email_sent_at TIMESTAMPTZ;
