// Centralised student ordering maths. Edit weights and tiers here so every
// student listing (filtered /students, By City, recommendations) stays in sync.
import { Profile } from "@/types";

// ---- Editable knobs ----
export const PROFILE_PHOTO_PRIORITY = true; // photos always first
export const RECENT_WINDOW_DAYS = 21;

export const RECOMMENDATION_WEIGHTS = {
  sameUniversity: 8,
  sameSemester: 6,
  sharedTag: 3,
  arrivalWithin7Days: 6,
  arrivalWithin14Days: 3,
};

// ---- Helpers ----
const RECENT_MS = RECENT_WINDOW_DAYS * 24 * 60 * 60 * 1000;
const ts = (v: string | null | undefined) => (v ? new Date(v).getTime() : 0);

// Absolute days between two arrival dates, or null if either is missing.
export const daysBetween = (a?: string | null, b?: string | null): number | null => {
  if (!a || !b) return null;
  return Math.abs(new Date(a).getTime() - new Date(b).getTime()) / (1000 * 60 * 60 * 24);
};

export const hasPhoto = (p: Profile) => Boolean(p.avatar_url);

// ---- Availability: will this person actually reply? ----
// Production data (Dec 2026): first messages to people who had been active in
// the previous 2 weeks got a reply 49% of the time vs 21% otherwise, and only
// 7% when the receiver's exchange had already ended (vs 31%). Recommendations
// rank on this first.
export const ACTIVE_RECENT_DAYS = 14;
export const ACTIVE_SEASON_DAYS = 60;
const DAY_MS = 24 * 60 * 60 * 1000;

/** True once the person's stated departure date has passed. */
export const exchangeOver = (p: Profile, now = Date.now()): boolean => {
  if (!p.departure_date) return false;
  const end = new Date(`${p.departure_date.slice(0, 10)}T23:59:59Z`).getTime();
  return Number.isFinite(end) && end < now;
};

/** 0 = active in the last 2 weeks, 1 = active in the last 60 days,
 *  2 = quiet longer / never, 3 = exchange already over. Lower is better. */
export const availabilityTier = (p: Profile, now = Date.now()): 0 | 1 | 2 | 3 => {
  if (exchangeOver(p, now)) return 3;
  const active = ts(p.last_active_at);
  if (active > 0 && now - active <= ACTIVE_RECENT_DAYS * DAY_MS) return 0;
  if (active > 0 && now - active <= ACTIVE_SEASON_DAYS * DAY_MS) return 1;
  return 2;
};

export const profileCompleteness = (p: Profile) => {
  const fields = [
    p.name, p.university, p.avatar_url, p.bio, p.semester,
    p.home_university, p.city,
  ];
  return fields.filter(Boolean).length;
};

export const scoreRecommendation = (p: Profile, me: Profile) => {
  const myTags = me.personality_tags ?? [];
  const pTags = p.personality_tags ?? [];
  let score = 0;
  if (me.university && p.university === me.university) score += RECOMMENDATION_WEIGHTS.sameUniversity;
  if (me.semester && p.semester === me.semester) score += RECOMMENDATION_WEIGHTS.sameSemester;
  score += myTags.filter((t) => pTags.includes(t)).length * RECOMMENDATION_WEIGHTS.sharedTag;

  const arrivalGapDays = daysBetween(me.arrival_date, p.arrival_date);
  if (arrivalGapDays !== null) {
    if (arrivalGapDays <= 7) score += RECOMMENDATION_WEIGHTS.arrivalWithin7Days;
    else if (arrivalGapDays <= 14) score += RECOMMENDATION_WEIGHTS.arrivalWithin14Days;
  }

  return score;
};

// Photo > recent join > recent active > completeness. Used for filtered /students
// results, By City selected city, and as the tail of the recommendation sort.
export const compareFiltered = (a: Profile, b: Profile, now = Date.now()): number => {
  if (PROFILE_PHOTO_PRIORITY) {
    const ap = hasPhoto(a), bp = hasPhoto(b);
    if (ap !== bp) return ap ? -1 : 1;
  }

  const cA = ts(a.created_at), cB = ts(b.created_at);
  const recentJoinA = now - cA <= RECENT_MS;
  const recentJoinB = now - cB <= RECENT_MS;
  if (recentJoinA !== recentJoinB) return recentJoinA ? -1 : 1;
  if (recentJoinA && recentJoinB && cA !== cB) return cB - cA;

  const aA = ts(a.last_active_at), aB = ts(b.last_active_at);
  const recentActiveA = aA > 0 && now - aA <= RECENT_MS;
  const recentActiveB = aB > 0 && now - aB <= RECENT_MS;
  if (recentActiveA !== recentActiveB) return recentActiveA ? -1 : 1;
  if (recentActiveA && recentActiveB && aA !== aB) return aB - aA;

  return profileCompleteness(b) - profileCompleteness(a);
};

// Availability > photo > score > filtered tail. Used by PeopleToMeet and the
// post-onboarding match reveal.
export const compareRecommendation = (
  a: Profile, b: Profile, me: Profile, now = Date.now()
): number => {
  const tA = availabilityTier(a, now), tB = availabilityTier(b, now);
  if (tA !== tB) return tA - tB;
  if (PROFILE_PHOTO_PRIORITY) {
    const ap = hasPhoto(a), bp = hasPhoto(b);
    if (ap !== bp) return ap ? -1 : 1;
  }
  const sA = scoreRecommendation(a, me);
  const sB = scoreRecommendation(b, me);
  if (sA !== sB) return sB - sA;
  return compareFiltered(a, b, now);
};

// Default (no filter) /students: photo > completeness. Preserved as-is.
export const compareDefault = (a: Profile, b: Profile): number => {
  const ap = hasPhoto(a), bp = hasPhoto(b);
  if (ap !== bp) return ap ? -1 : 1;
  return profileCompleteness(b) - profileCompleteness(a);
};
