/**
 * Remembers who invited a visitor and which city they came from, so neither
 * is lost when they browse a few pages, leave, or sign up with Google (which
 * leaves the site for a redirect). Kept for 30 days in localStorage.
 */
const REF_KEY = "erasmatch.pendingRef";
const CITY_KEY = "erasmatch.pendingCity";
const MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;

const REF_RE = /^[A-Za-z0-9_-]{1,32}$/;

type Stored = { v: string; t: number };

function write(key: string, value: string) {
  try {
    localStorage.setItem(key, JSON.stringify({ v: value, t: Date.now() } satisfies Stored));
  } catch {
    // storage blocked (private mode in some webviews): nothing to do
  }
}

function read(key: string): string | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Stored;
    if (!parsed?.v || Date.now() - parsed.t > MAX_AGE_MS) {
      localStorage.removeItem(key);
      return null;
    }
    return parsed.v;
  } catch {
    return null;
  }
}

function clear(key: string) {
  try {
    localStorage.removeItem(key);
  } catch {
    // ignore
  }
}

export function savePendingRef(code: string | null | undefined) {
  if (code && REF_RE.test(code)) write(REF_KEY, code);
}
export const getPendingRef = () => {
  const v = read(REF_KEY);
  return v && REF_RE.test(v) ? v : null;
};
export const clearPendingRef = () => clear(REF_KEY);

export function savePendingCity(city: string | null | undefined) {
  const c = city?.trim();
  if (c && c.length <= 80) write(CITY_KEY, c);
}
export const getPendingCity = () => read(CITY_KEY);
export const clearPendingCity = () => clear(CITY_KEY);

/** Reads ?ref= and ?city= from any URL the visitor lands on. */
export function captureFromSearch(search: string) {
  const params = new URLSearchParams(search);
  savePendingRef(params.get("ref"));
  savePendingCity(params.get("signupCity"));
}
