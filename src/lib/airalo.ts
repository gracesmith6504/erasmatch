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

/**
 * Airalo's year-end creative applies NEWTOAIRALO50 (50% off a first eSIM,
 * capped at USD 10) and is only valid 21-28 Dec 2026. Outside that window the
 * standard link applies the 15% new-customer code.
 */
export const AIRALO_YEAR_END_URL = "https://airalo.pxf.io/c/7373558/4179136/15608";
const YEAR_END_START = "2026-12-21";
const YEAR_END_END = "2026-12-28";

export interface AiraloOffer {
  baseUrl: string;
  /** e.g. "15% off your first eSIM" */
  label: string;
  yearEnd: boolean;
}

export function airaloOffer(now = new Date()): AiraloOffer {
  const day = now.toISOString().slice(0, 10);
  const yearEnd = day >= YEAR_END_START && day <= YEAR_END_END;
  return yearEnd
    ? { baseUrl: AIRALO_YEAR_END_URL, label: "50% off your first eSIM", yearEnd }
    : { baseUrl: AIRALO_TRACKING_URL, label: "15% off your first eSIM", yearEnd };
}

/** Tracking link that lands on the country's eSIM plans when we know the page
 * (Impact deep link via ?u=; tested Dec 2026: tracking and promo code kept). */
export function airaloLinkFor(country: string, now = new Date()): string {
  const { baseUrl } = airaloOffer(now);
  const slug = AIRALO_COUNTRY_SLUGS[country.trim().toLowerCase()];
  if (!slug) return baseUrl;
  return `${baseUrl}?u=${encodeURIComponent(`https://www.airalo.com/${slug}-esim`)}`;
}

/** Whole days from today until an arrival date (YYYY-MM-DD); null if unknown. */
export function daysUntil(date: string | null | undefined, now = new Date()): number | null {
  if (!date) return null;
  const target = Date.parse(`${date.slice(0, 10)}T00:00:00Z`);
  if (!Number.isFinite(target)) return null;
  const today = Date.parse(`${now.toISOString().slice(0, 10)}T00:00:00Z`);
  return Math.round((target - today) / 86_400_000);
}

/** "Soon" = the window when people actually buy an eSIM. */
export const ESIM_SOON_DAYS = 21;
