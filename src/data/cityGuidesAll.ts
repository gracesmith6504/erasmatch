// Every city guide at once, for scripts/prerender.mjs only (the site loads them
// one at a time through cityGuides.ts).
import type { CityGuide } from "./cityGuides";

const files = import.meta.glob<CityGuide>("./cityGuides/*.json", { eager: true, import: "default" });

export const CITY_GUIDES: Record<string, CityGuide> = Object.fromEntries(
  Object.entries(files).map(([file, g]) => [file.replace(/^.*\/([^/]+)\.json$/, "$1"), g]),
);
