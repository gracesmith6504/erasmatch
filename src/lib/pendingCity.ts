/** City a signed-out visitor picked on the homepage, to prefill onboarding. */
export const PENDING_CITY_KEY = "erasmatch_pending_city";

export function readPendingCity(): string {
  try {
    return sessionStorage.getItem(PENDING_CITY_KEY) ?? "";
  } catch {
    return "";
  }
}
