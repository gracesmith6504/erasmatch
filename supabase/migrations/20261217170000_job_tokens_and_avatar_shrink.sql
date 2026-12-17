-- 1. Purpose-limited job tokens.
--
-- Scheduled jobs created from the dashboard SQL editor can read the service
-- role key from vault; jobs created any other way can't. A job token lets a
-- cron job (or a one-off call) trigger ONE specific edge function: the
-- function checks the token against this table for its own purpose and expiry.
-- A leaked token can only re-trigger that job early, which is harmless for the
-- jobs that use it (they are idempotent and only act on rows that are due).
CREATE TABLE IF NOT EXISTS public.job_tokens (
  token text PRIMARY KEY CHECK (length(token) >= 32),
  purpose text NOT NULL,
  expires_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.job_tokens ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.job_tokens FROM anon, authenticated;
GRANT SELECT ON public.job_tokens TO service_role;

-- Every swap is logged, so it can be undone (old files are kept).
CREATE TABLE IF NOT EXISTS public.avatar_shrink_log (
  user_id uuid NOT NULL,
  old_url text NOT NULL,
  new_url text,
  old_bytes bigint,
  new_bytes bigint,
  status text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, old_url)
);
ALTER TABLE public.avatar_shrink_log ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.avatar_shrink_log FROM anon, authenticated;
GRANT ALL ON public.avatar_shrink_log TO service_role;

-- 2. Oversized avatars (uploaded before compression existed). Lists profile
-- photos over p_min_bytes so the shrink-avatars function can replace them with
-- a 512px copy. Read-only; service role only.
CREATE OR REPLACE FUNCTION public.list_big_avatars(p_min_bytes bigint DEFAULT 307200, p_limit int DEFAULT 20)
RETURNS TABLE (user_id uuid, avatar_url text, object_name text, size_bytes bigint, mimetype text)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, storage
AS $$
  SELECT p.id, p.avatar_url, o.name, (o.metadata->>'size')::bigint, o.metadata->>'mimetype'
  FROM profiles p
  JOIN storage.objects o
    ON o.bucket_id = 'avatars'
   AND p.avatar_url = 'https://ceoflcktscennfmmdrvp.supabase.co/storage/v1/object/public/avatars/' || o.name
  WHERE p.deleted_at IS NULL
    AND (o.metadata->>'size')::bigint >= p_min_bytes
    AND NOT EXISTS (SELECT 1 FROM avatar_shrink_log l WHERE l.user_id = p.id AND l.old_url = p.avatar_url)
  ORDER BY (o.metadata->>'size')::bigint DESC
  LIMIT GREATEST(1, LEAST(p_limit, 50));
$$;

REVOKE EXECUTE ON FUNCTION public.list_big_avatars(bigint, int) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.list_big_avatars(bigint, int) TO service_role;
