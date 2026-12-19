import { hasCityGuide, type CityGuide } from "@/data/cityGuides";
import type { CityLandingInfo } from "@/data/cityLandingData";
import { allCityFaqs, local, roomRange, type CityLang } from "@/lib/cityCopy";

/**
 * Head content for the /erasmus/:city pages (and the Spanish /es/erasmus/:city
 * ones). Shared by the React page and by scripts/prerender.mjs, which writes
 * the same tags into static HTML at build time so crawlers that don't run
 * JavaScript (AI bots, WhatsApp/iMessage link previews) see the city page
 * instead of the homepage.
 */

export const SITE_URL = "https://www.erasmatch.com";

/** Cut text to at most `max` characters at a word boundary, adding "…". */
export function metaDescription(text: string, max = 155): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > 60 ? cut.slice(0, lastSpace) : cut).replace(/[\s,.;:–—-]+$/, "")}…`;
}

export function cityPath(city: CityLandingInfo, lang: CityLang = "en"): string {
  return lang === "es" ? `/es/erasmus/${city.slug}` : `/erasmus/${city.slug}`;
}

/** Spanish pages exist only for cities whose Spanish text is complete. */
export function hasSpanish(city: CityLandingInfo): boolean {
  return !!(city.es?.tagline && city.es?.description);
}

/** The intake year students are searching for: from September on, people are
 * planning next year's exchanges ("Erasmus Barcelona 2027"). */
export function intakeYear(now = new Date()): number {
  return now.getMonth() >= 8 ? now.getFullYear() + 1 : now.getFullYear();
}

export function cityTitle(city: CityLandingInfo, year = intakeYear(), lang: CityLang = "en"): string {
  const name = local(city, lang).name;
  if (hasCityGuide(city.slug)) {
    return lang === "es"
      ? `Erasmus en ${name} ${year}: guía y quién más va | ErasMatch`
      : `Erasmus in ${name} ${year}: Guide & Who's Going | ErasMatch`;
  }
  return lang === "es"
    ? `Erasmus en ${name} ${year}: descubre quién más va | ErasMatch`
    : `Erasmus in ${name} ${year}: Meet Who's Going | ErasMatch`;
}

export function cityDescription(city: CityLandingInfo, lang: CityLang = "en"): string {
  const name = local(city, lang).name;
  // Budget estimates (a university's range) aren't a room price, so keep them out.
  const room = city.room?.kind === "budget" ? null : roomRange(city, lang);
  if (hasCityGuide(city.slug)) {
    return metaDescription(
      lang === "es"
        ? `Erasmus en ${name}: universidades, barrios, habitaciones, transporte y papeleo. Además, conoce a quienes van a ${name} antes de llegar.`
        : `Erasmus in ${name}: universities, where students live, rooms, transport and paperwork. And meet the students going to ${name} before you arrive.`,
    );
  }
  if (lang === "es") {
    return metaDescription(
      `Conoce a los Erasmus que van a ${name}: mira quién va a tu uni y en tus fechas, y busca compi de piso.${room ? ` Habitación: ${room}/mes.` : ""}`,
    );
  }
  return metaDescription(
    `Meet the Erasmus students going to ${name} before you arrive: see who's at your uni and on your dates, and find a flatmate.${room ? ` Rooms ${room} a month.` : ""}`,
  );
}

/** When the city guides were last reviewed. Bump this when their content changes. */
export const CITY_UPDATED = "2026-12-18";
/** When the practical guides (src/data/cityGuides) last changed. */
export const GUIDE_UPDATED = "2026-12-19";

/** Last real content change for this city's pages (sitemap lastmod, dateModified). */
export function cityUpdated(city: CityLandingInfo): string {
  return hasCityGuide(city.slug) && GUIDE_UPDATED > CITY_UPDATED ? GUIDE_UPDATED : CITY_UPDATED;
}

export function cityJsonLd(city: CityLandingInfo, lang: CityLang = "en", year = intakeYear(), guide?: CityGuide): Record<string, unknown>[] {
  const url = `${SITE_URL}${cityPath(city, lang)}`;
  const l = local(city, lang);
  const faqs = allCityFaqs(city, lang, year, guide);
  return [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: lang === "es" ? `Estudiantes Erasmus en ${l.name}` : `Erasmus students in ${l.name}`,
      description: cityDescription(city, lang),
      url,
      inLanguage: lang,
      dateModified: cityUpdated(city),
      isPartOf: { "@id": `${SITE_URL}/#website` },
      about: {
        "@type": "Place",
        name: city.name,
        address: { "@type": "PostalAddress", addressCountry: city.country },
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      inLanguage: lang,
      mainEntity: faqs.map((faq) => ({
        "@type": "Question",
        name: faq.question,
        acceptedAnswer: { "@type": "Answer", text: faq.answer },
      })),
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "ErasMatch", item: `${SITE_URL}/` },
        {
          "@type": "ListItem",
          position: 2,
          name: lang === "es" ? `Erasmus en ${l.name}` : `Erasmus in ${l.name}`,
          item: url,
        },
      ],
    },
  ];
}

/** hreflang links: every language version of this page, plus x-default. */
export function cityAlternates(city: CityLandingInfo): { lang: string; href: string }[] {
  const out = [{ lang: "en", href: `${SITE_URL}${cityPath(city, "en")}` }];
  if (hasSpanish(city)) out.push({ lang: "es", href: `${SITE_URL}${cityPath(city, "es")}` });
  out.push({ lang: "x-default", href: `${SITE_URL}${cityPath(city, "en")}` });
  return out;
}
