import { isPastSemester } from "@/lib/semesterParsing";

/** The bits of a profile the openers look at. */
export type OpenerProfile = {
  name?: string | null;
  city?: string | null;
  university?: string | null;
  home_university?: string | null;
  arrival_date?: string | null;
  semester?: string | null;
  looking_for?: string[] | null;
};

export type Opener = { kind: string; text: string };

const norm = (s?: string | null) => (s || "").trim().toLowerCase();
const sameText = (a?: string | null, b?: string | null) => !!norm(a) && norm(a) === norm(b);

const daysApart = (a?: string | null, b?: string | null) => {
  if (!a || !b) return null;
  const d = Math.abs(new Date(a).getTime() - new Date(b).getTime()) / 86_400_000;
  return Number.isFinite(d) ? d : null;
};

/**
 * First-message suggestions built from what two people actually share, most
 * specific first. Plain, friendly, no em dashes. Returns at most `max`.
 */
export function buildOpeners(me: OpenerProfile | null | undefined, them: OpenerProfile, max = 3): Opener[] {
  const out: Opener[] = [];
  const city = them.city?.trim();
  const alumni = isPastSemester(them.semester ?? null);

  if (alumni && city && sameText(me?.city, them.city)) {
    out.push({ kind: "alumni", text: `Hi! I'm heading to ${city} soon. Any tips before I arrive?` });
  }
  if (alumni && city) {
    out.push({ kind: "alumni_wish", text: `Hi! What do you wish you'd known before moving to ${city}?` });
  }

  const bothFlatmate = me?.looking_for?.includes("flatmate") && them.looking_for?.includes("flatmate");
  if (!alumni && bothFlatmate && city) {
    out.push({ kind: "flatmate", text: `Hi! We're both looking for a flatmate in ${city}. Want to look together?` });
  }

  if (!alumni && sameText(me?.university, them.university)) {
    out.push({ kind: "same_uni", text: `Hi! We're both going to ${them.university}. Have you sorted housing yet?` });
  }

  const gap = daysApart(me?.arrival_date, them.arrival_date);
  if (!alumni && sameText(me?.city, them.city) && gap !== null && gap <= 7) {
    out.push({ kind: "same_week", text: `Hey! Looks like we land in ${city} the same week. Want to meet up when we get there?` });
  } else if (!alumni && sameText(me?.city, them.city)) {
    out.push({ kind: "same_city", text: `Hi! I'm going to ${city} too. Where are you staying?` });
  }

  if (sameText(me?.home_university, them.home_university)) {
    out.push({ kind: "same_home", text: city
        ? `Hey! We're both from ${them.home_university}. Small world! How's prep for ${city} going?`
        : `Hey! We're both from ${them.home_university}. Small world! Where are you going?` });
  }

  if (out.length < max && !alumni) {
    out.push({
      kind: "general",
      text: city && !alumni ? `Hi! Saw you're going to ${city}. How's your prep going?` : "Hi! I'm going on Erasmus too. Where are you heading?",
    });
  }

  const seen = new Set<string>();
  return out.filter((o) => (seen.has(o.text) ? false : (seen.add(o.text), true))).slice(0, max);
}
