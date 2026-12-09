-- Convert existing Nigerian phone numbers to canonical +234 format and keep
-- future writes normalized across customer and vendor phone columns.
CREATE OR REPLACE FUNCTION public.normalize_nigerian_phone(value TEXT)
RETURNS TEXT
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  digits TEXT;
  national_number TEXT;
BEGIN
  IF value IS NULL THEN
    RETURN NULL;
  END IF;

  digits := regexp_replace(value, '[^0-9]', '', 'g');
  IF digits = '' THEN
    RETURN NULL;
  END IF;

  national_number := regexp_replace(digits, '^234', '');
  national_number := regexp_replace(national_number, '^0', '');
  RETURN '+234' || national_number;
END;
$$;

CREATE OR REPLACE FUNCTION public.normalize_phone_column()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  current_value TEXT;
  normalized_value TEXT;
BEGIN
  current_value := to_jsonb(NEW) ->> TG_ARGV[0];
  IF current_value IS NOT NULL AND regexp_replace(current_value, '[^0-9]', '', 'g') <> '' THEN
    normalized_value := public.normalize_nigerian_phone(current_value);
    NEW := jsonb_populate_record(NEW, jsonb_build_object(TG_ARGV[0], normalized_value));
  END IF;
  RETURN NEW;
END;
$$;

UPDATE public.profiles SET phone = public.normalize_nigerian_phone(phone)
WHERE phone IS NOT NULL AND regexp_replace(phone, '[^0-9]', '', 'g') <> '';
UPDATE public.addresses SET phone = public.normalize_nigerian_phone(phone)
WHERE phone IS NOT NULL AND regexp_replace(phone, '[^0-9]', '', 'g') <> '';
UPDATE public.vendors SET whatsapp_phone = public.normalize_nigerian_phone(whatsapp_phone)
WHERE whatsapp_phone IS NOT NULL AND regexp_replace(whatsapp_phone, '[^0-9]', '', 'g') <> '';
UPDATE public.vendor_personal_details SET phone = public.normalize_nigerian_phone(phone)
WHERE phone IS NOT NULL AND regexp_replace(phone, '[^0-9]', '', 'g') <> '';
UPDATE public.vendor_companies SET phone = public.normalize_nigerian_phone(phone)
WHERE phone IS NOT NULL AND regexp_replace(phone, '[^0-9]', '', 'g') <> '';

CREATE TRIGGER normalize_profiles_phone BEFORE INSERT OR UPDATE OF phone ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.normalize_phone_column('phone');
CREATE TRIGGER normalize_addresses_phone BEFORE INSERT OR UPDATE OF phone ON public.addresses
FOR EACH ROW EXECUTE FUNCTION public.normalize_phone_column('phone');
CREATE TRIGGER normalize_vendors_whatsapp_phone BEFORE INSERT OR UPDATE OF whatsapp_phone ON public.vendors
FOR EACH ROW EXECUTE FUNCTION public.normalize_phone_column('whatsapp_phone');
CREATE TRIGGER normalize_vendor_personal_details_phone BEFORE INSERT OR UPDATE OF phone ON public.vendor_personal_details
FOR EACH ROW EXECUTE FUNCTION public.normalize_phone_column('phone');
CREATE TRIGGER normalize_vendor_companies_phone BEFORE INSERT OR UPDATE OF phone ON public.vendor_companies
FOR EACH ROW EXECUTE FUNCTION public.normalize_phone_column('phone');
