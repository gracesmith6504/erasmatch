-- Speed up search_universities (university search in onboarding, filters and
-- profile editing).
--
-- The old version re-ran normalize_text() (unaccent + two regex replaces) on
-- every university's name, city and country, several times each, for every
-- search: ~11,600 rows x ~8 calls. Production stats: mean 355-990 ms per call,
-- max ~8 s.
--
-- This stores the normalised text once, in generated columns, and has the
-- function read those columns. Ranking and results are unchanged: the scoring
-- expressions are identical, only normalize_text(col) is replaced by the stored
-- value of normalize_text(col).

-- normalize_text called unaccent() without a schema. Generated columns are part
-- of CREATE TABLE, so a pg_dump/restore (empty search_path) would fail to
-- recreate the universities tables. Same body, schema-qualified.
CREATE OR REPLACE FUNCTION public.normalize_text(t text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE PARALLEL SAFE
AS $function$
  SELECT btrim(
    regexp_replace(
      regexp_replace(
        lower(public.unaccent('public.unaccent'::regdictionary, coalesce(t, ''))),
        '[''’`\-.,/()_:;!?&]+', ' ', 'g'
      ),
      '\s+', ' ', 'g'
    )
  )
$function$;

ALTER TABLE public.universities
  ADD COLUMN IF NOT EXISTS name_norm    text GENERATED ALWAYS AS (public.normalize_text(name))    STORED,
  ADD COLUMN IF NOT EXISTS city_norm    text GENERATED ALWAYS AS (public.normalize_text(city))    STORED,
  ADD COLUMN IF NOT EXISTS country_norm text GENERATED ALWAYS AS (public.normalize_text(country)) STORED;

ALTER TABLE public.university_aliases
  ADD COLUMN IF NOT EXISTS alias_norm text GENERATED ALWAYS AS (public.normalize_text(alias)) STORED;

CREATE OR REPLACE FUNCTION public.search_universities(_q text, _limit integer, _city text)
 RETURNS TABLE(id integer, name text, city text, country text, score integer)
 LANGUAGE sql
 STABLE
 SET search_path = public
AS $function$
  WITH q AS (
    SELECT
      public.normalize_text(_q)    AS term,
      public.normalize_text(_city) AS city_term
  ),
  alias_hits AS (
    SELECT ua.university_id,
           MAX(
             CASE
               WHEN ua.alias_norm = q.term THEN 1000
               WHEN ua.alias_norm LIKE q.term || '%' THEN 600
               WHEN ua.alias_norm LIKE '%' || q.term || '%' THEN 300
               ELSE 0
             END
           ) AS alias_score,
           MAX(similarity(ua.alias_norm, q.term)) AS alias_sim
    FROM public.university_aliases ua, q
    WHERE q.term <> ''
      AND (
        ua.alias_norm LIKE '%' || q.term || '%'
        OR similarity(ua.alias_norm, q.term) > 0.3
      )
    GROUP BY ua.university_id
  ),
  base AS (
    SELECT u.id, u.name, u.city, u.country,
      CASE
        WHEN q.term = '' THEN 10 + u.popularity * 2
        ELSE GREATEST(
          CASE WHEN u.name_norm = q.term THEN 1000 ELSE 0 END,
          CASE WHEN u.name_norm LIKE q.term || '%' THEN 700 ELSE 0 END,
          CASE WHEN u.name_norm LIKE '%' || q.term || '%' THEN 400 ELSE 0 END,
          CASE WHEN u.city_norm = q.term THEN 500 ELSE 0 END,
          CASE WHEN u.city_norm LIKE q.term || '%' THEN 350 ELSE 0 END,
          CASE WHEN u.city_norm LIKE '%' || q.term || '%' THEN 200 ELSE 0 END,
          CASE WHEN u.country_norm LIKE '%' || q.term || '%' THEN 100 ELSE 0 END,
          COALESCE(ah.alias_score, 0)
        )
        + CASE
            WHEN similarity(u.name_norm, q.term) > 0.3
              THEN (similarity(u.name_norm, q.term) * 500)::int
            ELSE 0
          END
        + COALESCE(CASE WHEN ah.alias_sim > 0.3 THEN (ah.alias_sim * 400)::int ELSE 0 END, 0)
        + u.popularity
      END AS s
    FROM public.universities u
    CROSS JOIN q
    LEFT JOIN alias_hits ah ON ah.university_id = u.id
    WHERE (q.city_term = '' OR u.city_norm = q.city_term)
      AND (
        q.term = ''
        OR u.name_norm    LIKE '%' || q.term || '%'
        OR u.city_norm    LIKE '%' || q.term || '%'
        OR u.country_norm LIKE '%' || q.term || '%'
        OR similarity(u.name_norm, q.term) > 0.3
        OR ah.university_id IS NOT NULL
      )
  )
  SELECT id, name, city, country, s AS score
  FROM base
  WHERE s > 0
  ORDER BY s DESC, name ASC
  LIMIT GREATEST(1, LEAST(_limit, 100));
$function$;

-- Keep the API permissions the function already had (CREATE OR REPLACE keeps
-- them; stated here for clarity).
GRANT EXECUTE ON FUNCTION public.search_universities(text, integer, text) TO anon, authenticated, service_role;
