// Pure builders for the pre-departure email, kept separate so they can be
// unit-tested without Supabase or Resend.

export interface Recipient {
  user_id: string
  email: string
  first_name: string
  city: string
  country: string | null
  arrival_date: string // YYYY-MM-DD
  days_until: number
  others_count: number
  other_names: string[] | null
  /** false when the person has no profile photo (adds a short nudge). */
  has_photo?: boolean
}

const SITE = "https://www.erasmatch.com"

// Airalo affiliate links (Impact). The standard creative applies the 15%
// new-customer code; the year-end creative applies NEWTOAIRALO50 (50% off,
// capped at USD 10) and is only valid Dec 21-28, 2026.
const AIRALO_STANDARD = "https://airalo.pxf.io/c/7373558/2071037/15608"
const AIRALO_YEAR_END = "https://airalo.pxf.io/c/7373558/4179136/15608"
const YEAR_END_START = "2026-12-21"
const YEAR_END_END = "2026-12-28"

// Airalo country pages that exist (checked Dec 2026). Others fall back to the
// store's homepage rather than risk a missing page. Keep in sync with
// src/lib/airalo.ts.
const AIRALO_COUNTRY_SLUGS: Record<string, string> = {
  austria: "austria", belgium: "belgium", bulgaria: "bulgaria", croatia: "croatia",
  cyprus: "cyprus", "czech republic": "czech-republic", czechia: "czech-republic",
  denmark: "denmark", estonia: "estonia", finland: "finland", france: "france",
  germany: "germany", greece: "greece", hungary: "hungary", iceland: "iceland",
  ireland: "ireland", italy: "italy", latvia: "latvia", lithuania: "lithuania",
  luxembourg: "luxembourg", malta: "malta", netherlands: "netherlands",
  "the netherlands": "netherlands", norway: "norway", poland: "poland",
  portugal: "portugal", romania: "romania", slovakia: "slovakia", slovenia: "slovenia",
  spain: "spain", sweden: "sweden", switzerland: "switzerland", turkey: "turkey",
  "türkiye": "turkey", "united kingdom": "united-kingdom", uk: "united-kingdom",
  canada: "canada", mexico: "mexico", japan: "japan", "south korea": "south-korea",
  "united states": "united-states", usa: "united-states", australia: "australia",
}

export function esc(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
}

/** Strip anything that could break a header or look odd in a subject. */
const oneLine = (s: string) => s.replace(/[\r\n\t]+/g, " ").trim()

export function isYearEndOffer(today: string): boolean {
  return today >= YEAR_END_START && today <= YEAR_END_END
}

export function airaloLink(country: string | null, today: string): { url: string; discount: string } {
  const yearEnd = isYearEndOffer(today)
  const base = yearEnd ? AIRALO_YEAR_END : AIRALO_STANDARD
  const slug = country ? AIRALO_COUNTRY_SLUGS[country.trim().toLowerCase()] : undefined
  const url = slug ? `${base}?u=${encodeURIComponent(`https://www.airalo.com/${slug}-esim`)}` : base
  return { url, discount: yearEnd ? "50% off your first eSIM (up to about €8)" : "15% off your first eSIM" }
}

export function formatArrival(date: string): string {
  const d = new Date(`${date}T12:00:00Z`)
  return d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" })
}

function daysPhrase(n: number): string {
  if (n <= 0) return "today"
  if (n === 1) return "tomorrow"
  return `in ${n} days`
}

export function subjectFor(r: Recipient): string {
  return oneLine(`You're off to ${r.city} ${daysPhrase(r.days_until)} ✈️`)
}

/** "Ana, Ben and 3 others" style list of who's arriving. */
export function othersLine(r: Recipient): string {
  const names = (r.other_names ?? []).map((n) => oneLine(n)).filter(Boolean)
  const n = Number(r.others_count) || 0
  if (n <= 0) return ""
  const rest = n - names.length
  if (names.length === 0) return `${n} other student${n === 1 ? "" : "s"}`
  const shown = names.join(", ")
  if (rest <= 0) {
    if (names.length === 1) return names[0]
    return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`
  }
  return `${shown} and ${rest} other${rest === 1 ? "" : "s"}`
}

const utm = (content: string) =>
  `utm_source=erasmatch&utm_medium=email&utm_campaign=predeparture&utm_content=${content}`

/**
 * partnerOffer: include the Airalo eSIM offer. Third-party offers by email need
 * the person's opt-in (Irish ePrivacy rules, S.I. 336/2011 reg 13), and there is
 * no opt-in yet, so callers leave this off.
 */
export function buildEmail(
  r: Recipient,
  today: string,
  partnerOffer = false,
): { subject: string; html: string; text: string } {
  const first = esc(oneLine(r.first_name) || "there")
  const city = esc(oneLine(r.city))
  const country = r.country ? esc(oneLine(r.country)) : null
  const when = esc(formatArrival(r.arrival_date))
  const others = othersLine(r)
  const studentsUrl = `${SITE}/students?city=${encodeURIComponent(r.city)}&${utm("meet_cta")}`
  const groupsUrl = `${SITE}/groups?${utm("group_chat")}`
  const prefsUrl = `${SITE}/profile?${utm("email_prefs")}`
  const photoUrl = `${SITE}/profile?${utm("add_photo")}`
  const needsPhoto = r.has_photo === false
  const esim = airaloLink(r.country, today)
  const esimLabel = country ? `See ${country} eSIMs` : "See eSIM plans"

  const forCountry = country ? ` for ${country}` : ""
  const esimBlock = partnerOffer
    ? `        <tr><td style="padding:16px 36px 0 36px;">
          <table cellpadding="0" cellspacing="0" width="100%" style="background-color:#f8fafc;border-radius:12px;border:1px solid #e2e8f0;">
            <tr><td style="padding:20px;">
              <p style="margin:0 0 6px 0;font-size:16px;font-weight:700;color:#111827;">📶 Land with data that works</p>
              <p style="margin:0 0 16px 0;font-size:14px;line-height:1.5;color:#4B5563;">Skip the airport SIM queue. Install an eSIM${forCountry} at home and you're online the moment you land. <strong>${esim.discount}, applied automatically at checkout.</strong></p>
              <a href="${esc(esim.url)}" rel="sponsored" style="display:inline-block;background-color:#1e293b;color:#ffffff;padding:12px 28px;border-radius:50px;text-decoration:none;font-weight:700;font-size:15px;">${esimLabel} &rarr;</a>
              <p style="margin:10px 0 0 0;font-size:11px;color:#9CA3AF;">Airalo is an ErasMatch partner. If you buy through this link we may earn a small commission, at no extra cost to you.</p>
            </td></tr>
          </table>
        </td></tr>
`
    : ""

  const peopleBlock = others
    ? `<p style="margin:0 0 6px 0;font-size:16px;font-weight:700;color:#111827;">👋 ${esc(others)} ${Number(r.others_count) === 1 ? "is" : "are"} landing in ${city} around the same time</p>
       <p style="margin:0 0 16px 0;font-size:14px;line-height:1.5;color:#4B5563;">Say hi now and you'll have people to grab a coffee with in your first week.</p>`
    : `<p style="margin:0 0 6px 0;font-size:16px;font-weight:700;color:#111827;">👋 Meet people going to ${city}</p>
       <p style="margin:0 0 16px 0;font-size:14px;line-height:1.5;color:#4B5563;">See who's already there or heading over, and say hi before you land.</p>`

  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <span style="display:none;font-size:1px;color:#f4f5f7;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;">${others ? `${esc(others)} land in ${city} around the same time as you.` : `See who's heading to ${city} before you fly.`}</span>
</head>
<body style="margin:0;padding:0;background-color:#f4f5f7;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f5f7;padding:40px 16px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background-color:#ffffff;border-radius:16px;overflow:hidden;">
        <tr><td style="background-color:#1e293b;padding:24px 36px;text-align:center;">
          <h1 style="margin:0;font-size:22px;font-weight:800;letter-spacing:-0.3px;"><span style="color:#3B82F6;">Eras</span><span style="color:#22C55E;">Match</span></h1>
        </td></tr>

        <tr><td style="padding:28px 36px 0 36px;">
          <p style="margin:0 0 8px 0;font-size:16px;line-height:1.5;color:#374151;">Hey ${first} 👋</p>
          <p style="margin:0;font-size:16px;line-height:1.6;color:#374151;">You land in <strong>${city}</strong> on <strong>${when}</strong>. Here's who you can meet before you land.</p>
        </td></tr>

        <tr><td style="padding:20px 36px 0 36px;">
          <table cellpadding="0" cellspacing="0" width="100%" style="background-color:#f8fafc;border-radius:12px;border:1px solid #e2e8f0;">
            <tr><td style="padding:20px;">
              ${peopleBlock}
              <a href="${studentsUrl}" style="display:inline-block;background-color:#22C55E;color:#ffffff;padding:12px 28px;border-radius:50px;text-decoration:none;font-weight:700;font-size:15px;">Say hi before you land &rarr;</a>
            </td></tr>
          </table>
        </td></tr>

${esimBlock}
${needsPhoto ? `        <tr><td style="padding:16px 36px 0 36px;">
          <p style="margin:0;font-size:14px;line-height:1.6;color:#4B5563;">📸 You don't have a photo yet. People are more likely to say hi back when they can see who you are. <a href="${photoUrl}" style="color:#22C55E;font-weight:600;">Add a photo</a></p>
        </td></tr>
` : ""}        <tr><td style="padding:16px 36px 28px 36px;">
          <p style="margin:0;font-size:14px;line-height:1.6;color:#4B5563;">💬 Your ${city} group chat is the easiest place to plan a first-week meetup. <a href="${groupsUrl}" style="color:#22C55E;font-weight:600;">Open the group chat</a></p>
        </td></tr>

        <tr><td style="padding:20px 36px 24px 36px;border-top:1px solid #e5e7eb;" align="center">
          <p style="margin:0 0 6px 0;font-size:13px;font-weight:600;color:#9CA3AF;"><span style="color:#3B82F6;">Eras</span><span style="color:#22C55E;">Match</span></p>
          <p style="margin:0;font-size:11px;color:#9CA3AF;">You're getting this because your arrival date on ErasMatch is coming up. <a href="${prefsUrl}" style="color:#9CA3AF;text-decoration:underline;">Email preferences</a></p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`

  const text = [
    `Hey ${oneLine(r.first_name) || "there"},`,
    ``,
    `You land in ${oneLine(r.city)} on ${formatArrival(r.arrival_date)}. Here's who you can meet before you land.`,
    ``,
    others
      ? `${others} ${Number(r.others_count) === 1 ? "is" : "are"} landing in ${oneLine(r.city)} around the same time. Say hi before you land: ${studentsUrl}`
      : `Meet people going to ${oneLine(r.city)}: ${studentsUrl}`,
    ``,
    ...(partnerOffer
      ? [
          `Land with data that works: install an eSIM${r.country ? ` for ${oneLine(r.country)}` : ""} before you fly. ${esim.discount}, applied automatically at checkout: ${esim.url}`,
          `(Airalo is an ErasMatch partner. If you buy through this link we may earn a small commission, at no extra cost to you.)`,
          ``,
        ]
      : []),
    ...(needsPhoto ? [`You don't have a photo yet. People are more likely to say hi back when they can see who you are. Add one: ${photoUrl}`, ``] : []),
    `Your ${oneLine(r.city)} group chat: ${groupsUrl}`,
    ``,
    `Email preferences: ${prefsUrl}`,
  ].join("\n")

  return { subject: subjectFor(r), html, text }
}
