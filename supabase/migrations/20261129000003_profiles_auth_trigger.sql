-- ============================================================================
-- DueQu Cloud Migration — Phase 2, Migration 003
-- Profiles Auto-Initialization Trigger Upgrade (Email + Google OAuth)
-- Target: Supabase PostgreSQL 15+
-- ============================================================================

-- Safely replace existing handle_new_user() in-place without dropping the live
-- auth.users trigger, preserving name, email, and avatar_url while adding
-- full_name, country, country_code, and default_currency.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_meta JSONB := COALESCE(NEW.raw_user_meta_data, '{}'::jsonb);
  v_name TEXT;
  v_full_name TEXT;
  v_avatar_url TEXT;
  v_country TEXT;
  v_country_code CHAR(2);
  v_currency CHAR(3);
BEGIN
  v_name := COALESCE(
    NULLIF(btrim(v_meta->>'name'), ''),
    NULLIF(btrim(v_meta->>'full_name'), ''),
    NULLIF(split_part(COALESCE(NEW.email, ''), '@', 1), ''),
    'DueQu Member'
  );

  v_full_name := COALESCE(
    NULLIF(btrim(v_meta->>'full_name'), ''),
    NULLIF(btrim(v_meta->>'name'), ''),
    v_name
  );

  v_avatar_url := NULLIF(btrim(v_meta->>'avatar_url'), '');
  v_country := COALESCE(NULLIF(btrim(v_meta->>'country'), ''), 'India');
  v_country_code := upper(left(COALESCE(NULLIF(btrim(v_meta->>'country_code'), ''), 'IN'), 2));
  v_currency := upper(left(COALESCE(
    NULLIF(btrim(v_meta->>'default_currency'), ''),
    NULLIF(btrim(v_meta->>'currency'), ''),
    'INR'
  ), 3));

  INSERT INTO public.profiles (
    id, name, full_name, email, avatar_url, country, country_code, default_currency
  ) VALUES (
    NEW.id, v_name, v_full_name, NEW.email, v_avatar_url, v_country, v_country_code, v_currency
  )
  ON CONFLICT (id) DO UPDATE SET
    name = COALESCE(NULLIF(btrim(public.profiles.name), ''), EXCLUDED.name),
    full_name = COALESCE(NULLIF(btrim(public.profiles.full_name), ''), EXCLUDED.full_name),
    email = COALESCE(NULLIF(btrim(public.profiles.email), ''), EXCLUDED.email),
    avatar_url = COALESCE(NULLIF(btrim(public.profiles.avatar_url), ''), EXCLUDED.avatar_url),
    country = COALESCE(NULLIF(btrim(public.profiles.country), ''), EXCLUDED.country),
    country_code = COALESCE(NULLIF(btrim(public.profiles.country_code), ''), EXCLUDED.country_code),
    default_currency = COALESCE(NULLIF(btrim(public.profiles.default_currency), ''), EXCLUDED.default_currency);

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

-- Only create trigger if missing (preserves existing on_auth_user_created without gap)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger
    WHERE tgname = 'on_auth_user_created'
      AND tgrelid = 'auth.users'::regclass
      AND NOT tgisinternal
  ) THEN
    CREATE TRIGGER on_auth_user_created
      AFTER INSERT ON auth.users
      FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
  END IF;
END $$;

-- Idempotent client-callable fallback for pre-existing auth.users
CREATE OR REPLACE FUNCTION public.ensure_profile_exists()
RETURNS public.profiles
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_profile public.profiles;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required.' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_profile FROM public.profiles WHERE id = v_user_id;
  IF FOUND THEN
    RETURN v_profile;
  END IF;

  INSERT INTO public.profiles (id, country, country_code, default_currency)
  VALUES (v_user_id, 'India', 'IN', 'INR')
  ON CONFLICT (id) DO NOTHING;

  SELECT * INTO v_profile FROM public.profiles WHERE id = v_user_id;
  RETURN v_profile;
END;
$$;

REVOKE ALL ON FUNCTION public.ensure_profile_exists() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.ensure_profile_exists() TO authenticated;
