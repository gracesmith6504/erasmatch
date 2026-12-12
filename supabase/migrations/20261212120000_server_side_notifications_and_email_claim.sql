-- 1. Notifications are created only by the database.
--
--    Browsers could insert a notification for any user with any title/body
--    (the policy only checked actor_id), so a blocked user could still put
--    messages like "verify your account at ..." in someone's bell. Profile-view
--    and city-join notifications now come from triggers, like direct messages
--    already do (notify_on_direct_message), with the text written here and
--    blocked pairs skipped. Clients can no longer insert notifications at all.

DROP POLICY IF EXISTS "Users can insert notifications as themselves" ON public.notifications;

-- True if either user has blocked the other.
CREATE OR REPLACE FUNCTION public.users_blocked(a uuid, b uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.blocked_users
    WHERE (blocker_id = a AND blocked_id = b)
       OR (blocker_id = b AND blocked_id = a)
  );
$$;
REVOKE EXECUTE ON FUNCTION public.users_blocked(uuid, uuid) FROM PUBLIC, anon, authenticated;

-- Someone viewed your profile (first view only: repeat views update the
-- existing profile_views row instead of inserting).
CREATE OR REPLACE FUNCTION public.notify_on_profile_view()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _viewer_name text;
BEGIN
  IF NEW.viewer_id = NEW.viewed_id OR public.users_blocked(NEW.viewer_id, NEW.viewed_id) THEN
    RETURN NEW;
  END IF;

  -- Viewers can delete and re-insert their view row; don't re-notify the same
  -- person about the same viewer more than once a week.
  IF EXISTS (
    SELECT 1 FROM notifications
    WHERE type = 'profile_view' AND user_id = NEW.viewed_id AND actor_id = NEW.viewer_id
      AND created_at > now() - interval '7 days'
  ) THEN
    RETURN NEW;
  END IF;

  SELECT COALESCE(NULLIF(name, ''), 'Someone') INTO _viewer_name
  FROM profiles WHERE id = NEW.viewer_id AND deleted_at IS NULL;
  IF NOT FOUND THEN
    RETURN NEW;
  END IF;

  INSERT INTO notifications (user_id, type, actor_id, reference_id, title, body)
  VALUES (NEW.viewed_id, 'profile_view', NEW.viewer_id, NEW.viewed_id::text,
          'Profile view', left(_viewer_name, 100) || ' viewed your profile');
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_profile_view_notify ON public.profile_views;
CREATE TRIGGER on_profile_view_notify
  AFTER INSERT ON public.profile_views
  FOR EACH ROW EXECUTE FUNCTION public.notify_on_profile_view();

-- Someone posted in a city chat for the first time: tell the people who've
-- posted there before (only in small groups, < 50 members, as before).
CREATE OR REPLACE FUNCTION public.notify_on_city_join()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _name text;
  _members int;
BEGIN
  -- Only on the sender's first ever message in this city.
  IF EXISTS (
    SELECT 1 FROM city_messages
    WHERE city_name = NEW.city_name AND sender_id = NEW.sender_id AND id <> NEW.id
  ) THEN
    RETURN NEW;
  END IF;

  -- Posting, deleting and posting again would otherwise re-announce the join.
  IF EXISTS (
    SELECT 1 FROM notifications
    WHERE type = 'city_join' AND actor_id = NEW.sender_id AND reference_id = NEW.city_name
  ) THEN
    RETURN NEW;
  END IF;

  SELECT COALESCE(NULLIF(name, ''), 'A new student') INTO _name
  FROM profiles WHERE id = NEW.sender_id AND deleted_at IS NULL;
  IF NOT FOUND THEN
    RETURN NEW;
  END IF;

  SELECT count(DISTINCT sender_id) INTO _members
  FROM city_messages WHERE city_name = NEW.city_name AND sender_id <> NEW.sender_id;
  IF _members = 0 OR _members >= 50 THEN
    RETURN NEW;
  END IF;

  INSERT INTO notifications (user_id, type, actor_id, reference_id, title, body)
  SELECT DISTINCT cm.sender_id, 'city_join', NEW.sender_id, NEW.city_name,
         'New student in your city',
         left(_name, 100) || ' joined the ' || left(NEW.city_name, 100) || ' group'
  FROM city_messages cm
  JOIN profiles p ON p.id = cm.sender_id AND p.deleted_at IS NULL
  WHERE cm.city_name = NEW.city_name
    AND cm.sender_id <> NEW.sender_id
    AND NOT public.users_blocked(cm.sender_id, NEW.sender_id);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_city_message_notify_join ON public.city_messages;
CREATE TRIGGER on_city_message_notify_join
  AFTER INSERT ON public.city_messages
  FOR EACH ROW EXECUTE FUNCTION public.notify_on_city_join();

CREATE INDEX IF NOT EXISTS city_messages_city_sender_idx
  ON public.city_messages (city_name, sender_id);

-- 2. Reserve an instant message email slot in one step.
--
--    send-message-notification used to check the rate limits, send, and only
--    then write the log row, so two messages a second apart both passed the
--    checks and both emailed. This takes a per-receiver lock, checks the pair
--    cooldown and daily cap, and writes the log row before the email is sent.
--    The function deletes the row again if the email provider rejects it.
CREATE OR REPLACE FUNCTION public.claim_message_email(
  p_sender_id text,
  p_receiver_id text,
  p_cooldown_minutes int,
  p_daily_cap int
)
RETURNS TABLE (claim_id uuid, reason text)
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('message_email:' || p_receiver_id));

  IF EXISTS (
    SELECT 1 FROM email_notification_log
    WHERE sender_id = p_sender_id AND receiver_id = p_receiver_id
      AND sent_at > now() - make_interval(mins => p_cooldown_minutes)
  ) THEN
    RETURN QUERY SELECT NULL::uuid, 'rate_limited'::text;
    RETURN;
  END IF;

  IF (
    SELECT count(*) FROM email_notification_log
    WHERE receiver_id = p_receiver_id AND sent_at > now() - interval '24 hours'
  ) >= p_daily_cap THEN
    RETURN QUERY SELECT NULL::uuid, 'daily_cap'::text;
    RETURN;
  END IF;

  RETURN QUERY
    INSERT INTO email_notification_log (sender_id, receiver_id)
    VALUES (p_sender_id, p_receiver_id)
    RETURNING id, NULL::text;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.claim_message_email(text, text, int, int) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_message_email(text, text, int, int) TO service_role;

-- Safety check: no client-facing INSERT policy may remain on notifications
-- (e.g. one created in the dashboard under another name).
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'notifications'
      AND cmd IN ('INSERT', 'ALL')
      AND roles && ARRAY['authenticated', 'anon', 'public']::name[]
  ) THEN
    RAISE EXCEPTION 'notifications still has a client INSERT policy';
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS notifications_dedupe_idx
  ON public.notifications (actor_id, type, reference_id);
