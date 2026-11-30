-- Run manually in the Supabase SQL editor as the project database owner.
-- Create the Auth user first, then replace the email below with that account.
-- Do not add Auth passwords or service-role keys to this file or the repository.
DO $$
DECLARE
  target_email TEXT := lower('techware9ja@gmail.com');
  matching_profiles INT;
BEGIN
  IF target_email = 'techware9ja@gmail.com' THEN
    RAISE EXCEPTION 'Edit target_email in supabase/bootstrap_super_admin.sql before running.';
  END IF;

  SELECT count(*) INTO matching_profiles
  FROM public.profiles
  WHERE lower(email) = target_email;

  IF matching_profiles <> 1 THEN
    RAISE EXCEPTION 'Expected exactly one existing profile for %, found %.', target_email, matching_profiles;
  END IF;

  -- Role self-change is blocked by this trigger during normal app sessions.
  -- Temporarily disable only that trigger for this owner-run bootstrap.
  EXECUTE 'ALTER TABLE public.profiles DISABLE TRIGGER on_profile_role_update';
  UPDATE public.profiles SET role = 'super_admin', is_active = true
  WHERE lower(email) = target_email;
  EXECUTE 'ALTER TABLE public.profiles ENABLE TRIGGER on_profile_role_update';
END $$;
