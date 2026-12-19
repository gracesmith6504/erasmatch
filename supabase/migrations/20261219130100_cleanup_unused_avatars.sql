-- Part B: remove profile photos no profile uses any more, now and then daily.
-- This permanently deletes those files (old photos and photos of deleted accounts).

CREATE OR REPLACE FUNCTION public.list_orphan_avatars(p_limit int DEFAULT 100)
RETURNS TABLE(name text) LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT o.name FROM storage.objects o
  WHERE o.bucket_id = 'avatars'
    AND o.created_at < now() - interval '1 day'
    AND NOT EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.deleted_at IS NULL AND p.avatar_url LIKE '%/avatars/' || o.name)
  ORDER BY o.created_at
  LIMIT greatest(1, least(p_limit, 500));
$$;
REVOKE EXECUTE ON FUNCTION public.list_orphan_avatars(int) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.list_orphan_avatars(int) TO service_role;

DO $$
DECLARE
  t text := replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '');
  sid uuid;
BEGIN
  SELECT id INTO sid FROM vault.secrets WHERE name = 'CLEANUP_AVATARS_JOB_TOKEN';
  IF sid IS NULL THEN
    PERFORM vault.create_secret(t, 'CLEANUP_AVATARS_JOB_TOKEN');
  ELSE
    PERFORM vault.update_secret(sid, t);
  END IF;
  DELETE FROM public.job_tokens WHERE purpose = 'cleanup-avatars';
  INSERT INTO public.job_tokens (token, purpose) VALUES (t, 'cleanup-avatars');
END $$;

SELECT cron.unschedule(jobid) FROM cron.job WHERE jobname = 'cleanup-avatars';
SELECT cron.schedule('cleanup-avatars', '41 4 * * *', $c$
  SELECT net.http_post(
    url := 'https://ceoflcktscennfmmdrvp.supabase.co/functions/v1/cleanup-avatars',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-job-token',
      (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'CLEANUP_AVATARS_JOB_TOKEN' LIMIT 1)),
    body := '{"limit": 500}'::jsonb, timeout_milliseconds := 120000);
$c$);
