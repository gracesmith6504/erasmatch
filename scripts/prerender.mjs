// Runs after `vite build`. Writes a static HTML page for every city landing
// page (dist/erasmus/<slug>.html) and a fresh dist/sitemap.xml.
//
// Why: the site is a single-page app, so without this every URL is served as
// the homepage's HTML. Google runs the JavaScript and eventually sees the right
// page, but AI crawlers (GPTBot, ClaudeBot, PerplexityBot) and link previews
// (WhatsApp, iMessage, Facebook) don't, so they saw the homepage for every
// city. Each generated page has the city's title, description, preview tags,
// structured data and readable content; React then takes over in the browser
// exactly as before.
//
// vercel.json sets cleanUrls, so /erasmus/barcelona is served from
// erasmus/barcelona.html. Vercel checks files before the catch-all rewrite, so
// unknown slugs still fall back to the app (which redirects to /students).

import { createServer } from "vite";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(root, "dist");

const esc = (s) =>
  String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

// JSON inside <script> must not be able to close the tag.
const jsonForScript = (v) => JSON.stringify(v).replace(/</g, "\\u003c");

/** Replace exactly one match, or fail the build loudly. */
function replaceOnce(html, re, replacement, label) {
  const matches = html.match(new RegExp(re.source, re.flags.includes("g") ? re.flags : re.flags + "g"));
  if (!matches || matches.length !== 1) {
    throw new Error(`prerender: expected exactly one ${label} in index.html, found ${matches ? matches.length : 0}`);
  }
  return html.replace(re, replacement);
}

const metaRe = (attr, key) =>
  new RegExp(`<meta\\s+${attr}="${key.replace(/[.:]/g, "\\$&")}"\\s+content="[^"]*"\\s*/?>`);

function pageHtml(template, { title, description, url, jsonLd, body, lang = "en", alternates = [] }) {
  let html = template;
  if (lang !== "en") html = replaceOnce(html, /<html lang="en">/, `<html lang="${esc(lang)}">`, "<html lang>");
  html = replaceOnce(html, /<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`, "<title>");
  html = replaceOnce(html, metaRe("name", "description"), `<meta name="description" content="${esc(description)}" />`, "description");
  const alt = alternates.map((a) => `<link rel="alternate" hreflang="${esc(a.lang)}" href="${esc(a.href)}" />`).join("\n    ");
  html = replaceOnce(html, /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/, `<link rel="canonical" href="${esc(url)}" />${alt ? `\n    ${alt}` : ""}`, "canonical");
  if (lang === "es") html = html.replace(/<meta\s+property="og:locale"\s+content="[^"]*"\s*\/?>/, `<meta property="og:locale" content="es_ES" />`);
  html = replaceOnce(html, metaRe("property", "og:title"), `<meta property="og:title" content="${esc(title)}" />`, "og:title");
  html = replaceOnce(html, metaRe("property", "og:description"), `<meta property="og:description" content="${esc(description)}" />`, "og:description");
  html = replaceOnce(html, metaRe("property", "og:url"), `<meta property="og:url" content="${esc(url)}" />`, "og:url");
  html = replaceOnce(html, metaRe("name", "twitter:title"), `<meta name="twitter:title" content="${esc(title)}" />`, "twitter:title");
  html = replaceOnce(html, metaRe("name", "twitter:description"), `<meta name="twitter:description" content="${esc(description)}" />`, "twitter:description");
  const ld = jsonLd.map((s) => `<script type="application/ld+json">${jsonForScript(s)}</script>`).join("\n    ");
  html = replaceOnce(html, /<\/head>/, `    ${ld}\n  </head>`, "</head>");
  // The homepage's <noscript> fallback describes the homepage; drop it here.
  html = replaceOnce(html, /\s*<!--[^>]*-->\s*<noscript>[\s\S]*?<\/noscript>/, "", "<noscript>");
  // Content inside #root is replaced by React when the app starts.
  html = replaceOnce(html, /<div id="root"><\/div>/, `<div id="root">${body}</div>`, '<div id="root">');
  return html;
}

function cityBody(city, others, lang, copy, seo) {
  const t = copy.CITY_UI[lang];
  const l = copy.local(city, lang);
  const year = seo.intakeYear();
  const room = copy.roomRange(city, lang);
  const faqs = [...copy.cityFaqs(city, lang, year), ...(lang === "es" ? city.es?.faqs ?? [] : city.faqs)]
    .map((f) => `<h3>${esc(f.question)}</h3><p>${esc(f.answer)}</p>`)
    .join("");
  const facts = [
    room ? `<li><strong>${esc(t.factRoom)}:</strong> ${esc(room)} ${esc(t.factRoomPer)} (${esc(t.source)}: <a href="${esc(city.room.url)}">${esc(copy.roomSource(city, lang))}</a>)</li>` : "",
    l.arrivals ? `<li><strong>${esc(t.factArrivals)}:</strong> ${esc(l.arrivals)}</li>` : "",
    city.keyUniversities?.length ? `<li><strong>${esc(t.factUnis)}:</strong> ${esc(city.keyUniversities.join(", "))}</li>` : "",
    city.esn?.length ? `<li><strong>${esc(t.factEsn)}:</strong> ${esc(city.esn.join(", "))}</li>` : "",
    l.tip ? `<li><strong>${esc(t.factTip)}:</strong> ${esc(l.tip)}</li>` : "",
  ].join("");
  const how = t.how.map(([a, b]) => `<li><strong>${esc(a)}.</strong> ${esc(b)}</li>`).join("");
  const links = others
    .map((c) => `<li><a href="${esc(seo.cityPath(c, lang))}">${esc(t.breadcrumb(copy.local(c, lang).name))}</a></li>`)
    .join("");
  const other = seo.hasSpanish(city)
    ? `<p><a href="${esc(seo.cityPath(city, lang === "es" ? "en" : "es"))}" hreflang="${lang === "es" ? "en" : "es"}">${esc(t.langSwitch)}</a></p>`
    : "";
  return (
    `<main class="container mx-auto px-4 py-12 max-w-3xl">` +
    `<nav aria-label="Breadcrumb"><a href="/">ErasMatch</a> › ${esc(t.breadcrumb(l.name))}</nav>` +
    other +
    `<h1>${esc(t.h1a)} ${esc(l.name)}?</h1>` +
    `<p>${esc(t.sub(l.name))}</p>` +
    `<p><a href="/auth?mode=signup">${esc(t.ctaJoin)}</a></p>` +
    `<h2>${esc(t.howTitle)}</h2><ol>${how}</ol>` +
    `<h2>${esc(t.flatTitle(l.name))}</h2><p>${esc(t.flatBody(l.name))}${room ? ` ${esc(t.flatRoom(room))}` : ""}</p>` +
    `<h2>${esc(t.factsTitle(l.name))}</h2><p><strong>${esc(l.tagline)}.</strong> ${esc(l.description)}</p><ul>${facts}</ul>` +
    `<h2>${esc(t.faqTitle(l.name))}</h2>${faqs}` +
    `<h2>${esc(t.othersTitle)}</h2><ul>${links}</ul>` +
    `</main>`
  );
}

function sitemap(urls) {
  const today = new Date().toISOString().slice(0, 10);
  const items = urls
    .map(
      ({ loc, changefreq, priority }) =>
        `  <url>\n    <loc>${loc}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>${changefreq}</changefreq>\n    <priority>${priority}</priority>\n  </url>`,
    )
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${items}\n</urlset>\n`;
}

async function main() {
  const vite = await createServer({
    root,
    logLevel: "error",
    server: { middlewareMode: true, hmr: false },
    appType: "custom",
    optimizeDeps: { noDiscovery: true, include: [] },
  });
  try {
    const { cityLandingData } = await vite.ssrLoadModule("/src/data/cityLandingData.ts");
    const seo = await vite.ssrLoadModule("/src/lib/citySeo.ts");
    const copy = await vite.ssrLoadModule("/src/lib/cityCopy.ts");
    const template = await readFile(path.join(dist, "index.html"), "utf8");
    let written = 0;

    for (const lang of ["en", "es"]) {
      const cities = lang === "en" ? cityLandingData : cityLandingData.filter(seo.hasSpanish);
      for (const city of cities) {
        const others = cities.filter((c) => c.slug !== city.slug);
        const html = pageHtml(template, {
          title: seo.cityTitle(city, seo.intakeYear(), lang),
          description: seo.cityDescription(city, lang),
          url: `${seo.SITE_URL}${seo.cityPath(city, lang)}`,
          jsonLd: seo.cityJsonLd(city, lang),
          body: cityBody(city, others, lang, copy, seo),
          lang,
          alternates: seo.cityAlternates(city),
        });
        // erasmus/<slug>.html (or es/erasmus/<slug>.html), served without the
        // .html by Vercel's cleanUrls.
        const dir = lang === "en" ? path.join(dist, "erasmus") : path.join(dist, lang, "erasmus");
        await mkdir(dir, { recursive: true });
        await writeFile(path.join(dir, `${city.slug}.html`), html);
        written++;
      }
    }

    const urls = [
      { loc: `${seo.SITE_URL}/`, changefreq: "weekly", priority: "1.0" },
      { loc: `${seo.SITE_URL}/about`, changefreq: "monthly", priority: "0.7" },
      ...cityLandingData.map((c) => ({ loc: `${seo.SITE_URL}${seo.cityPath(c)}`, changefreq: "weekly", priority: "0.9" })),
      ...cityLandingData.filter(seo.hasSpanish).map((c) => ({ loc: `${seo.SITE_URL}${seo.cityPath(c, "es")}`, changefreq: "weekly", priority: "0.8" })),
      { loc: `${seo.SITE_URL}/auth`, changefreq: "monthly", priority: "0.6" },
      { loc: `${seo.SITE_URL}/privacy-policy`, changefreq: "yearly", priority: "0.3" },
      { loc: `${seo.SITE_URL}/terms`, changefreq: "yearly", priority: "0.3" },
    ];
    await writeFile(path.join(dist, "sitemap.xml"), sitemap(urls));

    console.log(`prerender: wrote ${written} city pages and sitemap.xml (${urls.length} URLs)`);
  } finally {
    await vite.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
