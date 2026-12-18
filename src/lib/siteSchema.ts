/**
 * Structured data shared by the homepage and About page, and written into the
 * static HTML by scripts/prerender.mjs. One Organization, referenced by @id,
 * so search engines and AI assistants see one consistent description.
 */
export const SITE_URL = "https://www.erasmatch.com";

/** One sentence used everywhere ErasMatch describes itself (site, llms.txt, schema). */
export const SITE_DESCRIPTION =
  "ErasMatch is a free site where Erasmus and international students meet people from every university in their host city before they arrive, message them and find flatmates.";

export const ORGANIZATION = {
  "@context": "https://schema.org",
  "@type": "Organization",
  "@id": `${SITE_URL}/#organization`,
  name: "ErasMatch",
  url: `${SITE_URL}/`,
  logo: { "@type": "ImageObject", url: `${SITE_URL}/favicon-512x512.png`, width: 512, height: 512 },
  description: SITE_DESCRIPTION,
  email: "erasmatchbusiness@gmail.com",
  founder: { "@type": "Person", name: "Grace Smith" },
};

export const WEBSITE = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  "@id": `${SITE_URL}/#website`,
  name: "ErasMatch",
  url: `${SITE_URL}/`,
  publisher: { "@id": `${SITE_URL}/#organization` },
  inLanguage: ["en", "es"],
};

export const WEB_APPLICATION = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  "@id": `${SITE_URL}/#app`,
  name: "ErasMatch",
  url: `${SITE_URL}/`,
  applicationCategory: "SocialNetworkingApplication",
  operatingSystem: "Any (web browser)",
  description: SITE_DESCRIPTION,
  offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" },
  publisher: { "@id": `${SITE_URL}/#organization` },
};
