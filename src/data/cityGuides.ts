// Practical, sourced guides for the biggest city pages. One JSON file per city
// in ./cityGuides, written from official sources (universities, city and
// transport sites, ESN) and checked by hand. Each fact traces to `sources`.

export type Bi = { en: string; es: string };

export interface CityGuide {
  slug: string;
  /** Year and month the facts were last checked, e.g. "2026-12". */
  checked: string;
  intro: Bi;
  universities: (Bi & { name: string; url?: string })[];
  neighbourhoods: (Bi & { name: string })[];
  housing: Bi;
  transport: Bi;
  paperwork: Bi[];
  budget: (Bi & { url?: string }) | null;
  faqs: { q: Bi; a: Bi }[];
  sources: { label: string; url: string }[];
}

const files = import.meta.glob<CityGuide>("./cityGuides/*.json", { eager: true, import: "default" });

export const CITY_GUIDES: Record<string, CityGuide> = Object.fromEntries(
  Object.values(files).map((g) => [g.slug, g]),
);

export const getCityGuide = (slug: string): CityGuide | undefined => CITY_GUIDES[slug];
