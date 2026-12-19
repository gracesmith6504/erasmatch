-- Security audit fixes, 19 Dec 2026 (see the audit notes in the PR).
-- Part A: permissions and privacy. Safe to re-run.

-- 1. New functions are no longer callable by everyone by default.
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE EXECUTE ON FUNCTIONS FROM public, anon, authenticated;

-- Trigger functions never need to be callable through the API.
DO $$
DECLARE f text;
BEGIN
  FOREACH f IN ARRAY ARRAY[
    'public.trigger_send_welcome_email()', 'public.notify_on_direct_message()',
    'public.notify_on_profile_view()', 'public.notify_on_city_join()',
    'public.enforce_profile_protected_columns()', 'public.set_profile_city_from_university()',
    'public.join_group_by_slug()']
  LOOP
    IF to_regprocedure(f) IS NOT NULL THEN
      EXECUTE format('REVOKE EXECUTE ON FUNCTION %s FROM public, anon, authenticated', f);
    END IF;
  END LOOP;
END $$;

-- Public page helpers: explicit grants instead of the implicit PUBLIC one.
REVOKE EXECUTE ON FUNCTION public.get_featured_avatars(), public.get_city_stats(text),
  public.get_city_preview_avatars(text), public.get_referrer_profile(text) FROM public;
GRANT EXECUTE ON FUNCTION public.get_featured_avatars(), public.get_city_stats(text),
  public.get_city_preview_avatars(text), public.get_referrer_profile(text) TO anon, authenticated;

-- 2. Table rights the API never uses.
DO $$
DECLARE t text;
BEGIN
  FOR t IN SELECT c.relname FROM pg_class c WHERE c.relnamespace = 'public'::regnamespace AND c.relkind = 'r'
  LOOP
    EXECUTE format('REVOKE TRUNCATE, REFERENCES, TRIGGER ON public.%I FROM anon, authenticated', t);
  END LOOP;
END $$;
REVOKE ALL ON public.job_tokens, public.nudge_config, public.message_nudge_log FROM anon, authenticated;

-- 3. Admin can no longer read or edit private messages, and has_role only
--    answers for the person asking (so nobody can look up who the admin is).
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT _user_id = auth.uid()
     AND EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

DROP POLICY IF EXISTS "Allow users to read their own messages" ON public.messages;
DROP POLICY IF EXISTS "Users can read own messages" ON public.messages;
CREATE POLICY "Users can read own messages" ON public.messages
  FOR SELECT TO authenticated
  USING (auth.uid() = sender_id OR auth.uid() = receiver_id);
DROP POLICY IF EXISTS "Admins can update messages" ON public.messages;

DROP POLICY IF EXISTS "Users can insert their own city messages" ON public.city_messages;
DROP POLICY IF EXISTS "Users can create their own group messages" ON public.group_messages;

-- 4. Logged-out visitors only see photos of members who agreed to be featured,
--    and invite links show a first name only.
CREATE OR REPLACE FUNCTION public.get_city_preview_avatars(_city_name text)
RETURNS TABLE(avatar_url text) LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT p.avatar_url FROM public.profiles p
  WHERE p.city = _city_name AND p.deleted_at IS NULL AND p.avatar_url IS NOT NULL
    AND p.featured IS TRUE
  ORDER BY p.created_at DESC LIMIT 8;
$$;

CREATE OR REPLACE FUNCTION public.get_referrer_profile(_ref_code text)
RETURNS TABLE(first_name text, avatar_url text) LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT split_part(name, ' ', 1), NULL::text
  FROM public.profiles
  WHERE ref_code = _ref_code AND deleted_at IS NULL AND name IS NOT NULL
  LIMIT 1;
$$;

-- created_at can't be changed by users (it orders the "new members" lists).
CREATE OR REPLACE FUNCTION public.enforce_profile_protected_columns()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  -- Own folder, single plain file name: no query strings, %-encoding or
  -- subpaths.
  avatar_pattern text :=
    '^https://ceoflcktscennfmmdrvp\.supabase\.co/storage/v1/object/public/avatars/'
    || NEW.id::text || '/[A-Za-z0-9._-]+$';
  violation text := NULL;
BEGIN
  IF auth.role() IS DISTINCT FROM 'authenticated' THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    NEW.created_at := now();
    IF NEW.featured IS TRUE THEN
      violation := 'featured cannot be set';
    ELSIF NEW.email IS NOT NULL
          AND lower(NEW.email) IS DISTINCT FROM lower(auth.jwt() ->> 'email') THEN
      violation := 'email must match your account email';
    ELSIF NEW.avatar_url IS NOT NULL
          AND NEW.avatar_url !~ avatar_pattern THEN
      violation := 'avatar_url must point to your own uploaded avatar';
    ELSIF NEW.invited_by IS NOT NULL AND NEW.invited_by = NEW.ref_code THEN
      violation := 'invited_by cannot be your own ref_code';
    ELSIF NEW.ref_code IS NOT NULL AND EXISTS (
            SELECT 1 FROM public.profiles p
            WHERE p.ref_code = NEW.ref_code AND p.id <> NEW.id) THEN
      violation := 'ref_code is already taken';
    END IF;

  ELSE -- UPDATE
    IF NEW.featured IS DISTINCT FROM OLD.featured THEN
      violation := 'featured cannot be changed';
    ELSIF NEW.email IS DISTINCT FROM OLD.email THEN
      violation := 'email cannot be changed here';
    ELSIF NEW.deleted_at IS DISTINCT FROM OLD.deleted_at THEN
      violation := 'deleted_at cannot be changed';
    ELSIF NEW.created_at IS DISTINCT FROM OLD.created_at THEN
      violation := 'created_at cannot be changed';
    ELSIF OLD.onboarding_complete IS TRUE AND NEW.onboarding_complete IS NOT TRUE THEN
      violation := 'onboarding_complete cannot be reset';
    ELSIF NEW.ref_code IS DISTINCT FROM OLD.ref_code AND OLD.ref_code IS NOT NULL THEN
      violation := 'ref_code can only be set once';
    ELSIF NEW.ref_code IS DISTINCT FROM OLD.ref_code AND EXISTS (
            SELECT 1 FROM public.profiles p
            WHERE p.ref_code = NEW.ref_code AND p.id <> NEW.id) THEN
      violation := 'ref_code is already taken';
    ELSIF NEW.privacy_consent_at IS DISTINCT FROM OLD.privacy_consent_at
          AND OLD.privacy_consent_at IS NOT NULL THEN
      violation := 'privacy_consent_at can only be set once';
    ELSIF NEW.invited_by IS DISTINCT FROM OLD.invited_by
          AND OLD.invited_by IS NOT NULL THEN
      violation := 'invited_by can only be set once';
    ELSIF NEW.invited_by IS DISTINCT FROM OLD.invited_by
          AND OLD.onboarding_complete IS TRUE THEN
      violation := 'invited_by can only be set during signup';
    ELSIF NEW.invited_by IS DISTINCT FROM OLD.invited_by
          AND NEW.invited_by = NEW.ref_code THEN
      violation := 'invited_by cannot be your own ref_code';
    ELSIF NEW.avatar_url IS DISTINCT FROM OLD.avatar_url
          AND NEW.avatar_url IS NOT NULL
          AND NEW.avatar_url !~ avatar_pattern THEN
      violation := 'avatar_url must point to your own uploaded avatar';
    END IF;
  END IF;

  -- Only look up the admin role when something would actually be rejected,
  -- so the frequent last_active_at updates stay cheap.
  IF violation IS NOT NULL AND NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Profile update rejected: %', violation
      USING ERRCODE = '42501'; -- insufficient_privilege
  END IF;

  RETURN NEW;
END;
$$;

-- 5. Reactions on private messages are only visible to the two people in them.
DROP POLICY IF EXISTS "Anyone can read reactions" ON public.message_reactions;
DROP POLICY IF EXISTS "Read reactions you can see" ON public.message_reactions;
CREATE POLICY "Read reactions you can see" ON public.message_reactions
  FOR SELECT TO authenticated
  USING (
    message_type <> 'direct'
    OR EXISTS (SELECT 1 FROM public.messages m
               WHERE m.id = message_reactions.message_id
                 AND (m.sender_id = auth.uid() OR m.receiver_id = auth.uid())));
DROP POLICY IF EXISTS "Users can add reactions" ON public.message_reactions;
CREATE POLICY "Users can add reactions" ON public.message_reactions
  FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND (message_type <> 'direct'
         OR EXISTS (SELECT 1 FROM public.messages m
                    WHERE m.id = message_reactions.message_id
                      AND (m.sender_id = auth.uid() OR m.receiver_id = auth.uid()))));

-- 6. Photo uploads: 5 MB per file, at most 10 files per person, images only.
UPDATE storage.buckets SET file_size_limit = 5242880 WHERE id IN ('avatars', 'public-assets');

CREATE OR REPLACE FUNCTION public.avatar_file_count(p_uid uuid)
RETURNS int LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT count(*)::int FROM storage.objects
  WHERE bucket_id = 'avatars' AND (storage.foldername(name))[1] = p_uid::text
$$;
REVOKE EXECUTE ON FUNCTION public.avatar_file_count(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.avatar_file_count(uuid) TO authenticated;

DROP POLICY IF EXISTS "Users can upload own avatar" ON storage.objects;
DROP POLICY IF EXISTS "Allow users to upload avatars" ON storage.objects;
CREATE POLICY "Users can upload own avatar" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
    AND lower(storage.extension(name)) IN ('webp','jpg','jpeg','jfif','png','gif','avif','heic','heif')
    AND public.avatar_file_count(auth.uid()) < 10);
DROP POLICY IF EXISTS "Allow users to update their own avatars" ON storage.objects;

-- 7. Only the database itself can make outgoing web requests.
REVOKE USAGE ON SCHEMA net FROM anon, authenticated;
REVOKE ALL ON ALL TABLES IN SCHEMA net FROM public, anon, authenticated;
REVOKE EXECUTE ON ALL FUNCTIONS IN SCHEMA net FROM public, anon, authenticated;

-- 8. Fixed search_path on helper functions.
DO $$
DECLARE f text;
BEGIN
  FOREACH f IN ARRAY ARRAY['public.app_uni_norm(text)', 'public.clean_city(text)',
                           'public.normalize_text(text)', 'public.set_profile_city_from_university()']
  LOOP
    IF to_regprocedure(f) IS NOT NULL THEN
      EXECUTE format('ALTER FUNCTION %s SET search_path = public, pg_temp', f);
    END IF;
  END LOOP;
END $$;

-- 9. New secret token for the daily pre-departure email job, kept in Vault
--    (the old one was stored in plain text in the cron command).
DO $$
DECLARE
  t text := replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '');
  sid uuid;
BEGIN
  SELECT id INTO sid FROM vault.secrets WHERE name = 'PREDEPARTURE_JOB_TOKEN';
  IF sid IS NULL THEN
    PERFORM vault.create_secret(t, 'PREDEPARTURE_JOB_TOKEN');
  ELSE
    PERFORM vault.update_secret(sid, t);
  END IF;
  UPDATE public.job_tokens SET token = t WHERE purpose = 'predeparture';
END $$;

SELECT cron.alter_job(
  (SELECT jobid FROM cron.job WHERE jobname = 'predeparture-email'),
  command := $c$
    SELECT net.http_post(
      url := 'https://ceoflcktscennfmmdrvp.supabase.co/functions/v1/send-predeparture-email',
      headers := jsonb_build_object('Content-Type', 'application/json', 'x-job-token',
        (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'PREDEPARTURE_JOB_TOKEN' LIMIT 1)),
      body := '{}'::jsonb, timeout_milliseconds := 120000);
  $c$);
