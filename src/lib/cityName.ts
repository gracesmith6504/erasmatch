/**
 * City names are free text, so the same city shows up several ways:
 * "Dublin 2", "Dublin 4", "dublin", "Madrid, Spain". This maps them to one name.
 */
export function canonicalCity(raw: string | null | undefined): string {
  let c = (raw ?? "").replace(/\s+/g, " ").trim();
  if (!c) return "";
  // "Madrid, Spain" -> "Madrid"
  c = c.split(",")[0].trim();
  // French postal suffix: "Rennes Cedex 7"
  c = c.replace(/\s+cedex(\s+\d{1,2})?$/i, "").trim();
  // Postal districts: "Dublin 2", "Dublin 15", "Paris 11e", "Lyon 3eme"
  c = c.replace(/\s+\d{1,2}(e|er|eme|ème|th|st|nd|rd)?$/i, "").trim();
  // "dublin" -> "Dublin", but keep names that already have capitals ("A Coruña", "s-Hertogenbosch")
  if (c === c.toLowerCase()) c = c.replace(/(^|[\s-])\p{L}/gu, (m) => m.toUpperCase());
  return c;
}

/** Key for comparing two city names: case and accent insensitive. */
export function cityKey(raw: string | null | undefined): string {
  return canonicalCity(raw)
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase();
}

/** One entry per city, sorted. Keeps the first spelling seen for each city. */
export function distinctCities(cities: (string | null | undefined)[]): string[] {
  const seen = new Map<string, string>();
  for (const raw of cities) {
    const name = canonicalCity(raw);
    if (!name) continue;
    const key = cityKey(name);
    if (!seen.has(key)) seen.set(key, name);
  }
  return Array.from(seen.values()).sort((a, b) => a.localeCompare(b));
}
