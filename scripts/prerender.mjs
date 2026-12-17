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

function pageHtml(template, { title, description, url, jsonLd, body }) {
  let html = template;
  html = replaceOnce(html, /<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`, "<title>");
  html = replaceOnce(html, metaRe("name", "description"), `<meta name="description" content="${esc(description)}" />`, "description");
  html = replaceOnce(html, /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/, `<link rel="canonical" href="${esc(url)}" />`, "canonical");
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

function cityBody(city, others) {
  const faqs = city.faqs
    .map((f) => `<h3 class="font-semibold mt-4">${esc(f.question)}</h3><p class="text-muted-foreground">${esc(f.answer)}</p>`)
    .join("");
  const links = others
    .map((c) => `<li><a href="/erasmus/${esc(c.slug)}">Erasmus in ${esc(c.name)}</a></li>`)
    .join("");
  return (
    `<main class="container mx-auto px-4 py-12 max-w-3xl">` +
    `<nav aria-label="Breadcrumb" class="text-sm text-muted-foreground"><a href="/">ErasMatch</a> › Erasmus in ${esc(city.name)}</nav>` +
    `<h1 class="text-3xl font-bold mt-4">${esc(city.flag)} Erasmus in ${esc(city.name)}: meet students going there</h1>` +
    `<p class="text-lg mt-2">${esc(city.tagline)}</p>` +
    `<p class="mt-4">${esc(city.description)}</p>` +
    `<p class="mt-6"><a href="/auth?mode=signup">Join ErasMatch for free</a> to see who else is heading to ${esc(city.name)}, join the ${esc(city.name)} group chat, and message students before you arrive.</p>` +
    `<h2 class="text-2xl font-bold mt-10">Erasmus in ${esc(city.name)}: questions students ask</h2>${faqs}` +
    `<h2 class="text-2xl font-bold mt-10">Other Erasmus cities</h2><ul>${links}</ul>` +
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
    const template = await readFile(path.join(dist, "index.html"), "utf8");

    for (const city of cityLandingData) {
      const others = cityLandingData.filter((c) => c.slug !== city.slug);
      const html = pageHtml(template, {
        title: seo.cityTitle(city),
        description: seo.cityDescription(city),
        url: `${seo.SITE_URL}${seo.cityPath(city)}`,
        jsonLd: seo.cityJsonLd(city),
        body: cityBody(city, others),
      });
      // erasmus/<slug>.html, served at /erasmus/<slug> by Vercel's cleanUrls.
      await mkdir(path.join(dist, "erasmus"), { recursive: true });
      await writeFile(path.join(dist, "erasmus", `${city.slug}.html`), html);
    }

    const urls = [
      { loc: `${seo.SITE_URL}/`, changefreq: "weekly", priority: "1.0" },
      { loc: `${seo.SITE_URL}/about`, changefreq: "monthly", priority: "0.7" },
      ...cityLandingData.map((c) => ({ loc: `${seo.SITE_URL}${seo.cityPath(c)}`, changefreq: "weekly", priority: "0.9" })),
      { loc: `${seo.SITE_URL}/auth`, changefreq: "monthly", priority: "0.6" },
      { loc: `${seo.SITE_URL}/privacy-policy`, changefreq: "yearly", priority: "0.3" },
      { loc: `${seo.SITE_URL}/terms`, changefreq: "yearly", priority: "0.3" },
    ];
    await writeFile(path.join(dist, "sitemap.xml"), sitemap(urls));

    console.log(`prerender: wrote ${cityLandingData.length} city pages and sitemap.xml (${urls.length} URLs)`);
  } finally {
    await vite.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
