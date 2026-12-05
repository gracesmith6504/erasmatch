-- Security review, Dec 2026.
--
-- 1. find_pending_nudges() is SECURITY DEFINER and returned the email, name and
--    unread-message details of users with unread messages. It was executable by
--    anyone holding the public anon key. Only the send-nudge-email edge function
--    (service role) needs it.
REVOKE EXECUTE ON FUNCTION public.find_pending_nudges() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.find_pending_nudges() TO service_role;

-- 2. Helper functions only signed-in users need. Functions are executable by
--    PUBLIC by default, so revoke from PUBLIC and grant back explicitly.
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.is_blocked(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_blocked(uuid) TO authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.mark_thread_read(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.mark_thread_read(uuid) TO authenticated, service_role;

-- 3. City and group chats were readable without signing in (policies granted
--    SELECT to the public role). Signed-in users keep their existing read policy.
DROP POLICY IF EXISTS "Anyone can read city messages" ON public.city_messages;
DROP POLICY IF EXISTS "Anyone can view group messages" ON public.group_messages;

-- 4. A second, older INSERT policy on messages let a blocked user keep sending
--    direct messages: permissive policies are OR-ed, so it bypassed the
--    is_blocked() check in "Users can send messages as themselves".
DROP POLICY IF EXISTS "Allow users to send messages as themselves" ON public.messages;

-- Safety check: abort if the lock-down did not fully apply.
DO $$
DECLARE bad text;
BEGIN
  SELECT string_agg(tablename||': '||policyname, ', ') INTO bad
  FROM pg_policies
  WHERE schemaname='public'
    AND ((tablename IN ('city_messages','group_messages') AND cmd IN ('SELECT','ALL')
          AND roles @> ARRAY['public']::name[])
      OR (tablename='messages' AND cmd IN ('INSERT','ALL')
          AND policyname <> 'Users can send messages as themselves'));
  IF bad IS NOT NULL THEN
    RAISE EXCEPTION 'Lockdown incomplete, policies still present: %', bad;
  END IF;
  IF has_function_privilege('anon','public.find_pending_nudges()','EXECUTE')
     OR has_function_privilege('authenticated','public.find_pending_nudges()','EXECUTE')
     OR has_function_privilege('anon','public.has_role(uuid,public.app_role)','EXECUTE')
     OR has_function_privilege('anon','public.is_blocked(uuid)','EXECUTE') THEN
    RAISE EXCEPTION 'Lockdown incomplete: anon/authenticated still has EXECUTE';
  END IF;
END $$;
