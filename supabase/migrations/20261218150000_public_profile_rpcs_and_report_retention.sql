-- get_landing_page_profiles returned the first name, photo and city of the 12
-- newest members to anyone (anon), and nothing in the app uses it any more.
-- Take it away from the public API rather than leave personal data exposed.
REVOKE EXECUTE ON FUNCTION public.get_landing_page_profiles() FROM anon, authenticated, PUBLIC;

-- The signed-out homepage only needs photos for its avatar row, not names or
-- home countries. Give it a photo-only function and keep the fuller one
-- (first name, photo, country) for signed-in members, where onboarding uses it.
CREATE OR REPLACE FUNCTION public.get_featured_avatars()
RETURNS TABLE (avatar_url text)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT p.avatar_url
  FROM public.profiles p
  WHERE p.deleted_at IS NULL
    AND p.featured = true
    AND p.avatar_url IS NOT NULL
  ORDER BY p.created_at DESC
  LIMIT 10;
$$;
REVOKE EXECUTE ON FUNCTION public.get_featured_avatars() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_featured_avatars() TO anon, authenticated;

REVOKE EXECUTE ON FUNCTION public.get_featured_activity_profiles() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_featured_activity_profiles() TO authenticated;

-- Reports keep a snapshot of the reported person (name, email, messages) after
-- account deletion. Don't keep closed ones forever: delete them 12 months after
-- they were made. Open reports stay until someone deals with them.
CREATE OR REPLACE FUNCTION public.purge_old_user_reports()
RETURNS integer
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  WITH gone AS (
    DELETE FROM public.user_reports
    WHERE status <> 'open' AND created_at < now() - interval '12 months'
    RETURNING 1
  )
  SELECT count(*)::int FROM gone;
$$;
REVOKE EXECUTE ON FUNCTION public.purge_old_user_reports() FROM PUBLIC, anon, authenticated;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
    PERFORM cron.schedule('purge-old-user-reports', '29 3 * * *',
                          'SELECT public.purge_old_user_reports()');
  ELSE
    RAISE WARNING 'pg_cron is missing: schedule public.purge_old_user_reports() daily some other way';
  END IF;
END $$;
