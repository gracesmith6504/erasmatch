import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"
import { Resend } from "npm:resend@2.0.0"
import { buildEmail, type Recipient } from "./content.ts"

// Pre-departure email. Called once a day by the pg_cron job
// "predeparture-email" with the service-role key. Emails people whose arrival
// date is about a week away (see find_predeparture_recipients) and logs each
// send in predeparture_email_log so nobody gets it twice.
//
// Body options (service role only):
//   {}                        send to everyone due today
//   { "dry_run": true }       list who would get it, send nothing
//   { "preview": true }       send one sample to the ErasMatch inbox only

const resend = new Resend(Deno.env.get("RESEND_API_KEY"))
const PREVIEW_TO = "erasmatchbusiness@gmail.com"
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } })

/** Constant-time string comparison (no early exit on first mismatch). */
function timingSafeEqual(a: string, b: string): boolean {
  const enc = new TextEncoder()
  const ab = enc.encode(a)
  const bb = enc.encode(b)
  const len = Math.max(ab.length, bb.length)
  let diff = ab.length ^ bb.length
  for (let i = 0; i < len; i++) {
    diff |= (ab[i] ?? 0) ^ (bb[i] ?? 0)
  }
  return diff === 0
}

/** Decode a JWT payload WITHOUT verifying it. Only used as a cheap pre-filter. */
function decodeJwtPayloadUnverified(token: string): Record<string, unknown> | null {
  try {
    const parts = token.split('.')
    if (parts.length !== 3) return null
    let b64 = parts[1].replace(/-/g, '+').replace(/_/g, '/')
    while (b64.length % 4 !== 0) b64 += '='
    const payload = JSON.parse(atob(b64))
    return payload && typeof payload === 'object' ? payload : null
  } catch {
    return null
  }
}

/**
 * Decide whether the bearer token is a genuine service-role credential.
 *
 * Why this exists: commit f0eab6e only base64-decoded the JWT and checked
 * role === 'service_role'. With verify_jwt = false nothing ever checked the
 * signature, so anyone could forge `x.eyJyb2xlIjoic2VydmljZV9yb2xlIn0.x` and
 * send branded mail from team@erasmatch.com to any address.
 *
 * Edge functions are NOT given the project JWT secret (only SUPABASE_URL,
 * SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, SUPABASE_DB_URL are standard),
 * and legacy HS256 keys are not published in the JWKS endpoint, so we cannot
 * verify the HMAC locally. Instead, in order:
 *
 *   1. Fast path: constant-time compare against SUPABASE_SERVICE_ROLE_KEY.
 *      This is the normal case (vault copy == env var).
 *   2. Drift path (vault copy != env var string, e.g. a re-issued key):
 *      the unverified role claim must say service_role, and then the token
 *      must be ACCEPTED BY SUPABASE AUTH on an admin-only endpoint. GoTrue
 *      verifies the signature with the project secret and requires the
 *      service_role claim for /auth/v1/admin/*, so this is real signature
 *      verification done server-side, independent of the function gateway.
 *   3. Anything else (including network errors in step 2) is rejected.
 *      There is deliberately no "accept the unverified payload" fallback.
 *
 * In addition config.toml sets verify_jwt = true for this function, so the
 * gateway also rejects forged signatures before this code runs (defence in
 * depth; the real service-role key is a valid project JWT so the trigger
 * still passes). This code must not rely on that setting, because a deploy
 * from the dashboard or with --no-verify-jwt silently turns it off.
 */
async function authorizeServiceRole(token: string): Promise<boolean> {
  const envKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
  if (envKey && timingSafeEqual(token, envKey)) return true

  const payload = decodeJwtPayloadUnverified(token)
  if (!payload || payload.role !== 'service_role') return false

  const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? ''
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? ''
  if (!supabaseUrl || !anonKey) return false

  try {
    const res = await fetch(`${supabaseUrl}/auth/v1/admin/users?page=1&per_page=1`, {
      method: 'GET',
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${token}`,
      },
      signal: AbortSignal.timeout(5000),
    })
    // Drain the body so the connection can be reused; we never inspect it.
    await res.body?.cancel()
    return res.status === 200
  } catch (err) {
    console.error('Service-role verification request failed:', err)
    return false
  }
}

/** The daily cron job authenticates with a purpose-limited job token (see
 * public.job_tokens) instead of the service-role key. */
async function hasJobToken(req: Request): Promise<boolean> {
  const token = req.headers.get("x-job-token") ?? ""
  if (token.length < 32) return false
  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!)
  const { data } = await admin
    .from("job_tokens")
    .select("expires_at")
    .eq("token", token)
    .eq("purpose", "predeparture")
    .maybeSingle()
  return !!data && (!data.expires_at || Date.parse(data.expires_at) > Date.now())
}

serve(async (req) => {
  const authHeader = req.headers.get("Authorization") ?? ""
  const serviceRole = authHeader.startsWith("Bearer ") && (await authorizeServiceRole(authHeader.slice(7).trim()))
  if (!serviceRole && !(await hasJobToken(req))) {
    return json({ error: "Forbidden" }, 403)
  }

  let opts: { dry_run?: boolean; preview?: boolean } = {}
  try {
    opts = await req.json()
  } catch {
    // empty body is fine
  }

  const today = new Date().toISOString().slice(0, 10)

  if (opts.preview) {
    const sample: Recipient = {
      user_id: "preview",
      email: PREVIEW_TO,
      first_name: "Grace",
      city: "Madrid",
      country: "Spain",
      arrival_date: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
      days_until: 7,
      others_count: 5,
      other_names: ["Ana", "Ben", "Chiara"],
    }
    const { subject, html, text } = buildEmail(sample, today)
    const res = await resend.emails.send({
      from: "ErasMatch <team@erasmatch.com>",
      to: [PREVIEW_TO],
      reply_to: "erasmatchbusiness@gmail.com",
      subject: `[Preview] ${subject}`,
      html,
      text,
    })
    return json({ preview: true, error: res.error ?? null })
  }

  const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!)
  const { data, error } = await supabase.rpc("find_predeparture_recipients", { p_limit: 50 })
  if (error) {
    console.error("find_predeparture_recipients failed", error)
    return json({ error: "query_failed" }, 500)
  }
  const recipients = (data ?? []) as Recipient[]

  // Who has no photo yet, for the short "add a photo" line. If this lookup
  // fails, send the email without the line rather than not at all.
  if (recipients.length > 0) {
    const { data: photos, error: photoError } = await supabase
      .from("profiles")
      .select("id, avatar_url")
      .in("id", recipients.map((r) => r.user_id))
    if (photoError) console.error("photo lookup failed", photoError)
    else {
      const withPhoto = new Set((photos ?? []).filter((p) => p.avatar_url).map((p) => p.id))
      for (const r of recipients) r.has_photo = withPhoto.has(r.user_id)
    }
  }

  if (opts.dry_run) {
    return json({
      dry_run: true,
      count: recipients.length,
      recipients: recipients.map((r) => ({ city: r.city, days_until: r.days_until, others: r.others_count })),
    })
  }

  let sent = 0
  let failed = 0
  for (const r of recipients) {
    // Claim first so two overlapping runs can't both email the same person.
    const { data: claim, error: claimError } = await supabase
      .from("predeparture_email_log")
      .upsert({ user_id: r.user_id, arrival_date: r.arrival_date }, { onConflict: "user_id,arrival_date", ignoreDuplicates: true })
      .select("user_id")
    if (claimError) {
      console.error("claim failed", { user: r.user_id, claimError })
      failed++
      continue
    }
    if (!claim || claim.length === 0) continue // someone else already sent it

    const release = () =>
      supabase.from("predeparture_email_log").delete().eq("user_id", r.user_id).eq("arrival_date", r.arrival_date)

    try {
      const { subject, html, text } = buildEmail(r, today)
      const res = await resend.emails.send({
        from: "ErasMatch <team@erasmatch.com>",
        to: [r.email],
        reply_to: "erasmatchbusiness@gmail.com",
        subject,
        html,
        text,
        tags: [{ name: "category", value: "predeparture" }],
      })
      if (res.error) {
        console.error("Resend rejected predeparture email", { user: r.user_id, error: res.error })
        await release()
        failed++
        continue
      }
      sent++
    } catch (err) {
      console.error("predeparture send threw", { user: r.user_id, err })
      await release()
      failed++
    }
  }

  console.log("predeparture run", { due: recipients.length, sent, failed })
  return json({ due: recipients.length, sent, failed })
})
