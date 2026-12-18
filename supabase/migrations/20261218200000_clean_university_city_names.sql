-- University cities came from an import with postal suffixes ("Dublin 2",
-- "Rennes Cedex 7"), which showed up as separate cities in the city picker.
UPDATE public.universities
SET city = trim(regexp_replace(regexp_replace(city, '\s+cedex(\s+\d{1,2})?$', '', 'i'), '\s+\d{1,2}$', ''))
WHERE city ~* '\s+cedex(\s+\d{1,2})?$' OR city ~ '\s+\d{1,2}$';
