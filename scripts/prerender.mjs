// Runs after `vite build`. Writes static HTML for the homepage, About, Privacy,
// Terms and every city landing page, an app shell for signed-in pages, a real
// 404 page, sitemap.xml and llms.txt.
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
// erasmus/barcelona.html. Only known app routes are rewritten to the app shell
// (app.html, noindex); anything else gets 404.html with a real 404 status.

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
  new RegExp(`<meta\\s+data-rh="true"\\s+${attr}="${key.replace(/[.:]/g, "\\$&")}"\\s+content="[^"]*"\\s*/?>`);

// data-rh="true" marks head tags as owned by react-helmet-async, so the app
// replaces them in the browser instead of adding a second copy.
const RH = 'data-rh="true"';

function pageHtml(template, { title, description, url, jsonLd = [], body = "", lang = "en", alternates = [], noindex = false }) {
  let html = template;
  if (lang !== "en") html = replaceOnce(html, /<html lang="en">/, `<html lang="${esc(lang)}">`, "<html lang>");
  html = replaceOnce(html, /<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`, "<title>");
  html = replaceOnce(html, metaRe("name", "description"), `<meta ${RH} name="description" content="${esc(description)}" />`, "description");
  const alt = alternates.map((a) => `<link ${RH} rel="alternate" hreflang="${esc(a.lang)}" href="${esc(a.href)}" />`).join("\n    ");
  html = replaceOnce(
    html,
    /<link\s+data-rh="true"\s+rel="canonical"\s+href="[^"]*"\s*\/?>/,
    noindex ? "" : `<link ${RH} rel="canonical" href="${esc(url)}" />${alt ? `\n    ${alt}` : ""}`,
    "canonical",
  );
  if (noindex) {
    html = replaceOnce(html, /<meta\s+data-rh="true"\s+name="robots"\s+content="[^"]*"\s*\/?>/, `<meta ${RH} name="robots" content="noindex, nofollow" />`, "robots");
  }
  if (lang === "es") html = html.replace(/<meta\s+data-rh="true"\s+property="og:locale"\s+content="[^"]*"\s*\/?>/, `<meta ${RH} property="og:locale" content="es_ES" />`);
  html = replaceOnce(html, metaRe("property", "og:title"), `<meta ${RH} property="og:title" content="${esc(title)}" />`, "og:title");
  html = replaceOnce(html, metaRe("property", "og:description"), `<meta ${RH} property="og:description" content="${esc(description)}" />`, "og:description");
  html = replaceOnce(html, metaRe("property", "og:url"), `<meta ${RH} property="og:url" content="${esc(url)}" />`, "og:url");
  html = replaceOnce(html, metaRe("name", "twitter:title"), `<meta ${RH} name="twitter:title" content="${esc(title)}" />`, "twitter:title");
  html = replaceOnce(html, metaRe("name", "twitter:description"), `<meta ${RH} name="twitter:description" content="${esc(description)}" />`, "twitter:description");
  const ld = jsonLd.map((s) => `<script ${RH} type="application/ld+json">${jsonForScript(s)}</script>`).join("\n    ");
  if (ld) html = replaceOnce(html, /<\/head>/, `    ${ld}\n  </head>`, "</head>");
  // Content inside #root is replaced by React when the app starts.
  html = replaceOnce(html, /<div id="root"><\/div>/, `<div id="root">${body}</div>`, '<div id="root">');
  return html;
}

/** Fail the build on a guide that would silently vanish or show "undefined". */
function checkGuides(all, cities) {
  const slugs = new Set(cities.map((c) => c.slug));
  const walk = (v, where) => {
    if (v && typeof v === "object" && "en" in v && "es" in v && typeof v.en === "string") {
      if (!v.en.trim() || !String(v.es ?? "").trim()) throw new Error(`prerender: empty en/es text in ${where}`);
      if (/[\u2013\u2014]/.test(v.en + v.es)) throw new Error(`prerender: dash in ${where}`);
    }
    if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) walk(x, `${where}.${k}`);
  };
  for (const [slug, g] of Object.entries(all)) {
    if (!slugs.has(slug)) throw new Error(`prerender: city guide "${slug}" has no city page`);
    if (g.slug !== slug) throw new Error(`prerender: ${slug}.json says slug "${g.slug}"`);
    walk(g, slug);
    const urls = g.sources.map((x) => x.url);
    if (new Set(urls).size !== urls.length) throw new Error(`prerender: duplicate source URL in ${slug}`);
  }
}

// Loaded in main(): the city guides and their headings.
let guides, guideUi, allGuides;

/** The practical guide for the biggest cities, as plain HTML. */
function guideHtml(g, lang, name, ui) {
  if (!g) return "";
  const t = ui.GUIDE_UI[lang];
  const li = (items, f) => items.map((x) => `<li>${f(x)}</li>`).join("");
  return (
    `<h2>${esc(t.title(name))}</h2><p>${esc(g.intro[lang])}</p>` +
    `<h3>${esc(t.unis)}</h3><ul>${li(g.universities, (u) => `<strong>${esc(guides.guideName(u, lang))}</strong>: ${esc(u[lang])}${u.url ? ` (<a href="${esc(u.url)}">${esc(t.more)}</a>)` : ""}`)}</ul>` +
    `<h3>${esc(t.areas)}</h3><ul>${li(g.neighbourhoods, (n) => `<strong>${esc(guides.guideName(n, lang))}</strong>: ${esc(n[lang])}`)}</ul>` +
    `<h3>${esc(t.housing)}</h3><p>${esc(g.housing[lang])}</p>` +
    `<h3>${esc(t.transport)}</h3><p>${esc(g.transport[lang])}</p>` +
    `<h3>${esc(t.paperwork)}</h3><ol>${li(g.paperwork, (p) => esc(p[lang]))}</ol>` +
    (g.budget ? `<h3>${esc(t.budget)}</h3><p>${esc(g.budget[lang])}</p>` : "") +
    `<h3>${esc(t.sources)}</h3><p>${esc(t.checked(ui.checkedLabel(g.checked, lang)))}</p><ul>${li(g.sources, (x) => `<a href="${esc(x.url)}">${esc(x.label)}</a>`)}</ul>`
  );
}

function cityBody(city, others, lang, copy, seo) {
  const t = copy.CITY_UI[lang];
  const l = copy.local(city, lang);
  const year = seo.intakeYear();
  const room = copy.roomRange(city, lang);
  const faqs = copy.allCityFaqs(city, lang, year, allGuides[city.slug])
    .map((f) => `<h3>${esc(f.question)}</h3><p>${esc(f.answer)}</p>`)
    .join("");
  const facts = [
    room ? `<li><strong>${esc(city.room.kind === "budget" ? t.factBudget : t.factRoom)}:</strong> ${esc(room)} ${esc(t.factRoomPer)} (${esc(t.source)}: <a href="${esc(city.room.url)}">${esc(copy.roomSource(city, lang))}</a>)</li>` : "",
    l.arrivals ? `<li><strong>${esc(t.factArrivals)}:</strong> ${esc(l.arrivals)}</li>` : "",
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
    `<h1>${esc(t.h1a)} ${esc(l.name)}</h1>` +
    `<p>${esc(t.sub(l.name))}</p>` +
    `<p><a href="/auth?mode=signup">${esc(t.ctaJoin)}</a></p>` +
    `<h2>${esc(t.howTitle)}</h2><ol>${how}</ol>` +
    `<h2>${esc(t.flatTitle(l.name))}</h2><p>${esc(t.flatBody(l.name))}${room ? ` ${esc(t.flatRoom(room, city.room.kind === "budget"))}` : ""}</p>` +
    `<h2>${esc(t.factsTitle(l.name))}</h2><p><strong>${esc(l.tagline)}.</strong> ${esc(l.description)}</p><ul>${facts}</ul>` +
    guideHtml(allGuides[city.slug], lang, l.name, guideUi) +
    `<h2>${esc(t.faqTitle(l.name))}</h2>${faqs}` +
    `<h2>${esc(t.othersTitle)}</h2><ul>${links}</ul>` +
    `</main>` +
    FOOTER
  );
}

const FOOTER =
  `<footer><p><a href="/">ErasMatch</a> · <a href="/about">About</a> · <a href="/privacy-policy">Privacy policy</a> · <a href="/terms">Terms</a></p>` +
  `<p>Contact: erasmatchbusiness@gmail.com</p>` +
  `<p>ErasMatch is an independent student project. It isn't affiliated with the European Commission or the Erasmus+ programme.</p></footer>`;

/** Readable content for the homepage and info pages, for crawlers that don't run JavaScript. */
function homeBody(cities, seo, stats) {
  const links = cities.map((c) => `<li><a href="${esc(seo.cityPath(c))}">Erasmus in ${esc(c.name)}</a></li>`).join("");
  return (
    `<main class="container mx-auto px-4 py-12 max-w-3xl">` +
    `<h1>Is anyone else going to your city?</h1>` +
    `<p>Don't spend your first week alone. ErasMatch is a free site where Erasmus and international students see who's going to their city, uni and dates, and say hi before they land. ${esc(stats.students)} students have joined.</p>` +
    `<ul><li>Meet people before you land</li><li>Meet people from every uni in your city, not just yours</li><li>Find someone to flat-hunt with</li><li>Ask students who've already been</li></ul>` +
    `<h2>Message anyone who's going.</h2><p>Found someone at your uni or landing the same week? Send them a message straight from their profile. There's also a group chat for your city and your uni.</p>` +
    `<h2>Find a flatmate</h2><p>Add your dates, budget and how you live. See other students looking in your city, best fit first, and team up to find a place together.</p>` +
    `<h2>Ask someone who's already been</h2><p>Find students who already did their exchange in your city and ask them about neighbourhoods, rent and courses.</p>` +
    `<h2>City guides</h2><ul>${links}</ul>` +
    `<p><a href="/auth?mode=signup">Find your people</a>. Free, made by an Erasmus student, and you can delete your account any time.</p>` +
    `</main>` +
    FOOTER
  );
}

const ABOUT_BODY =
  `<main class="container mx-auto px-4 py-12 max-w-3xl">` +
  `<h1>Nobody should start Erasmus not knowing anyone.</h1>` +
  `<p>ErasMatch is a free site where Erasmus and international students find the people going to the same city, uni and dates, before they arrive. It covers every university in a city, so you can meet people beyond your own campus.</p>` +
  `<h2>What you can do on ErasMatch</h2><ul>` +
  `<li><strong>Find people:</strong> see who's going to your city, filter by uni and dates, and say hi to anyone.</li>` +
  `<li><strong>Message anyone:</strong> message people one-to-one from their profile. There's a group chat for your city and uni too.</li>` +
  `<li><strong>Flatmates:</strong> find someone with similar dates, budget and habits to live with.</li></ul>` +
  `<h2>Who's behind ErasMatch?</h2><p>Hi! I'm Grace Smith, a student and developer passionate about creating tools that make life easier for other students. I built ErasMatch to solve real problems I noticed in the Erasmus process and I'm continuing to develop new features based on your feedback.</p>` +
  `<p>Contact: <a href="mailto:erasmatchbusiness@gmail.com">erasmatchbusiness@gmail.com</a></p>` +
  `</main>` +
  FOOTER;

const PRIVACY_BODY =
  `<main class="container mx-auto px-4 py-12 max-w-3xl"><h1>Privacy Policy</h1>` +
  `<p>How ErasMatch collects, uses and protects your data, who can see your profile, the services we use, how long we keep data, and your rights under GDPR, including how to download or delete your data.</p>` +
  `<p>Questions: <a href="mailto:erasmatchbusiness@gmail.com">erasmatchbusiness@gmail.com</a></p></main>` +
  FOOTER;

const TERMS_BODY =
  `<main class="container mx-auto px-4 py-12 max-w-3xl"><h1>Terms of Service</h1>` +
  `<p>The rules for using ErasMatch: who can join (16 and over), how to behave, what you can post, how we handle reports, and how you can close your account.</p>` +
  `<p>Questions: <a href="mailto:erasmatchbusiness@gmail.com">erasmatchbusiness@gmail.com</a></p></main>` +
  FOOTER;

/** llms.txt: a plain-text summary for AI tools, generated so it never goes stale. */
function llmsTxt(cities, seo, site, stats) {
  const en = cities.map((c) => `- [Erasmus in ${c.name}](${seo.SITE_URL}${seo.cityPath(c)}): students, universities, rent and tips for ${c.name}, ${c.country}`).join("\n");
  const es = cities
    .filter(seo.hasSpanish)
    .map((c) => `- [${c.es?.name ?? c.name} (español)](${seo.SITE_URL}${seo.cityPath(c, "es")})`)
    .join("\n");
  return `# ErasMatch

> ${site.SITE_DESCRIPTION}

## About

- Website: ${seo.SITE_URL}
- What it does: students moving to a European city to study (Erasmus, exchange and international students) see who else is going to the same city, uni and dates, message them directly, join a group chat for their city and uni, and find flatmates. It covers every university in a city, not one campus.
- Free to use, no paid plans. Some city pages link to an eSIM partner (Airalo) that may pay ErasMatch a commission; this is labelled on the page.
- ${stats.students} students have joined.
- Made by Grace Smith, a student and developer on her own Erasmus year.
- ErasMatch is an independent student project and isn't affiliated with the European Commission or the Erasmus+ programme.
- Contact: erasmatchbusiness@gmail.com

## Public pages

- [Home](${seo.SITE_URL}/)
- [About](${seo.SITE_URL}/about)
- [Group chats for every city and uni](${seo.SITE_URL}/groups)
- [Privacy policy](${seo.SITE_URL}/privacy-policy)
- [Terms](${seo.SITE_URL}/terms)

## Pages that need a free account

Students, messages, group chats, flatmates and student profiles are only visible after signing up at ${seo.SITE_URL}/auth?mode=signup.

## City guides

${en}

## City guides in Spanish

${es}
`;
}

// lastmod is when the page's content last changed (not the build date), so
// search engines can trust it.
function sitemap(urls) {
  const items = urls
    .map(({ loc, lastmod }) => `  <url>\n    <loc>${loc}</loc>\n    <lastmod>${lastmod}</lastmod>\n  </url>`)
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
    guides = await vite.ssrLoadModule("/src/data/cityGuides.ts");
    guideUi = await vite.ssrLoadModule("/src/lib/cityGuideCopy.ts");
    allGuides = (await vite.ssrLoadModule("/src/data/cityGuidesAll.ts")).CITY_GUIDES;
    checkGuides(allGuides, cityLandingData);
    const { CITY_INDEX } = await vite.ssrLoadModule("/src/data/cityIndex.ts");
    if (JSON.stringify(CITY_INDEX) !== JSON.stringify(cityLandingData.map(({ slug, name, flag }) => ({ slug, name, flag })))) {
      throw new Error("prerender: src/data/cityIndex.ts is out of date. Run: node scripts/gen-city-index.mjs");
    }
    const site = await vite.ssrLoadModule("/src/lib/siteSchema.ts");
    const { HOME_STATS } = await vite.ssrLoadModule("/src/lib/homeStats.ts");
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
          jsonLd: seo.cityJsonLd(city, lang, undefined, allGuides[city.slug]),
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

    // Info pages, with their own title, description and canonical.
    const SITE_UPDATED = "2026-12-18";
    const info = [
      {
        file: "about.html",
        title: "About ErasMatch: meet the Erasmus students going to your city",
        description: "ErasMatch is a free site where Erasmus and international students meet people from every university in their city before they arrive.",
        url: `${seo.SITE_URL}/about`,
        jsonLd: [site.ORGANIZATION],
        body: ABOUT_BODY,
      },
      {
        file: "privacy-policy.html",
        title: "Privacy Policy | ErasMatch",
        description: "How ErasMatch collects, uses and protects your data, and your rights under GDPR.",
        url: `${seo.SITE_URL}/privacy-policy`,
        body: PRIVACY_BODY,
      },
      {
        file: "terms.html",
        title: "Terms of Service | ErasMatch",
        description: "The rules for using ErasMatch, a free site for Erasmus and international students.",
        url: `${seo.SITE_URL}/terms`,
        body: TERMS_BODY,
      },
    ];
    // Public /groups page (signed-out view): what the group chats are.
    const gc = await vite.ssrLoadModule("/src/lib/groupsCopy.ts");
    const G = gc.GROUPS;
    info.push({
      file: "groups.html",
      title: G.title,
      description: G.description,
      url: `${seo.SITE_URL}${gc.GROUPS_PATH}`,
      jsonLd: gc.groupsJsonLd(),
      body:
        `<main class="container mx-auto px-4 py-12 max-w-3xl">` +
        `<nav aria-label="Breadcrumb"><a href="/">ErasMatch</a> › Group chats</nav>` +
        `<h1>${esc(G.h1)}</h1><p>${esc(G.sub)}</p><p><a href="/auth?mode=signup">${esc(G.cta)}</a>. ${esc(G.free)}</p>` +
        `<h2>${esc(G.chatsTitle)}</h2><ul>${G.chats.map((c) => `<li><strong>${esc(c.name)}:</strong> ${esc(c.body)}</li>`).join("")}</ul>` +
        `<h2>${esc(G.howTitle)}</h2><ol>${G.how.map(([a, b]) => `<li><strong>${esc(a)}.</strong> ${esc(b)}</li>`).join("")}</ol>` +
        `<h2>${esc(G.whyTitle)}</h2><ul>${G.why.map((w) => `<li>${esc(w)}</li>`).join("")}</ul>` +
        `<h2>${esc(G.faqTitle)}</h2>${G.faqs.map((f) => `<h3>${esc(f.question)}</h3><p>${esc(f.answer)}</p>`).join("")}` +
        `<h2>${esc(G.citiesTitle)}</h2><p>${esc(G.citiesSub)}</p><ul>${cityLandingData.map((c) => `<li><a href="${esc(seo.cityPath(c))}">Erasmus in ${esc(c.name)}</a></li>`).join("")}</ul>` +
        `<h2>${esc(G.finalTitle)}</h2><p>${esc(G.finalSub)}</p>` +
        `</main>` +
        FOOTER,
      lastmod: gc.GROUPS_UPDATED,
    });
    for (const p of info) await writeFile(path.join(dist, p.file), pageHtml(template, p));

    // Signed-in pages and unknown URLs: the app, but never indexed. 404.html is
    // served with a real 404 status for any URL that isn't a known page.
    const shell = pageHtml(template, {
      title: "ErasMatch",
      description: "Meet the Erasmus and international students going to your city.",
      url: `${seo.SITE_URL}/`,
      noindex: true,
    });
    await writeFile(path.join(dist, "app.html"), shell);
    await writeFile(path.join(dist, "404.html"), shell);

    // Homepage last: index.html was the template for everything above.
    await writeFile(
      path.join(dist, "index.html"),
      pageHtml(template, {
        title: "ErasMatch: Meet the Erasmus Students Going to Your City",
        description: "Free for Erasmus and exchange students: see who's going to your city, uni and dates, message them directly, and find a flatmate before you land.",
        url: `${seo.SITE_URL}/`,
        jsonLd: [site.ORGANIZATION, site.WEBSITE, site.WEB_APPLICATION],
        body: homeBody(cityLandingData, seo, HOME_STATS),
      }),
    );

    const urls = [
      { loc: `${seo.SITE_URL}/`, lastmod: SITE_UPDATED },
      { loc: `${seo.SITE_URL}/about`, lastmod: SITE_UPDATED },
      { loc: `${seo.SITE_URL}/groups`, lastmod: "2026-12-19" },
      ...cityLandingData.map((c) => ({ loc: `${seo.SITE_URL}${seo.cityPath(c)}`, lastmod: seo.cityUpdated(c) })),
      ...cityLandingData.filter(seo.hasSpanish).map((c) => ({ loc: `${seo.SITE_URL}${seo.cityPath(c, "es")}`, lastmod: seo.cityUpdated(c) })),
      { loc: `${seo.SITE_URL}/privacy-policy`, lastmod: SITE_UPDATED },
      { loc: `${seo.SITE_URL}/terms`, lastmod: SITE_UPDATED },
    ];
    await writeFile(path.join(dist, "sitemap.xml"), sitemap(urls));
    await writeFile(path.join(dist, "llms.txt"), llmsTxt(cityLandingData, seo, site, HOME_STATS));

    console.log(`prerender: wrote ${written} city pages, ${info.length} info pages, home, app shell, 404, sitemap.xml (${urls.length} URLs) and llms.txt`);
  } finally {
    await vite.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
