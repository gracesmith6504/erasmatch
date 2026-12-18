-- get_landing_page_profiles returned the first name, photo and city of the 12
-- newest members to anyone (anon), and nothing in the app uses it any more.
-- Take it away from the public API rather than leave personal data exposed.
REVOKE EXECUTE ON FUNCTION public.get_landing_page_profiles() FROM anon, authenticated, PUBLIC;
