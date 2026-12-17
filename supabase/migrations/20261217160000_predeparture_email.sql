-- Pre-departure email: about a week before someone's arrival date, email them
-- who else is landing in their city around the same time, a link to say hi,
-- and an eSIM tip. Sent by the send-predeparture-email edge function, which a
-- daily cron job calls (see the APPLY notebook; the job needs the vault key).

-- One email per person per arrival date. The function inserts here BEFORE
-- sending (claiming the slot) and deletes the row if the send fails.
CREATE TABLE IF NOT EXISTS public.predeparture_email_log (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  arrival_date date NOT NULL,
  sent_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, arrival_date)
);
ALTER TABLE public.predeparture_email_log ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.predeparture_email_log FROM anon, authenticated;
GRANT ALL ON public.predeparture_email_log TO service_role;

-- Who should get the email today: arrival 5 to 9 days from now (a window, so a
-- missed daily run still catches people), opted in, not yet emailed for this
-- arrival date. Includes how many others land in the same city within three
-- weeks either side, and up to three of their first names (most recently
-- active first, skipping anyone whose exchange is already over).
CREATE OR REPLACE FUNCTION public.find_predeparture_recipients(p_limit int DEFAULT 50)
RETURNS TABLE (
  user_id uuid,
  email text,
  first_name text,
  city text,
  country text,
  arrival_date date,
  days_until int,
  others_count bigint,
  other_names text[]
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    p.id,
    p.email,
    COALESCE(NULLIF(split_part(btrim(p.name), ' ', 1), ''), 'there'),
    p.city,
    u.country,
    p.arrival_date,
    (p.arrival_date - current_date)::int,
    o.cnt,
    o.names
  FROM profiles p
  LEFT JOIN LATERAL (
    SELECT un.country FROM universities un
    WHERE un.name = p.university AND un.country IS NOT NULL
    LIMIT 1
  ) u ON true
  CROSS JOIN LATERAL (
    SELECT
      count(*) AS cnt,
      (array_agg(x.first_name ORDER BY x.last_active_at DESC NULLS LAST)
        FILTER (WHERE x.first_name <> ''))[1:3] AS names
    FROM (
      SELECT split_part(btrim(q.name), ' ', 1) AS first_name, q.last_active_at
      FROM profiles q
      WHERE q.city = p.city
        AND q.id <> p.id
        AND q.deleted_at IS NULL
        AND q.arrival_date BETWEEN p.arrival_date - 21 AND p.arrival_date + 21
        AND (q.departure_date IS NULL OR q.departure_date >= current_date)
        AND NOT EXISTS (
          SELECT 1 FROM blocked_users b
          WHERE (b.blocker_id = p.id AND b.blocked_id = q.id)
             OR (b.blocker_id = q.id AND b.blocked_id = p.id)
        )
    ) x
  ) o
  WHERE p.deleted_at IS NULL
    AND p.email IS NOT NULL
    AND p.email_notifications IS NOT FALSE
    AND p.city IS NOT NULL AND p.city <> ''
    AND p.arrival_date BETWEEN current_date + 5 AND current_date + 9
    AND NOT EXISTS (
      SELECT 1 FROM predeparture_email_log l
      WHERE l.user_id = p.id AND l.arrival_date = p.arrival_date
    )
  ORDER BY p.arrival_date
  LIMIT GREATEST(1, LEAST(p_limit, 200));
$$;

REVOKE EXECUTE ON FUNCTION public.find_predeparture_recipients(int) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.find_predeparture_recipients(int) TO service_role;
