import { differenceInCalendarDays, format, parseISO, isValid, addDays } from "date-fns";
import type { Database } from "@/integrations/supabase/types";

export type FlatmateListing = Database["public"]["Tables"]["flatmate_listings"]["Row"];
export type FlatmateMatch = Database["public"]["Functions"]["get_flatmate_matches"]["Returns"][number];

export type FlatmateMode = "together" | "have_room";
export type FlatmateStatus = "looking" | "paused" | "found";
export type Tidiness = "very_tidy" | "relaxed";
export type Schedule = "early" | "night";
export type Vibe = "quiet" | "social";
export type LiveWith = "anyone" | "women" | "men";
export type Gender = "woman" | "man" | "non_binary";

/** What the form edits. Dates are yyyy-MM-dd. */
export interface FlatmateDraft {
  mode: FlatmateMode;
  move_in: string | null;
  move_out: string | null;
  budget: number;
  tidiness: Tidiness | null;
  schedule: Schedule | null;
  vibe: Vibe | null;
  smoker: boolean | null;
  live_with: LiveWith;
  gender: Gender | null;
  note: string;
  adult_confirmed: boolean;
}

export const BUDGET_MIN = 200;
export const BUDGET_MAX = 2000;
export const BUDGET_STEP = 25;
export const NOTE_MAX = 280;

/** Main list = move-in within this many days of yours (must match the SQL). */
export const CLOSE_DATES_DAYS = 45;

export const HABIT_PAIRS = [
  {
    key: "tidiness" as const,
    label: "Tidiness",
    options: [
      { value: "very_tidy", label: "Very tidy" },
      { value: "relaxed", label: "Relaxed" },
    ],
  },
  {
    key: "schedule" as const,
    label: "Schedule",
    options: [
      { value: "early", label: "Early bird" },
      { value: "night", label: "Night owl" },
    ],
  },
  {
    key: "vibe" as const,
    label: "At home",
    options: [
      { value: "quiet", label: "Quiet" },
      { value: "social", label: "Social" },
    ],
  },
];

const HABIT_LABEL: Record<string, string> = {
  very_tidy: "Very tidy",
  relaxed: "Relaxed about mess",
  early: "Early bird",
  night: "Night owl",
  quiet: "Quiet at home",
  social: "Social at home",
};

/**
 * Typical price of a room in a shared flat, EUR/month. From HousingAnywhere,
 * Idealista and Erasmus Play price reports, late 2025 to Dec 2026. Keys are
 * lower-case city names; only cities with good data have a hint.
 */
const ROOM_PRICE_HINTS: Record<string, [number, number]> = {
  madrid: [550, 750],
  barcelona: [600, 800],
  lisbon: [450, 650],
  lisboa: [450, 650],
  milan: [550, 750],
  milano: [550, 750],
  rome: [550, 750],
  roma: [550, 750],
  bologna: [550, 750],
  valencia: [350, 500],
  budapest: [300, 450],
  granada: [250, 400],
};

export function roomPriceHint(city: string | null | undefined): [number, number] | null {
  if (!city) return null;
  const key = city
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
  return ROOM_PRICE_HINTS[key] ?? null;
}

const parseDate = (iso: string | null | undefined): Date | null => {
  if (!iso) return null;
  const d = parseISO(iso);
  return isValid(d) ? d : null;
};

/** "3 Feb 2027". */
export function shortDate(iso: string | null | undefined): string {
  const d = parseDate(iso);
  return d ? format(d, "d MMM yyyy") : "";
}

/** "Active today", "Active 3 days ago", "Active 2 weeks ago", or null if long ago / unknown. */
export function activeLabel(iso: string | null | undefined, now = new Date()): string | null {
  const d = iso ? new Date(iso) : null;
  if (!d || isNaN(d.getTime())) return null;
  const days = differenceInCalendarDays(now, d);
  if (days <= 0) return "Active today";
  if (days === 1) return "Active yesterday";
  if (days < 14) return `Active ${days} days ago`;
  if (days < 45) return `Active ${Math.round(days / 7)} weeks ago`;
  return null;
}

/** "5 months", "3 weeks", "1 year". */
export function stayLength(moveIn: string | null | undefined, moveOut: string | null | undefined): string | null {
  const a = parseDate(moveIn);
  const b = parseDate(moveOut);
  if (!a || !b || b <= a) return null;
  const days = differenceInCalendarDays(b, a);
  if (days < 28) {
    const w = Math.max(1, Math.round(days / 7));
    return `${w} week${w === 1 ? "" : "s"}`;
  }
  const months = Math.round(days / 30.4);
  if (months >= 11 && months <= 13) return "1 year";
  return `${months} month${months === 1 ? "" : "s"}`;
}

export function euros(n: number): string {
  return `€${n.toLocaleString("en-IE")}`;
}

export function budgetLine(mode: string, budget: number): string {
  return mode === "have_room" ? `Room is ${euros(budget)}/month` : `Up to ${euros(budget)}/month`;
}

/** Plain-language "why you might get on" chips, at most three. */
export function reasonLabels(m: Pick<FlatmateMatch, "reasons" | "tidiness" | "schedule" | "vibe">): string[] {
  const out: string[] = [];
  for (const r of m.reasons ?? []) {
    switch (r) {
      case "has_room":
        // shown as a badge on the card instead
        break;
      case "needs_room":
        out.push("Needs a room");
        break;
      case "move_in_week":
        out.push("Same move-in week");
        break;
      case "move_in_close":
        out.push("Similar move-in");
        break;
      case "leave_close":
        out.push("Leaving around the same time");
        break;
      case "budget_close":
        out.push("Similar budget");
        break;
      case "same_tidiness":
        out.push(m.tidiness === "very_tidy" ? "Both very tidy" : "Both relaxed about mess");
        break;
      case "same_schedule":
        out.push(m.schedule === "early" ? "Both early birds" : "Both night owls");
        break;
      case "same_vibe":
        out.push(m.vibe === "quiet" ? "Both like a quiet home" : "Both like a social home");
        break;
      case "both_non_smokers":
        out.push("Both non-smokers");
        break;
      case "same_uni":
        out.push("Same university");
        break;
    }
  }
  return out.slice(0, 3);
}

/** One honest "worth knowing" chip, or null. */
export function mismatchLabel(m: Pick<FlatmateMatch, "mismatch" | "smoker">): string | null {
  switch (m.mismatch) {
    case "smoking":
      return m.smoker ? "Smoker" : "Non-smoker";
    case "schedule":
      return "Different schedule";
    case "tidiness":
      return "Different on tidiness";
    case "vibe":
      return "Different on quiet vs social";
    case "budget":
      return "Different budget";
    default:
      return null;
  }
}

/** Their habits that the chips above don't already say. */
export function extraHabitLabels(
  m: Pick<FlatmateMatch, "tidiness" | "schedule" | "vibe" | "smoker" | "reasons" | "mismatch">
): string[] {
  const r = new Set(m.reasons ?? []);
  return habitLabels({
    tidiness: r.has("same_tidiness") || m.mismatch === "tidiness" ? null : m.tidiness,
    schedule: r.has("same_schedule") || m.mismatch === "schedule" ? null : m.schedule,
    vibe: r.has("same_vibe") || m.mismatch === "vibe" ? null : m.vibe,
    smoker: r.has("both_non_smokers") || m.mismatch === "smoking" ? null : m.smoker,
  });
}

/** The person's own habits, as short labels. */
export function habitLabels(m: Pick<FlatmateMatch, "tidiness" | "schedule" | "vibe" | "smoker">): string[] {
  const out: string[] = [];
  if (m.tidiness) out.push(HABIT_LABEL[m.tidiness]);
  if (m.schedule) out.push(HABIT_LABEL[m.schedule]);
  if (m.vibe) out.push(HABIT_LABEL[m.vibe]);
  if (m.smoker === true) out.push("Smoker");
  if (m.smoker === false) out.push("Non-smoker");
  return out;
}

/**
 * Soft warning for notes that look like they ask for money or move the chat
 * off the site, the usual pattern in room scams.
 */
export function noteWarning(note: string): string | null {
  const t = note.toLowerCase();
  if (/\b[a-z]{2}\d{2}(?:\s?[a-z0-9]{4}){3,7}\b/i.test(note.replace(/-/g, " "))) {
    return "Looks like a bank number. Don't share payment details here.";
  }
  if (/(\+|00)\d[\d\s().-]{7,}\d/.test(note) || /\b\d{9,}\b/.test(note.replace(/\s/g, ""))) {
    return "Phone numbers are visible to everyone who sees your search. You can share yours in messages instead.";
  }
  if (/\b(deposit|dep[oó]sito|fianza|transfer|western union|bizum|paypal|wire)\b/.test(t)) {
    return "Please don't mention deposits or transfers here. Scammers use them, so it puts people off. Talk about money after a viewing and a contract.";
  }
  return null;
}

/** The first draft, filled from the profile where we can. */
export function defaultDraft(profile: {
  city?: string | null;
  arrival_date?: string | null;
  departure_date?: string | null;
} | null, today = new Date()): FlatmateDraft {
  const arrival = parseDate(profile?.arrival_date);
  const departure = parseDate(profile?.departure_date);
  const moveIn = arrival && arrival >= addDays(today, -30) ? profile!.arrival_date! : null;
  const moveOut = moveIn && departure && departure > arrival! ? profile!.departure_date! : null;
  const hint = roomPriceHint(profile?.city);
  return {
    mode: "together",
    move_in: moveIn,
    move_out: moveOut,
    budget: hint ? hint[1] : 600,
    tidiness: null,
    schedule: null,
    vibe: null,
    smoker: null,
    live_with: "anyone",
    gender: null,
    note: "",
    adult_confirmed: false,
  };
}

export function draftFromListing(l: FlatmateListing): FlatmateDraft {
  return {
    mode: l.mode as FlatmateMode,
    move_in: l.move_in,
    move_out: l.move_out,
    budget: l.budget,
    tidiness: (l.tidiness as Tidiness | null) ?? null,
    schedule: (l.schedule as Schedule | null) ?? null,
    vibe: (l.vibe as Vibe | null) ?? null,
    smoker: l.smoker,
    live_with: l.live_with as LiveWith,
    gender: (l.gender as Gender | null) ?? null,
    note: l.note ?? "",
    adult_confirmed: l.adult_confirmed,
  };
}

/** Problems that stop the form from saving, keyed by field. */
export function validateDraft(d: FlatmateDraft): Partial<Record<keyof FlatmateDraft, string>> {
  const errors: Partial<Record<keyof FlatmateDraft, string>> = {};
  const inDate = parseDate(d.move_in);
  const outDate = parseDate(d.move_out);
  if (!inDate) errors.move_in = "Pick your move-in date";
  if (inDate && outDate) {
    if (outDate <= inDate) errors.move_out = "Must be after your move-in date";
    else if (differenceInCalendarDays(outDate, inDate) > 400) errors.move_out = "That's more than a year after move-in";
  }
  if (d.budget < 100 || d.budget > 3000) errors.budget = "Pick a rent between €100 and €3,000";
  if (d.note.length > NOTE_MAX) errors.note = `Keep it under ${NOTE_MAX} characters`;
  if (!d.adult_confirmed) errors.adult_confirmed = "You need to be 18 or older";
  return errors;
}

/** Row to insert/update. city fields are set by the database. */
export function draftToRow(userId: string, d: FlatmateDraft) {
  return {
    user_id: userId,
    mode: d.mode,
    move_in: d.move_in!,
    move_out: d.move_out || null,
    budget: Math.round(d.budget),
    tidiness: d.tidiness,
    schedule: d.schedule,
    vibe: d.vibe,
    smoker: d.smoker,
    live_with: d.live_with,
    gender: d.gender,
    note: d.note.trim() ? d.note.trim().slice(0, NOTE_MAX) : null,
    adult_confirmed: d.adult_confirmed,
  };
}

/** Opening line for a first message, written like a person would. */
export function openingNote(m: Pick<FlatmateMatch, "first_name" | "mode" | "city_label">, myMode: string): string {
  if (m.mode === "have_room") {
    return `Hi ${m.first_name}! I saw you have a room in ${m.city_label}. Is it still free? I'm looking for a place too.`;
  }
  if (myMode === "have_room") {
    return `Hi ${m.first_name}! I have a room to fill in ${m.city_label} and saw you're looking. Want to chat?`;
  }
  return `Hi ${m.first_name}! I saw you're also looking for a flatmate in ${m.city_label}. Want to team up and look for a place together?`;
}
