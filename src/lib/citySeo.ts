import type { CityLandingInfo } from "@/data/cityLandingData";

/**
 * Head content for the /erasmus/:city pages. Shared by the React page and by
 * scripts/prerender.mjs, which writes the same tags into static HTML at build
 * time so crawlers that don't run JavaScript (AI bots, WhatsApp/iMessage link
 * previews) see the city page instead of the homepage.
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

export function cityPath(city: CityLandingInfo): string {
  return `/erasmus/${city.slug}`;
}

/** The intake year students are searching for: from September on, people are
 * planning next year's exchanges ("Erasmus Barcelona 2027"). */
export function intakeYear(now = new Date()): number {
  return now.getMonth() >= 8 ? now.getFullYear() + 1 : now.getFullYear();
}

export function cityTitle(city: CityLandingInfo, year = intakeYear()): string {
  return `Erasmus in ${city.name} ${year}: Meet Students Going There | ErasMatch`;
}

export function cityDescription(city: CityLandingInfo): string {
  return metaDescription(city.description);
}

export function cityJsonLd(city: CityLandingInfo): Record<string, unknown>[] {
  const url = `${SITE_URL}${cityPath(city)}`;
  return [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: `Erasmus students in ${city.name}`,
      description: cityDescription(city),
      url,
      about: {
        "@type": "Place",
        name: city.name,
        address: { "@type": "PostalAddress", addressCountry: city.country },
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: city.faqs.map((faq) => ({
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
        { "@type": "ListItem", position: 2, name: `Erasmus in ${city.name}`, item: url },
      ],
    },
  ];
}
