-- ==============================================================================
-- TECHWARE: GRANT TABLE PRIVILEGES TO ANON & AUTHENTICATED ROLES
-- ==============================================================================

-- 1. Schema usage
GRANT USAGE ON SCHEMA public TO postgres, anon, authenticated, service_role;

-- 2. Base permissions on existing tables
GRANT ALL ON ALL TABLES IN SCHEMA public TO postgres, service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO postgres, service_role;
GRANT ALL ON ALL ROUTINES IN SCHEMA public TO postgres, service_role;

-- 3. Public read permissions (controlled by RLS policies)
GRANT SELECT ON ALL TABLES IN SCHEMA public TO anon, authenticated;

-- 4. Authenticated user shopping & account permissions (controlled by RLS policies)
GRANT INSERT, UPDATE, DELETE ON 
  public.cart_items, 
  public.wishlist_items, 
  public.saved_for_later_items, 
  public.orders, 
  public.order_items, 
  public.reviews, 
  public.addresses,
  public.profiles
TO authenticated;

-- 5. Vendor onboarding submission permissions
GRANT INSERT, UPDATE ON 
  public.vendors, 
  public.vendor_personal_details, 
  public.vendor_companies, 
  public.vendor_documents
TO anon, authenticated;

-- 6. Future tables automatic privileges
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO postgres, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT ON TABLES TO anon, authenticated;
