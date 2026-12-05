-- Unread-message reminders: send after 24 h instead of 48 h, and never to
-- people who turned email notifications off.
--
-- Half of all replies arrive within ~4 hours and a quarter take over a day, so
-- a 24 h reminder catches people while the conversation is still fresh. Each
-- message is still reminded about at most once (message_nudge_log), and each
-- person at most once per cooldown (24 h).
--
-- nudge_config and find_pending_nudges were created outside these migrations,
-- so each step is skipped if the object doesn't exist (local dev, previews).

DO $$
BEGIN
  IF to_regclass('public.nudge_config') IS NOT NULL THEN
    UPDATE public.nudge_config SET delay_hours = 24 WHERE id = 1;
  END IF;

  IF to_regprocedure('public.find_pending_nudges()') IS NOT NULL THEN
    -- Same body as production, plus: receiver must not have opted out of emails.
    -- CREATE OR REPLACE keeps the existing grants (service_role only).
    EXECUTE $fn$
CREATE OR REPLACE FUNCTION public.find_pending_nudges()
RETURNS TABLE(receiver_id uuid, receiver_email text, receiver_name text, unread_count bigint, sender_names text[], message_ids uuid[])
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public
AS $body$
  WITH config AS (
    SELECT activated_at, delay_hours, cooldown_hours
    FROM nudge_config
    WHERE id = 1 AND enabled = true
  ),
  eligible AS (
    SELECT m.id, m.receiver_id, m.sender_id
    FROM messages m
    CROSS JOIN config c
    WHERE
      m.created_at > c.activated_at
      AND m.created_at < now() - make_interval(hours => c.delay_hours)
      AND m.sender_id != m.receiver_id
      AND (m.read_by IS NULL OR NOT (m.receiver_id::text = ANY(m.read_by)))
      AND NOT EXISTS (
        SELECT 1 FROM message_nudge_log mnl WHERE mnl.message_id = m.id
      )
      AND EXISTS (
        SELECT 1 FROM profiles p
        WHERE p.id = m.receiver_id AND p.deleted_at IS NULL
          AND p.email_notifications IS NOT FALSE
      )
      AND EXISTS (
        SELECT 1 FROM profiles p
        WHERE p.id = m.sender_id AND p.deleted_at IS NULL
      )
      AND NOT EXISTS (
        SELECT 1 FROM message_nudge_log mnl
        WHERE mnl.receiver_id = m.receiver_id
          AND mnl.sent_at > now() - make_interval(hours => c.cooldown_hours)
      )
  )
  SELECT
    e.receiver_id,
    recv.email        AS receiver_email,
    COALESCE(recv.name, 'there') AS receiver_name,
    count(*)::bigint  AS unread_count,
    array_agg(DISTINCT COALESCE(sender.name, 'Someone')) AS sender_names,
    array_agg(e.id)   AS message_ids
  FROM eligible e
  JOIN profiles recv   ON recv.id = e.receiver_id
  JOIN profiles sender ON sender.id = e.sender_id
  WHERE recv.email IS NOT NULL
  GROUP BY e.receiver_id, recv.email, recv.name;
$body$;
$fn$;
  END IF;
END $$;

-- The new daily cap counts emails per receiver; the existing index is
-- (sender_id, receiver_id, sent_at), which can't serve that.
CREATE INDEX IF NOT EXISTS email_notification_log_receiver_sent_idx
  ON public.email_notification_log (receiver_id, sent_at DESC);
