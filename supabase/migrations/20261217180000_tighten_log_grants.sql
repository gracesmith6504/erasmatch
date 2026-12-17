-- Defence in depth: RLS already blocks clients here, but the table-level
-- grants were wider than needed (found in QA, Dec 2026).
REVOKE ALL ON public.email_notification_log FROM anon, authenticated;
REVOKE INSERT, DELETE ON public.notifications FROM anon, authenticated;
