// Practical, sourced guides for the biggest city pages. One JSON file per city
// in ./cityGuides (file name = slug), written from official sources
// (universities, city and transport sites, ESN) and checked by hand. Each fact
// traces to `sources`.
//
// The guides are loaded on demand, one city at a time, so the other city pages
// and the homepage don't download them. scripts/prerender.mjs loads them all
// through cityGuidesAll.ts.

export type Bi = { en: string; es: string };

export interface CityGuide {
  slug: string;
  /** Year and month the facts were last checked, e.g. "2026-12". */
  checked: string;
  intro: Bi;
  universities: (Bi & { name: string; nameEs?: string; url?: string })[];
  neighbourhoods: (Bi & { name: string; nameEs?: string })[];
  housing: Bi;
  transport: Bi;
  paperwork: Bi[];
  budget: (Bi & { url?: string }) | null;
  faqs: { q: Bi; a: Bi }[];
  sources: { label: string; url: string }[];
}

const loaders = import.meta.glob<CityGuide>("./cityGuides/*.json", { import: "default" });
const slugOf = (file: string) => file.replace(/^.*\/([^/]+)\.json$/, "$1");
const bySlug = Object.fromEntries(Object.entries(loaders).map(([file, load]) => [slugOf(file), load]));

/** Cities with a guide (known without loading any of them). */
export const GUIDE_SLUGS: ReadonlySet<string> = new Set(Object.keys(bySlug));
export const hasCityGuide = (slug: string): boolean => GUIDE_SLUGS.has(slug);

/** Load one city's guide. */
export const loadCityGuide = async (slug: string): Promise<CityGuide | undefined> =>
  bySlug[slug] ? bySlug[slug]() : undefined;

/** A university or area name in this language (most names are the same in both). */
export const guideName = (x: { name: string; nameEs?: string }, lang: "en" | "es"): string =>
  (lang === "es" && x.nameEs) || x.name;
