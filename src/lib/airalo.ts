/**
 * Airalo affiliate tracking link (Impact.com).
 * The ad creative (2071037) redirects to the Airalo homepage with the
 * NEWTOAIRALO15 promo code pre-applied; ?u= deep links to another page.
 */
export const AIRALO_TRACKING_URL =
  "https://airalo.pxf.io/c/7373558/2071037/15608";

/**
 * Airalo country pages, e.g. https://www.airalo.com/spain-esim. Only countries
 * listed here are deep-linked; anything else (or a name spelled differently in
 * our university data) falls back to the Airalo homepage, so nobody lands on a
 * missing page. Keys are lowercase country names as they appear in our data.
 */
const AIRALO_COUNTRY_SLUGS: Record<string, string> = {
  austria: "austria", belgium: "belgium", bulgaria: "bulgaria", croatia: "croatia",
  cyprus: "cyprus", "czech republic": "czech-republic", czechia: "czech-republic",
  denmark: "denmark", estonia: "estonia", finland: "finland", france: "france",
  germany: "germany", greece: "greece", hungary: "hungary", iceland: "iceland",
  ireland: "ireland", italy: "italy", latvia: "latvia", lithuania: "lithuania",
  luxembourg: "luxembourg", malta: "malta", netherlands: "netherlands",
  "the netherlands": "netherlands", norway: "norway", poland: "poland",
  portugal: "portugal", romania: "romania", slovakia: "slovakia", slovenia: "slovenia",
  spain: "spain", sweden: "sweden", switzerland: "switzerland", turkey: "turkey",
  "türkiye": "turkey", "united kingdom": "united-kingdom", uk: "united-kingdom",
  canada: "canada", mexico: "mexico", japan: "japan", "south korea": "south-korea",
  "united states": "united-states", usa: "united-states", australia: "australia",
};

/** Tracking link that lands on the country's eSIM plans when we know the page
 * (Impact deep link via ?u=; tested Dec 2026: tracking and promo code kept). */
export function airaloLinkFor(country: string): string {
  const slug = AIRALO_COUNTRY_SLUGS[country.trim().toLowerCase()];
  if (!slug) return AIRALO_TRACKING_URL;
  return `${AIRALO_TRACKING_URL}?u=${encodeURIComponent(`https://www.airalo.com/${slug}-esim`)}`;
}
