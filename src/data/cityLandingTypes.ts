export interface CityFAQ {
  question: string;
  answer: string;
}

export interface CityRoomPrice {
  /** EUR per month for a room in a shared flat. */
  min: number;
  max: number;
  /** Where the figures come from, e.g. "idealista and HousingAnywhere". */
  source: string;
  sourceEs?: string;
  url: string;
  /** When the source was published, e.g. "Q3 2026". */
  date: string;
  dateEs?: string;
  /** "budget": a university's housing budget estimate, not a market average. */
  kind?: "budget";
}

export interface CityLandingInfo {
  slug: string;
  name: string;
  country: string;
  flag: string;
  tagline: string;
  description: string;
  /** City-specific questions, shown after the common ones. */
  faqs: CityFAQ[];
  room?: CityRoomPrice;
  /** When Erasmus students usually arrive, one or two sentences. */
  arrivals?: string;
  /** Main universities taking Erasmus students (short names). */
  keyUniversities?: string[];
  /** Local ESN section names. */
  esn?: string[];
  /** One practical tip for a newly arriving student. */
  tip?: string;
  /** Spanish names, where they differ ("Lisboa"). */
  nameEs?: string;
  countryEs?: string;
  /** Spanish text for /es/erasmus/<slug>. */
  es?: {
    tagline?: string;
    description?: string;
    arrivals?: string;
    tip?: string;
    faqs?: CityFAQ[];
  };
}
