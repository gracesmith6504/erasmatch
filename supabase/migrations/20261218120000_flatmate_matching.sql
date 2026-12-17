-- Flatmate matching.
--
-- Students heading to the same city can say they're looking for a flatmate
-- (or have a room to fill) and see each other, ranked by move-in date,
-- budget and a few habits. One listing per user.
--
-- Privacy model
--   * flatmate_listings is readable only by its owner (RLS). Everyone else
--     sees listings only through the SECURITY DEFINER functions below, which
--     never return gender or live_with.
--   * gender / live_with are a mutual filter that is never displayed:
--     someone who only wants to live with women is shown only to women and
--     only sees women. A null gender matches only people who said "anyone".
--     A filter like this can always be probed a little (whether someone
--     appears says something), so the UI says so, and the rules below keep
--     probing slow and visible:
--       - you only see other listings while your own is live ('looking') in
--         the same city, so you can't browse without being seen;
--       - gender / live_with can change once a day, even across delete and
--         re-create;
--       - a search can move to another city once a day.
--   * Only timestamps are kept outside the listing (flatmate_pref_log), so
--     deleting a search deletes the gender data with it.
--
-- Safe to run more than once.

-- ---------------------------------------------------------------------------
-- City key: normalize_text plus the local spellings people type.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.flatmate_city_key(t text)
RETURNS text
LANGUAGE sql
IMMUTABLE PARALLEL SAFE
SET search_path = public, pg_temp
AS $$
  SELECT CASE k
    WHEN 'lisboa' THEN 'lisbon'
    WHEN 'lisbonne' THEN 'lisbon'
    WHEN 'oporto' THEN 'porto'
    WHEN 'milano' THEN 'milan'
    WHEN 'roma' THEN 'rome'
    WHEN 'firenze' THEN 'florence'
    WHEN 'napoli' THEN 'naples'
    WHEN 'torino' THEN 'turin'
    WHEN 'venezia' THEN 'venice'
    WHEN 'genova' THEN 'genoa'
    WHEN 'padova' THEN 'padua'
    WHEN 'wien' THEN 'vienna'
    WHEN 'sevilla' THEN 'seville'
    WHEN 'praha' THEN 'prague'
    WHEN 'munchen' THEN 'munich'
    WHEN 'koln' THEN 'cologne'
    WHEN 'bruxelles' THEN 'brussels'
    WHEN 'brussel' THEN 'brussels'
    WHEN 'warszawa' THEN 'warsaw'
    WHEN 'gent' THEN 'ghent'
    WHEN 'antwerpen' THEN 'antwerp'
    WHEN 'kobenhavn' THEN 'copenhagen'
    WHEN 'goteborg' THEN 'gothenburg'
    WHEN 'athina' THEN 'athens'
    WHEN 'thessaloniki' THEN 'thessaloniki'
    WHEN 'bucuresti' THEN 'bucharest'
    WHEN 'den haag' THEN 'the hague'
    WHEN 'a coruna' THEN 'la coruna'
    WHEN 'donostia' THEN 'san sebastian'
    WHEN 'donostia san sebastian' THEN 'san sebastian'
    WHEN 'valencia city' THEN 'valencia'
    ELSE k
  END
  FROM (SELECT public.normalize_text(t) AS k) s;
$$;

-- "Today" for the site's users (mostly CET), not UTC.
CREATE OR REPLACE FUNCTION public.flatmate_today()
RETURNS date
LANGUAGE sql
STABLE
SET search_path = public, pg_temp
AS $$ SELECT (now() AT TIME ZONE 'Europe/Madrid')::date $$;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.flatmate_listings (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'looking',
  mode text NOT NULL DEFAULT 'together',
  move_in date NOT NULL,
  move_out date,
  budget int NOT NULL,
  tidiness text,
  schedule text,
  vibe text,
  smoker boolean,
  live_with text NOT NULL DEFAULT 'anyone',
  gender text,
  note text,
  adult_confirmed boolean NOT NULL DEFAULT false,
  city_key text NOT NULL DEFAULT '',
  city_label text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  status_changed_at timestamptz NOT NULL DEFAULT now()
);

-- Named checks, dropped and re-added so a re-run picks up any change.
ALTER TABLE public.flatmate_listings DROP CONSTRAINT IF EXISTS flatmate_status_chk;
ALTER TABLE public.flatmate_listings ADD CONSTRAINT flatmate_status_chk
  CHECK (status IN ('looking', 'paused', 'found'));
ALTER TABLE public.flatmate_listings DROP CONSTRAINT IF EXISTS flatmate_mode_chk;
ALTER TABLE public.flatmate_listings ADD CONSTRAINT flatmate_mode_chk
  CHECK (mode IN ('together', 'have_room'));
ALTER TABLE public.flatmate_listings DROP CONSTRAINT IF EXISTS flatmate_dates_chk;
ALTER TABLE public.flatmate_listings ADD CONSTRAINT flatmate_dates_chk
  CHECK (move_in BETWEEN DATE '2024-01-01' AND DATE '2035-12-31'
         AND (move_out IS NULL OR (move_out > move_in AND move_out <= move_in + 400)));
ALTER TABLE public.flatmate_listings DROP CONSTRAINT IF EXISTS flatmate_budget_chk;
ALTER TABLE public.flatmate_listings ADD CONSTRAINT flatmate_budget_chk
  CHECK (budget BETWEEN 100 AND 3000);
ALTER TABLE public.flatmate_listings DROP CONSTRAINT IF EXISTS flatmate_habits_chk;
ALTER TABLE public.flatmate_listings ADD CONSTRAINT flatmate_habits_chk
  CHECK ((tidiness IS NULL OR tidiness IN ('very_tidy', 'relaxed'))
     AND (schedule IS NULL OR schedule IN ('early', 'night'))
     AND (vibe IS NULL OR vibe IN ('quiet', 'social')));
ALTER TABLE public.flatmate_listings DROP CONSTRAINT IF EXISTS flatmate_gender_chk;
ALTER TABLE public.flatmate_listings ADD CONSTRAINT flatmate_gender_chk
  CHECK (live_with IN ('anyone', 'women', 'men')
     AND (gender IS NULL OR gender IN ('woman', 'man', 'non_binary')));
ALTER TABLE public.flatmate_listings DROP CONSTRAINT IF EXISTS flatmate_note_chk;
ALTER TABLE public.flatmate_listings ADD CONSTRAINT flatmate_note_chk
  CHECK (note IS NULL OR char_length(note) <= 280);
ALTER TABLE public.flatmate_listings DROP CONSTRAINT IF EXISTS flatmate_adult_chk;
ALTER TABLE public.flatmate_listings ADD CONSTRAINT flatmate_adult_chk
  CHECK (adult_confirmed);

CREATE INDEX IF NOT EXISTS flatmate_listings_city_idx
  ON public.flatmate_listings (city_key, move_in) WHERE status = 'looking';

-- When gender / live_with and the city were last changed. Kept outside
-- flatmate_listings so deleting and re-creating a listing doesn't reset the
-- once-a-day limits. Holds no gender data, only times and the last city.
-- No policies: only the trigger below (SECURITY DEFINER) touches it.
CREATE TABLE IF NOT EXISTS public.flatmate_pref_log (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  prefs_changed_at timestamptz,
  last_city_key text,
  city_changed_at timestamptz
);
ALTER TABLE public.flatmate_pref_log ADD COLUMN IF NOT EXISTS prefs_changed_at timestamptz;
ALTER TABLE public.flatmate_pref_log ADD COLUMN IF NOT EXISTS last_city_key text;
ALTER TABLE public.flatmate_pref_log ADD COLUMN IF NOT EXISTS city_changed_at timestamptz;
ALTER TABLE public.flatmate_pref_log DROP COLUMN IF EXISTS gender;
ALTER TABLE public.flatmate_pref_log DROP COLUMN IF EXISTS live_with;
ALTER TABLE public.flatmate_pref_log DROP COLUMN IF EXISTS changed_at;
ALTER TABLE public.flatmate_pref_log ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.flatmate_pref_log FROM PUBLIC, anon, authenticated;

-- ---------------------------------------------------------------------------
-- RLS: owner only.
-- ---------------------------------------------------------------------------
ALTER TABLE public.flatmate_listings ENABLE ROW LEVEL SECURITY;
-- Supabase's default privileges also hand out TRUNCATE (which ignores RLS),
-- REFERENCES and TRIGGER on new tables: take everything away, then grant
-- only what the owner-only policies need.
REVOKE ALL ON public.flatmate_listings FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.flatmate_listings TO authenticated;

DROP POLICY IF EXISTS "Owner can read own flatmate listing" ON public.flatmate_listings;
CREATE POLICY "Owner can read own flatmate listing" ON public.flatmate_listings
  FOR SELECT TO authenticated USING (user_id = auth.uid());
DROP POLICY IF EXISTS "Owner can create own flatmate listing" ON public.flatmate_listings;
CREATE POLICY "Owner can create own flatmate listing" ON public.flatmate_listings
  FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
DROP POLICY IF EXISTS "Owner can update own flatmate listing" ON public.flatmate_listings;
CREATE POLICY "Owner can update own flatmate listing" ON public.flatmate_listings
  FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
DROP POLICY IF EXISTS "Owner can delete own flatmate listing" ON public.flatmate_listings;
CREATE POLICY "Owner can delete own flatmate listing" ON public.flatmate_listings
  FOR DELETE TO authenticated USING (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- BEFORE trigger: city snapshot, timestamps, once-a-day gender/live_with.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.flatmate_listing_before_write()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  _city text;
  _key text;
  _log flatmate_pref_log%ROWTYPE;
  _end_user boolean := auth.role() = 'authenticated';
  _restricted boolean := NEW.gender IS NOT NULL OR NEW.live_with <> 'anyone';
BEGIN
  SELECT * INTO _log FROM flatmate_pref_log WHERE user_id = NEW.user_id;
  IF NOT FOUND THEN
    INSERT INTO flatmate_pref_log (user_id) VALUES (NEW.user_id) RETURNING * INTO _log;
  END IF;

  -- City: set from the profile when the search is created, and only moved
  -- on purpose (move_flatmate_search), at most once a day.
  IF TG_OP = 'INSERT' OR current_setting('flatmate.move', true) = 'on' THEN
    SELECT city INTO _city FROM profiles WHERE id = NEW.user_id AND deleted_at IS NULL;
    _key := public.flatmate_city_key(_city);
    IF NOT FOUND OR _key = '' THEN
      RAISE EXCEPTION 'Add your Erasmus city to your profile first' USING ERRCODE = '22023';
    END IF;
    IF _log.last_city_key IS NOT NULL AND _log.last_city_key <> _key THEN
      IF _end_user AND _log.city_changed_at > now() - interval '24 hours' THEN
        RAISE EXCEPTION 'You can move your flatmate search to another city once a day. Try again tomorrow.'
          USING ERRCODE = '54000';
      END IF;
      UPDATE flatmate_pref_log SET city_changed_at = now() WHERE user_id = NEW.user_id;
    END IF;
    UPDATE flatmate_pref_log SET last_city_key = _key WHERE user_id = NEW.user_id;
    NEW.city_key := _key;
    NEW.city_label := left(CASE WHEN btrim(_city) = lower(btrim(_city)) THEN initcap(btrim(_city))
                                ELSE btrim(_city) END, 80);
  ELSE
    NEW.city_key := OLD.city_key;
    NEW.city_label := OLD.city_label;
  END IF;

  NEW.note := NULLIF(btrim(coalesce(NEW.note, '')), '');

  IF TG_OP = 'INSERT' THEN
    NEW.created_at := now();
    NEW.status_changed_at := now();
  ELSE
    NEW.created_at := OLD.created_at;
    IF NEW.status IS DISTINCT FROM OLD.status THEN
      NEW.status_changed_at := now();
    ELSE
      NEW.status_changed_at := OLD.status_changed_at;
    END IF;
  END IF;
  NEW.updated_at := now();

  -- gender / live_with: at most one change a day. Re-creating a search
  -- counts as a change if it sets either of them.
  IF (TG_OP = 'INSERT' AND _restricted)
     OR (TG_OP = 'UPDATE' AND (NEW.gender IS DISTINCT FROM OLD.gender OR NEW.live_with IS DISTINCT FROM OLD.live_with)) THEN
    IF _end_user AND _log.prefs_changed_at > now() - interval '24 hours' THEN
      RAISE EXCEPTION 'You can change who you''d like to live with once a day. Try again tomorrow.'
        USING ERRCODE = '54000';
    END IF;
    UPDATE flatmate_pref_log SET prefs_changed_at = now() WHERE user_id = NEW.user_id;
  END IF;

  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.flatmate_listing_before_write() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS flatmate_listing_before_write ON public.flatmate_listings;
CREATE TRIGGER flatmate_listing_before_write
  BEFORE INSERT OR UPDATE ON public.flatmate_listings
  FOR EACH ROW EXECUTE FUNCTION public.flatmate_listing_before_write();

-- ---------------------------------------------------------------------------
-- Core matcher (internal). Every listing the viewer may see, with a score.
-- ---------------------------------------------------------------------------
DROP FUNCTION IF EXISTS public.flatmate_candidates(uuid);
CREATE FUNCTION public.flatmate_candidates(p_viewer uuid)
RETURNS TABLE (
  user_id uuid,
  first_name text,
  avatar_url text,
  university text,
  home_university text,
  city_label text,
  mode text,
  move_in date,
  move_out date,
  budget int,
  tidiness text,
  schedule text,
  vibe text,
  smoker boolean,
  note text,
  last_active_at timestamptz,
  is_near boolean,
  score int,
  reasons text[],
  mismatch text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  WITH me AS (
    SELECT l.*, p.university AS uni, p.city AS profile_city,
           coalesce(l.move_out,
                    CASE WHEN p.departure_date > l.move_in THEN p.departure_date END,
                    l.move_in + 150) AS eff_out,
           (l.move_out IS NOT NULL OR p.departure_date > l.move_in) AS out_known
    FROM flatmate_listings l
    JOIN profiles p ON p.id = l.user_id
    WHERE l.user_id = p_viewer
      AND l.status = 'looking'
      AND p.deleted_at IS NULL
      AND p.onboarding_complete IS TRUE
      AND public.flatmate_city_key(p.city) = l.city_key
  ),
  c AS (
    SELECT l.*, p.name, p.avatar_url AS pav, p.university AS uni,
           p.home_university AS home_uni, p.last_active_at AS last_active,
           coalesce(l.move_out,
                    CASE WHEN p.departure_date > l.move_in THEN p.departure_date END,
                    l.move_in + 150) AS eff_out,
           (l.move_out IS NOT NULL OR p.departure_date > l.move_in) AS out_known
    FROM flatmate_listings l
    JOIN profiles p ON p.id = l.user_id
    JOIN me ON me.city_key = l.city_key
    WHERE l.user_id <> p_viewer
      AND l.status = 'looking'
      AND p.deleted_at IS NULL
      AND p.onboarding_complete IS TRUE
      AND public.flatmate_city_key(p.city) = l.city_key
      AND NOT public.users_blocked(p_viewer, l.user_id)
      -- mutual gender preference
      AND (me.live_with = 'anyone'
           OR (me.live_with = 'women' AND l.gender = 'woman')
           OR (me.live_with = 'men' AND l.gender = 'man'))
      AND (l.live_with = 'anyone'
           OR (l.live_with = 'women' AND me.gender = 'woman')
           OR (l.live_with = 'men' AND me.gender = 'man'))
      -- two people who each have a room to fill can't help each other
      AND NOT (me.mode = 'have_room' AND l.mode = 'have_room')
      -- still around
      AND (p.last_active_at > now() - interval '45 days' OR l.updated_at > now() - interval '14 days')
  ),
  scored AS (
    SELECT c.*,
      abs(c.move_in - me.move_in) AS in_diff,
      -- leaving dates only count when both people gave one
      CASE WHEN c.out_known AND me.out_known THEN abs(c.eff_out - me.eff_out) END AS out_diff,
      abs(c.budget - me.budget) AS budget_diff,
      me.mode AS my_mode,
      (me.tidiness IS NOT NULL AND c.tidiness IS NOT NULL AND me.tidiness = c.tidiness) AS tidy_same,
      (me.tidiness IS NOT NULL AND c.tidiness IS NOT NULL AND me.tidiness <> c.tidiness) AS tidy_diff,
      (me.schedule IS NOT NULL AND c.schedule IS NOT NULL AND me.schedule = c.schedule) AS sched_same,
      (me.schedule IS NOT NULL AND c.schedule IS NOT NULL AND me.schedule <> c.schedule) AS sched_diff,
      (me.vibe IS NOT NULL AND c.vibe IS NOT NULL AND me.vibe = c.vibe) AS vibe_same,
      (me.vibe IS NOT NULL AND c.vibe IS NOT NULL AND me.vibe <> c.vibe) AS vibe_diff,
      (me.smoker IS FALSE AND c.smoker IS FALSE) AS both_non_smoker,
      (me.smoker IS NOT NULL AND c.smoker IS NOT NULL AND me.smoker <> c.smoker) AS smoke_diff,
      (public.normalize_text(me.uni) <> '' AND public.normalize_text(me.uni) = public.normalize_text(c.uni)) AS same_uni
    FROM c, me
    WHERE c.eff_out >= public.flatmate_today()
      -- stays must overlap at all, even for "different dates"
      AND c.move_in < me.eff_out AND c.eff_out > me.move_in
  )
  SELECT
    s.user_id,
    left(split_part(btrim(coalesce(s.name, '')), ' ', 1), 40),
    s.pav,
    s.uni,
    s.home_uni,
    s.city_label,
    s.mode,
    s.move_in,
    s.move_out,
    s.budget,
    s.tidiness,
    s.schedule,
    s.vibe,
    s.smoker,
    s.note,
    s.last_active,
    s.in_diff > 45,
    greatest(0, least(100,
        CASE WHEN s.in_diff <= 7 THEN 30 WHEN s.in_diff <= 21 THEN 22 WHEN s.in_diff <= 45 THEN 12 ELSE 0 END
      + CASE WHEN s.out_diff <= 21 THEN 8 ELSE 0 END
      + CASE WHEN s.budget_diff <= 75 THEN 20 WHEN s.budget_diff <= 150 THEN 12 WHEN s.budget_diff <= 300 THEN 5 ELSE 0 END
      + 8 * (s.tidy_same::int + s.sched_same::int + s.vibe_same::int)
      - 8 * (s.tidy_diff::int + s.sched_diff::int + s.vibe_diff::int)
      + CASE WHEN s.both_non_smoker THEN 4 ELSE 0 END
      - CASE WHEN s.smoke_diff THEN 20 ELSE 0 END
      + CASE WHEN s.same_uni THEN 6 ELSE 0 END
      + CASE WHEN s.my_mode <> s.mode THEN 8 ELSE 0 END
      + CASE WHEN s.last_active > now() - interval '7 days' THEN 5 ELSE 0 END
      + 20))::int,
    array_remove(ARRAY[
      CASE WHEN s.my_mode = 'together' AND s.mode = 'have_room' THEN 'has_room' END,
      CASE WHEN s.my_mode = 'have_room' AND s.mode = 'together' THEN 'needs_room' END,
      CASE WHEN s.in_diff <= 7 THEN 'move_in_week'
           WHEN s.in_diff <= 21 THEN 'move_in_close' END,
      CASE WHEN s.out_diff <= 21 THEN 'leave_close' END,
      CASE WHEN s.budget_diff <= 100 THEN 'budget_close' END,
      CASE WHEN s.tidy_same THEN 'same_tidiness' END,
      CASE WHEN s.sched_same THEN 'same_schedule' END,
      CASE WHEN s.vibe_same THEN 'same_vibe' END,
      CASE WHEN s.both_non_smoker THEN 'both_non_smokers' END,
      CASE WHEN s.same_uni THEN 'same_uni' END
    ], NULL),
    CASE
      WHEN s.smoke_diff THEN 'smoking'
      WHEN s.sched_diff THEN 'schedule'
      WHEN s.tidy_diff THEN 'tidiness'
      WHEN s.vibe_diff THEN 'vibe'
      WHEN s.budget_diff > 300 THEN 'budget'
    END
  FROM scored s;
$$;
REVOKE EXECUTE ON FUNCTION public.flatmate_candidates(uuid) FROM PUBLIC, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Public functions (signed-in users)
-- ---------------------------------------------------------------------------

-- My matches, best first. Close move-in dates first, then "near misses".
DROP FUNCTION IF EXISTS public.get_flatmate_matches();
CREATE FUNCTION public.get_flatmate_matches()
RETURNS TABLE (
  user_id uuid, first_name text, avatar_url text, university text, home_university text,
  city_label text, mode text, move_in date, move_out date, budget int,
  tidiness text, schedule text, vibe text, smoker boolean, note text,
  last_active_at timestamptz, is_near boolean, score int, reasons text[], mismatch text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT * FROM public.flatmate_candidates(auth.uid()) c
  ORDER BY c.is_near, c.score DESC, c.last_active_at DESC NULLS LAST
  LIMIT 100;
$$;

-- One person's listing, for their profile page. Same visibility rules.
DROP FUNCTION IF EXISTS public.get_flatmate_listing(uuid);
CREATE FUNCTION public.get_flatmate_listing(p_user uuid)
RETURNS TABLE (
  user_id uuid, first_name text, avatar_url text, university text, home_university text,
  city_label text, mode text, move_in date, move_out date, budget int,
  tidiness text, schedule text, vibe text, smoker boolean, note text,
  last_active_at timestamptz, is_near boolean, score int, reasons text[], mismatch text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT * FROM public.flatmate_candidates(auth.uid()) c WHERE c.user_id = p_user;
$$;

-- Which of these people are openly looking (for "Looking for a flatmate"
-- badges). Only people in my current city, and only those who said
-- "anyone", unless I have a listing (then the full mutual rules apply).
DROP FUNCTION IF EXISTS public.get_flatmate_flags(uuid[]);
CREATE FUNCTION public.get_flatmate_flags(p_ids uuid[])
RETURNS SETOF uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  WITH ids AS (
    SELECT DISTINCT unnest(p_ids[1:300]) AS id
  ),
  viewer AS (
    SELECT p.id, public.flatmate_city_key(p.city) AS ck
    FROM profiles p
    WHERE p.id = auth.uid() AND p.deleted_at IS NULL AND public.flatmate_city_key(p.city) <> ''
  )
  -- with a listing: exactly the people I'd see in my list
  SELECT c.user_id FROM public.flatmate_candidates(auth.uid()) c JOIN ids ON ids.id = c.user_id
  UNION
  -- without one: open ("anyone") listings in my city
  SELECT l.user_id
  FROM flatmate_listings l
  JOIN ids ON ids.id = l.user_id
  JOIN profiles p ON p.id = l.user_id
  JOIN viewer v ON v.ck = l.city_key
  WHERE NOT EXISTS (SELECT 1 FROM flatmate_listings mine WHERE mine.user_id = v.id)
    AND l.user_id <> v.id
    AND l.status = 'looking'
    AND l.live_with = 'anyone'
    AND p.deleted_at IS NULL
    AND p.onboarding_complete IS TRUE
    AND public.flatmate_city_key(p.city) = l.city_key
    AND NOT public.users_blocked(v.id, l.user_id)
    AND (p.last_active_at > now() - interval '45 days' OR l.updated_at > now() - interval '14 days')
    AND coalesce(l.move_out,
                 CASE WHEN p.departure_date > l.move_in THEN p.departure_date END,
                 l.move_in + 150) >= public.flatmate_today();
$$;

-- How many people are openly looking in my city, for the teaser before I
-- start. Same rules as get_flatmate_flags (open "anyone" listings only). My
-- own choices (a gender filter, having a room) can still narrow what I see.
DROP FUNCTION IF EXISTS public.get_flatmate_city_count();
CREATE FUNCTION public.get_flatmate_city_count()
RETURNS int
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT count(*)::int
  FROM flatmate_listings l
  JOIN profiles p ON p.id = l.user_id
  JOIN profiles v ON v.id = auth.uid() AND v.deleted_at IS NULL
  WHERE public.flatmate_city_key(v.city) <> ''
    AND l.city_key = public.flatmate_city_key(v.city)
    AND l.user_id <> v.id
    AND l.status = 'looking'
    AND l.live_with = 'anyone'
    AND p.deleted_at IS NULL
    AND p.onboarding_complete IS TRUE
    AND public.flatmate_city_key(p.city) = l.city_key
    AND NOT public.users_blocked(v.id, l.user_id)
    AND (p.last_active_at > now() - interval '45 days' OR l.updated_at > now() - interval '14 days')
    AND coalesce(l.move_out,
                 CASE WHEN p.departure_date > l.move_in THEN p.departure_date END,
                 l.move_in + 150) >= public.flatmate_today();
$$;

REVOKE EXECUTE ON FUNCTION public.get_flatmate_matches() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.get_flatmate_listing(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.get_flatmate_flags(uuid[]) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.get_flatmate_city_count() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_flatmate_matches() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_flatmate_listing(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_flatmate_flags(uuid[]) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_flatmate_city_count() TO authenticated;

-- Move my search to the city now on my profile (at most once a day).
DROP FUNCTION IF EXISTS public.move_flatmate_search();
CREATE FUNCTION public.move_flatmate_search()
RETURNS text
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public, pg_temp
AS $$
DECLARE
  _label text;
BEGIN
  PERFORM set_config('flatmate.move', 'on', true);
  UPDATE flatmate_listings SET updated_at = now()
  WHERE user_id = auth.uid()
  RETURNING city_label INTO _label;
  PERFORM set_config('flatmate.move', 'off', true);
  IF _label IS NULL THEN
    RAISE EXCEPTION 'You don''t have a flatmate search' USING ERRCODE = 'P0002';
  END IF;
  RETURN _label;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.move_flatmate_search() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.move_flatmate_search() TO authenticated;

-- The city key is harmless and lets the page tell when the profile city and
-- the search city have drifted apart, with exactly the rule used here.
REVOKE EXECUTE ON FUNCTION public.flatmate_city_key(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.flatmate_city_key(text) TO authenticated;

-- ---------------------------------------------------------------------------
-- Notifications: tell close matches when someone new starts looking.
-- Only on a new listing, on going back to "looking", or on moving city.
-- At most 25 people per lister per day; each pair at most once per 14 days.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.notify_on_flatmate_listing()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  _name text;
  _sent int;
BEGIN
  IF NEW.status <> 'looking' THEN
    RETURN NEW;
  END IF;
  IF TG_OP = 'UPDATE' AND OLD.status = 'looking' AND OLD.city_key = NEW.city_key THEN
    RETURN NEW;
  END IF;

  -- One fan-out at a time per lister, so the daily cap can't be raced.
  PERFORM pg_advisory_xact_lock(hashtext('flatmate_notify:' || NEW.user_id::text));

  SELECT count(*) INTO _sent FROM notifications
  WHERE type = 'flatmate_match' AND actor_id = NEW.user_id
    AND created_at > now() - interval '24 hours';
  IF _sent >= 25 THEN
    RETURN NEW;
  END IF;

  SELECT left(split_part(btrim(coalesce(name, '')), ' ', 1), 40) INTO _name
  FROM profiles WHERE id = NEW.user_id AND deleted_at IS NULL;
  IF NOT FOUND THEN
    RETURN NEW;
  END IF;
  _name := coalesce(NULLIF(_name, ''), 'Someone');

  INSERT INTO notifications (user_id, type, actor_id, reference_id, title, body)
  SELECT c.user_id, 'flatmate_match', NEW.user_id, NEW.user_id::text,
         'Flatmate search',
         _name || ' is also looking for a flatmate in ' || NEW.city_label
  FROM public.flatmate_candidates(NEW.user_id) c
  WHERE NOT c.is_near
    -- the other person must be actively looking too (candidates already
    -- requires that) and must see the new lister back
    AND EXISTS (SELECT 1 FROM public.flatmate_candidates(c.user_id) back WHERE back.user_id = NEW.user_id)
    AND NOT EXISTS (
      SELECT 1 FROM notifications n
      WHERE n.type = 'flatmate_match' AND n.user_id = c.user_id AND n.actor_id = NEW.user_id
        AND n.created_at > now() - interval '14 days')
  ORDER BY c.score DESC
  LIMIT greatest(0, 25 - _sent);

  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.notify_on_flatmate_listing() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS flatmate_listing_notify ON public.flatmate_listings;
CREATE TRIGGER flatmate_listing_notify
  AFTER INSERT OR UPDATE ON public.flatmate_listings
  FOR EACH ROW EXECUTE FUNCTION public.notify_on_flatmate_listing();

-- ---------------------------------------------------------------------------
-- Retention: listings are deleted 30 days after the move-out date.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.purge_expired_flatmate_listings()
RETURNS int
LANGUAGE sql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  WITH gone AS (
    DELETE FROM flatmate_listings l
    USING profiles p
    WHERE p.id = l.user_id
      AND coalesce(l.move_out,
                   CASE WHEN p.departure_date > l.move_in THEN p.departure_date END,
                   l.move_in + 150) < public.flatmate_today() - 30
    RETURNING 1
  )
  SELECT count(*)::int FROM gone;
$$;
REVOKE EXECUTE ON FUNCTION public.purge_expired_flatmate_listings() FROM PUBLIC, anon, authenticated;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
    PERFORM cron.schedule('purge-expired-flatmate-listings', '17 3 * * *',
                          'SELECT public.purge_expired_flatmate_listings()');
  ELSE
    RAISE WARNING 'pg_cron is missing: schedule public.purge_expired_flatmate_listings() daily some other way';
  END IF;
END $$;

-- ---------------------------------------------------------------------------
-- Checks: fail the migration if the privacy model isn't in place.
-- ---------------------------------------------------------------------------
DO $$
DECLARE
  _f text;
BEGIN
  IF NOT (SELECT relrowsecurity FROM pg_class WHERE oid = 'public.flatmate_listings'::regclass) THEN
    RAISE EXCEPTION 'flatmate_listings must have RLS on';
  END IF;
  IF EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'flatmate_listings'
      AND (qual IS NULL OR qual NOT LIKE '%auth.uid()%')
      AND cmd <> 'INSERT'
  ) THEN
    RAISE EXCEPTION 'flatmate_listings has a policy that is not owner-only';
  END IF;
  IF has_table_privilege('anon', 'public.flatmate_listings', 'SELECT') THEN
    RAISE EXCEPTION 'anon must not read flatmate_listings';
  END IF;
  FOREACH _f IN ARRAY ARRAY[
    'public.get_flatmate_matches()', 'public.get_flatmate_listing(uuid)',
    'public.get_flatmate_flags(uuid[])', 'public.get_flatmate_city_count()',
    'public.flatmate_candidates(uuid)', 'public.purge_expired_flatmate_listings()'
  ] LOOP
    IF has_function_privilege('anon', _f, 'EXECUTE') THEN
      RAISE EXCEPTION 'anon must not execute %', _f;
    END IF;
  END LOOP;
  IF has_table_privilege('authenticated', 'public.flatmate_listings', 'TRUNCATE')
     OR has_table_privilege('authenticated', 'public.flatmate_listings', 'TRIGGER') THEN
    RAISE EXCEPTION 'authenticated must not truncate or add triggers to flatmate_listings';
  END IF;
  IF has_function_privilege('authenticated', 'public.flatmate_candidates(uuid)', 'EXECUTE') THEN
    RAISE EXCEPTION 'flatmate_candidates must be internal';
  END IF;
  IF has_table_privilege('authenticated', 'public.flatmate_pref_log', 'SELECT') THEN
    RAISE EXCEPTION 'flatmate_pref_log must be internal';
  END IF;
END $$;
