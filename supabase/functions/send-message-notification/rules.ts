// Pure decision helpers for send-message-notification, kept separate so they
// can be unit-tested without Supabase or Resend. Tests run in CI before each
// deploy (see .github/workflows/deploy-edge-functions.yml).

/** Most instant message emails one person receives in a rolling 24 hours.
 * Messages beyond this aren't lost: the receiver still gets the unread
 * reminder (send-nudge-email), which covers every unread message. */
export const DAILY_EMAIL_CAP = 3

/** Minimum gap between instant emails for the same sender -> receiver pair. */
export const PAIR_COOLDOWN_MINUTES = 15

export type SkipReason = "rate_limited" | "daily_cap"

export function decideSend(opts: {
  /** An email for this sender -> receiver pair went out within the cooldown. */
  pairEmailedRecently: boolean
  /** Instant message emails this receiver got in the last 24 hours. */
  receiverEmailsLast24h: number
  cap?: number
}): { send: true } | { send: false; reason: SkipReason } {
  if (opts.pairEmailedRecently) return { send: false, reason: "rate_limited" }
  const cap = opts.cap ?? DAILY_EMAIL_CAP
  if (opts.receiverEmailsLast24h >= cap) return { send: false, reason: "daily_cap" }
  return { send: true }
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** Reply link that opens the conversation with the sender directly. Falls back
 * to the inbox if the id isn't a plain UUID, so nothing odd ends up in a URL. */
export function buildReplyUrl(senderId: string): string {
  const base = "https://www.erasmatch.com/messages"
  const utm = "utm_source=erasmatch&utm_medium=email&utm_campaign=message_notification&utm_content=reply_cta"
  return UUID_RE.test(senderId) ? `${base}?user=${senderId}&${utm}` : `${base}?${utm}`
}

/** Resend tag values may only contain ASCII letters, numbers, "_" and "-".
 * Anything else (a space in "San Sebastian", an accent in "Kraków") makes
 * Resend reject the WHOLE email, so clean the value instead. */
export function safeTag(value: string | null | undefined): string {
  const cleaned = (value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Za-z0-9_-]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 256)
  return cleaned || "unknown"
}
