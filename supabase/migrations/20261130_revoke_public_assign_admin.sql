-- The admin assignment helper is intended for trusted database operators only.
-- Revoke its default PUBLIC grant and explicit client-role grants.
DO $$
BEGIN
  IF to_regprocedure('public.assign_admin(text)') IS NOT NULL THEN
    EXECUTE 'REVOKE ALL ON FUNCTION public.assign_admin(text) FROM PUBLIC, anon, authenticated';
  END IF;
END
$$;
