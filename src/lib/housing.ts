/**
 * Room search links on HousingAnywhere, the biggest mid-term rental site for
 * students in Europe. Plain links for now: this is a demand test (do students
 * click "find a room" before they arrive?), not an affiliate placement.
 *
 * Only cities whose HousingAnywhere page we know has plenty of listings are
 * included; the rest get no card rather than a near-empty results page.
 */
const HA_CITY_PATHS: Record<string, string> = {
  madrid: "Madrid--Spain",
  barcelona: "Barcelona--Spain",
  valencia: "Valencia--Spain",
  seville: "Seville--Spain",
  sevilla: "Seville--Spain",
  granada: "Granada--Spain",
  lisbon: "Lisbon--Portugal",
  lisboa: "Lisbon--Portugal",
  porto: "Porto--Portugal",
  milan: "Milan--Italy",
  milano: "Milan--Italy",
  rome: "Rome--Italy",
  roma: "Rome--Italy",
  bologna: "Bologna--Italy",
  paris: "Paris--France",
  lyon: "Lyon--France",
  berlin: "Berlin--Germany",
  munich: "Munich--Germany",
  vienna: "Vienna--Austria",
  wien: "Vienna--Austria",
  amsterdam: "Amsterdam--Netherlands",
  rotterdam: "Rotterdam--Netherlands",
  budapest: "Budapest--Hungary",
  warsaw: "Warsaw--Poland",
  dublin: "Dublin--Ireland",
  copenhagen: "Copenhagen--Denmark",
  brussels: "Brussels--Belgium",
};

/** Days before arrival when a room search still makes sense. */
export const HOUSING_MIN_DAYS = 21;

export function housingLinkFor(city: string | null | undefined): string | null {
  if (!city) return null;
  const key = city.trim().toLowerCase();
  const path = HA_CITY_PATHS[key];
  return path ? `https://housinganywhere.com/s/${path}` : null;
}
