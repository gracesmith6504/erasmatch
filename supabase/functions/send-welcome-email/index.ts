import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { Resend } from "npm:resend@2.0.0"

const resend = new Resend(Deno.env.get("RESEND_API_KEY"))

const corsHeaders = {
  'Access-Control-Allow-Origin': 'https://www.erasmatch.com',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

/** Resend tag values may only contain ASCII letters, numbers, "_" and "-".
 * Anything else (a space in "San Sebastian", an accent in "Kraków") makes
 * Resend reject the WHOLE email, so clean the value instead. */
function safeTag(value: string | null | undefined): string {
  const cleaned = (value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Za-z0-9_-]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 256)
  return cleaned || "unknown"
}

/** Escape HTML to prevent injection via user-supplied fields. */
function esc(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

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

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    // Only allow calls from the service role (the DB trigger
    // trigger_send_welcome_email, which sends the service-role JWT read from
    // vault via pg_net). See authorizeServiceRole() for the full reasoning.
    const authHeader = req.headers.get('Authorization') ?? ''
    if (!authHeader.startsWith('Bearer ') || authHeader.length <= 7) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }
    const authorized = await authorizeServiceRole(authHeader.slice(7).trim())
    if (!authorized) {
      return new Response(JSON.stringify({ error: 'Forbidden: service_role required' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const { record } = await req.json()

    if (!record || !record.email) {
      console.log("No record or email found, skipping")
      return new Response(JSON.stringify({ skipped: true }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const firstName = esc(record.name?.split(' ')[0] || 'there')
    const rawCity = String(record.city || '').trim()
    const city = esc(rawCity)
    // Subject line needs the raw (unescaped) city — HTML entities like &amp;
    // render literally in email subjects. Strip CR/LF to prevent header injection.
    const subjectCity = rawCity.replace(/[\r\n]+/g, ' ')
    const hasCity = rawCity.length > 0

    // Dynamic copy based on whether we have a city
    const subject = hasCity
      ? `You're heading to ${subjectCity}!`
      : 'Welcome to ErasMatch'

    const heroHeadline = hasCity
      ? `You're heading to ${city}!`
      : 'Your Erasmus adventure starts here!'

    const introParagraph = hasCity
      ? `Welcome to ErasMatch - the easiest way to meet other Erasmus students heading to ${city}.`
      : 'Welcome to ErasMatch - the easiest way to meet other Erasmus students heading to your city.'

    const bodyParagraph = "Your first week abroad doesn't have to be figuring everything out alone. Have someone to go to the welcome week events with, find flatmates, and make friends before you even arrive."

    const bullet1 = hasCity
      ? `🔍 See who else is heading to ${city}`
      : '🔍 See who else is heading to your city'

    const bullet2 = '💬 Message someone before you even arrive'

    const bullet3 = hasCity
      ? `🏙️ Jump into the ${city} group chat`
      : '🏙️ Jump into your city group chat'

    const bullet4 = '📶 Need data abroad? <a href="https://airalo.pxf.io/c/7373558/2071037/15608?utm_source=erasmatch&utm_medium=email&utm_campaign=airalo_welcome" style="color:#22C55E;text-decoration:underline;" target="_blank" rel="noopener noreferrer sponsored">Get an eSIM</a> before you fly - 15% off with NEWTOAIRALO15'

    const ctaText = hasCity
      ? `Find students in ${city}`
      : 'Find students near you'

    const ctaUrl = 'https://www.erasmatch.com/students?utm_source=erasmatch&utm_medium=email&utm_campaign=welcome'

    const emailResponse = await resend.emails.send({
      from: "ErasMatch <team@erasmatch.com>",
      to: [record.email],
      reply_to: "erasmatchbusiness@gmail.com",
      subject,
      headers: {
        'X-Entity-Ref-ID': record.id,
      },
      tags: [
        { name: 'email_type', value: 'welcome' },
        { name: 'city', value: safeTag(rawCity) },
      ],
      html: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin:0;padding:0;background-color:#f4f5f7;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f5f7;padding:40px 16px;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background-color:#ffffff;border-radius:16px;overflow:hidden;">

          <!-- Navy header -->
          <tr>
            <td style="background-color:#1e293b;padding:40px 40px 36px 40px;text-align:center;">
              <h1 style="margin:0 0 6px 0;font-size:30px;font-weight:800;letter-spacing:-0.5px;">
                <span style="color:#3B82F6;">Eras</span><span style="color:#22C55E;">Match</span>
              </h1>
              <p style="margin:0 0 24px 0;font-size:11px;color:rgba(255,255,255,0.45);letter-spacing:2px;text-transform:uppercase;">YOUR ERASMUS NETWORK</p>
              <h2 style="margin:0;font-size:22px;font-weight:700;color:#ffffff;line-height:1.3;">
                ${heroHeadline}
              </h2>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding:32px 36px 0 36px;">
              <p style="margin:0 0 16px 0;font-size:17px;line-height:1.5;color:#111827;">
                Hey ${firstName}! 👋
              </p>
              <p style="margin:0 0 16px 0;font-size:16px;line-height:1.6;color:#374151;">
                ${introParagraph}
              </p>
              <p style="margin:0 0 24px 0;font-size:16px;line-height:1.6;color:#374151;">
                ${bodyParagraph}
              </p>
            </td>
          </tr>

          <!-- Action items -->
          <tr>
            <td style="padding:0 36px;">
              <p style="margin:0 0 12px 0;font-size:15px;font-weight:600;color:#111827;">Here's what to do next:</p>
              <table cellpadding="0" cellspacing="0" width="100%" style="margin:0 0 28px 0;">
                <tr>
                  <td style="padding:10px 16px;font-size:15px;line-height:1.5;color:#374151;background-color:#eff6ff;border-radius:8px;">
                    ${bullet1}
                  </td>
                </tr>
                <tr><td style="height:8px;"></td></tr>
                <tr>
                  <td style="padding:10px 16px;font-size:15px;line-height:1.5;color:#374151;background-color:#f0fdf4;border-radius:8px;">
                    ${bullet2}
                  </td>
                </tr>
                <tr><td style="height:8px;"></td></tr>
                <tr>
                  <td style="padding:10px 16px;font-size:15px;line-height:1.5;color:#374151;background-color:#f0f9ff;border-radius:8px;">
                    ${bullet3}
                  </td>
                </tr>
                <tr><td style="height:8px;"></td></tr>
                <tr>
                  <td style="padding:10px 16px;font-size:15px;line-height:1.5;color:#374151;background-color:#faf5ff;border-radius:8px;">
                    ${bullet4}
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- CTA button -->
          <tr>
            <td align="center" style="padding:0 36px 32px 36px;">
              <a href="${ctaUrl}" style="display:inline-block;background-color:#22C55E;color:#ffffff;padding:14px 36px;border-radius:50px;text-decoration:none;font-weight:700;font-size:16px;letter-spacing:0.2px;">
                ${ctaText} &rarr;
              </a>
            </td>
          </tr>

          <!-- Sign off -->
          <tr>
            <td style="padding:0 36px 24px 36px;">
              <p style="margin:0;font-size:15px;line-height:1.5;color:#374151;">
                Welcome aboard!<br>
                <span style="color:#6B7280;">The ErasMatch team</span>
              </p>
            </td>
          </tr>

          <!-- P.S. -->
          <tr>
            <td style="padding:0 36px 28px 36px;">
              <p style="margin:0;font-size:14px;line-height:1.6;color:#6B7280;background-color:#f9fafb;padding:14px 16px;border-radius:10px;">
                <strong>P.S.</strong> Got a question, found a bug, or have a feature idea? Just reply to this email.
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding:20px 36px 24px 36px;border-top:1px solid #e5e7eb;">
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td align="center">
                    <p style="margin:0 0 6px 0;font-size:13px;font-weight:600;color:#9CA3AF;">
                      <span style="color:#3B82F6;">Eras</span><span style="color:#22C55E;">Match</span>
                    </p>
                    <p style="margin:0 0 4px 0;font-size:12px;color:#9CA3AF;">
                      <a href="https://www.erasmatch.com?utm_source=erasmatch&utm_medium=email&utm_campaign=welcome&utm_content=footer" style="color:#9CA3AF;text-decoration:none;">erasmatch.com</a>
                    </p>
                    <p style="margin:0;font-size:11px;color:#D1D5DB;">
                      You received this because you signed up for ErasMatch.
                      <a href="https://www.erasmatch.com/profile?utm_source=erasmatch&utm_medium=email&utm_campaign=welcome&utm_content=email_prefs" style="color:#D1D5DB;text-decoration:underline;">Email preferences</a>
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
      `,
    })

    // resend returns { data, error } instead of throwing; don't report a
    // rejected email as sent (a 422 here went unnoticed in Dec 2026).
    if (emailResponse.error) {
      console.error("Resend rejected the welcome email:", emailResponse.error)
      return new Response(JSON.stringify({ error: "email_send_failed" }), {
        status: 502,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    console.log("Welcome email sent successfully:", emailResponse)

    return new Response(JSON.stringify(emailResponse), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (error) {
    console.error("Error sending welcome email:", error)
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : String(error) }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    )
  }
})
