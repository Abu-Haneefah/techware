-- Allow authenticated users (customers, vendors, super admins) to safely record
-- scoped system log events via a SECURITY DEFINER RPC, keep direct reads/writes
-- restricted to active super admins, and enable Realtime on system_logs.

ALTER TABLE public.system_logs ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.system_logs FROM anon;
GRANT SELECT ON public.system_logs TO authenticated;

CREATE OR REPLACE FUNCTION public.log_system_event(
  p_level VARCHAR(20) DEFAULT 'info',
  p_category VARCHAR(50) DEFAULT 'general',
  p_message TEXT DEFAULT '',
  p_related_entity_type VARCHAR(50) DEFAULT NULL,
  p_related_entity_id UUID DEFAULT NULL,
  p_ip_address TEXT DEFAULT NULL,
  p_user_agent TEXT DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_is_admin BOOLEAN := public.is_super_admin();
  v_level VARCHAR(20);
  v_category VARCHAR(50);
  v_message TEXT;
  v_ip INET := NULL;
  v_log_id UUID;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required to record system logs.';
  END IF;

  v_level := lower(trim(COALESCE(p_level, 'info')));
  IF v_level NOT IN ('debug', 'info', 'warning', 'error', 'critical') THEN
    v_level := 'info';
  END IF;

  v_category := lower(left(trim(COALESCE(p_category, 'general')), 50));
  IF v_category = '' THEN
    v_category := 'general';
  END IF;

  v_message := left(trim(COALESCE(p_message, '')), 1000);
  IF v_message = '' THEN
    RAISE EXCEPTION 'Log message cannot be empty.';
  END IF;

  IF NOT v_is_admin THEN
    IF v_category NOT IN ('auth', 'account', 'vendor', 'order') THEN
      RAISE EXCEPTION 'Category not allowed for this account.';
    END IF;
    IF v_level NOT IN ('info', 'warning') THEN
      v_level := 'info';
    END IF;
  END IF;

  IF NULLIF(trim(COALESCE(p_ip_address, '')), '') IS NOT NULL THEN
    BEGIN
      v_ip := trim(p_ip_address)::INET;
    EXCEPTION WHEN OTHERS THEN
      v_ip := NULL;
    END;
  END IF;

  INSERT INTO public.system_logs (
    level,
    category,
    message,
    user_id,
    ip_address,
    user_agent,
    related_entity_type,
    related_entity_id
  ) VALUES (
    v_level,
    v_category,
    v_message,
    v_user_id,
    v_ip,
    NULLIF(left(trim(COALESCE(p_user_agent, '')), 500), ''),
    NULLIF(left(trim(COALESCE(p_related_entity_type, '')), 50), ''),
    p_related_entity_id
  )
  RETURNING id INTO v_log_id;

  RETURN v_log_id;
END;
$$;

REVOKE ALL ON FUNCTION public.log_system_event(VARCHAR, VARCHAR, TEXT, VARCHAR, UUID, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.log_system_event(VARCHAR, VARCHAR, TEXT, VARCHAR, UUID, TEXT, TEXT) TO authenticated;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'system_logs'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.system_logs;
  END IF;
END $$;
