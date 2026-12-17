-- Reports that survive the reported account being deleted.
--
-- Until now a report was just a flag on blocked_users, whose rows are deleted
-- (ON DELETE CASCADE) when either account is deleted. A creep could message
-- people, get reported, delete their account, and the report would vanish.
-- user_reports has no foreign key to the reported user and keeps a snapshot of
-- who they were and what they sent the reporter, so the owner can follow up
-- (e.g. ban the email if they sign up again).

CREATE TABLE IF NOT EXISTS public.user_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  reported_id uuid NOT NULL,
  reported_name text,
  reported_email text,
  reason text NOT NULL CHECK (reason IN ('harassment', 'sexual', 'spam', 'underage', 'other')),
  details text CHECK (details IS NULL OR length(details) <= 1000),
  -- Up to the last 10 direct messages the reported user sent the reporter.
  evidence jsonb NOT NULL DEFAULT '[]'::jsonb,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'actioned', 'dismissed')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS user_reports_reported_idx ON public.user_reports (reported_id, created_at DESC);
CREATE INDEX IF NOT EXISTS user_reports_reporter_idx ON public.user_reports (reporter_id, created_at DESC);
CREATE INDEX IF NOT EXISTS user_reports_open_idx ON public.user_reports (created_at DESC) WHERE status = 'open';

-- Only the owner (admin role) can read reports; nobody writes directly.
ALTER TABLE public.user_reports ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.user_reports FROM anon, authenticated;
GRANT SELECT, UPDATE ON public.user_reports TO authenticated;
DROP POLICY IF EXISTS "Admins can read reports" ON public.user_reports;
CREATE POLICY "Admins can read reports"
  ON public.user_reports FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Admins can update reports" ON public.user_reports;
CREATE POLICY "Admins can update reports"
  ON public.user_reports FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Report someone. Also blocks them for the reporter.
CREATE OR REPLACE FUNCTION public.report_user(p_reported_id uuid, p_reason text, p_details text DEFAULT NULL)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _me uuid := auth.uid();
  _details text := NULLIF(left(btrim(coalesce(p_details, '')), 1000), '');
BEGIN
  IF _me IS NULL THEN
    RAISE EXCEPTION 'not signed in' USING ERRCODE = '42501';
  END IF;
  IF p_reported_id IS NULL OR p_reported_id = _me THEN
    RAISE EXCEPTION 'invalid report' USING ERRCODE = '22023';
  END IF;
  IF p_reason NOT IN ('harassment', 'sexual', 'spam', 'underage', 'other') THEN
    RAISE EXCEPTION 'invalid reason' USING ERRCODE = '22023';
  END IF;

  -- Abuse limits: one report per person per day, and 10 reports a day in total.
  IF EXISTS (
    SELECT 1 FROM user_reports
    WHERE reporter_id = _me AND reported_id = p_reported_id
      AND created_at > now() - interval '24 hours'
  ) THEN
    RETURN; -- already reported recently; treat as success
  END IF;
  IF (
    SELECT count(*) FROM user_reports
    WHERE reporter_id = _me AND created_at > now() - interval '24 hours'
  ) >= 10 THEN
    RAISE EXCEPTION 'too many reports today' USING ERRCODE = '54000';
  END IF;

  INSERT INTO user_reports (reporter_id, reported_id, reported_name, reported_email, reason, details, evidence)
  SELECT
    _me,
    p_reported_id,
    p.name,
    p.email,
    p_reason,
    _details,
    COALESCE((
      SELECT jsonb_agg(jsonb_build_object('at', m.created_at, 'text', left(m.content, 500)) ORDER BY m.created_at)
      FROM (
        SELECT created_at, content FROM messages
        WHERE sender_id = p_reported_id AND receiver_id = _me
        ORDER BY created_at DESC
        LIMIT 10
      ) m
    ), '[]'::jsonb)
  FROM (SELECT 1) one
  LEFT JOIN profiles p ON p.id = p_reported_id;

  -- blocked_users references auth.users, so skip the block if the account is
  -- already gone (the report above is still kept).
  IF EXISTS (SELECT 1 FROM auth.users WHERE id = p_reported_id) THEN
    INSERT INTO blocked_users (blocker_id, blocked_id, reason, reported)
    VALUES (_me, p_reported_id, _details, true)
    ON CONFLICT (blocker_id, blocked_id) DO UPDATE SET reported = true, reason = COALESCE(EXCLUDED.reason, blocked_users.reason);
  END IF;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.report_user(uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.report_user(uuid, text, text) TO authenticated;
