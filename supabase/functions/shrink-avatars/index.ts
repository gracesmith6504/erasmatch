import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

// One-off maintenance: replace oversized profile photos (uploaded before
// in-browser compression existed, some up to 5 MB) with 512px copies made by
// Supabase's image resizer. Old files are kept and every swap is logged in
// avatar_shrink_log, so it can be undone.
//
// Auth: header x-job-token must match a job_tokens row with purpose
// 'shrink-avatars' that hasn't expired.
// Body: { "limit": 20, "dry_run": false }

const PUBLIC_PREFIX = "/storage/v1/object/public/avatars/"
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } })

serve(async (req) => {
  const supabaseUrl = Deno.env.get("SUPABASE_URL")!
  const supabase = createClient(supabaseUrl, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!)

  const token = req.headers.get("x-job-token") ?? ""
  if (token.length < 32) return json({ error: "forbidden" }, 403)
  const { data: tok } = await supabase
    .from("job_tokens")
    .select("expires_at")
    .eq("token", token)
    .eq("purpose", "shrink-avatars")
    .maybeSingle()
  if (!tok || (tok.expires_at && Date.parse(tok.expires_at) < Date.now())) return json({ error: "forbidden" }, 403)

  let opts: { limit?: number; dry_run?: boolean } = {}
  try { opts = await req.json() } catch { /* empty body */ }

  const { data: rows, error } = await supabase.rpc("list_big_avatars", {
    p_min_bytes: 300 * 1024,
    p_limit: Math.min(Math.max(opts.limit ?? 20, 1), 50),
  })
  if (error) {
    console.error("list_big_avatars failed", error)
    return json({ error: "query_failed" }, 500)
  }
  if (opts.dry_run) return json({ dry_run: true, count: rows?.length ?? 0 })

  const results: Record<string, number> = { shrunk: 0, skipped: 0, failed: 0 }
  for (const r of rows ?? []) {
    const log = (status: string, extra: Record<string, unknown> = {}) =>
      supabase.from("avatar_shrink_log").upsert({
        user_id: r.user_id, old_url: r.avatar_url, old_bytes: r.size_bytes, status, ...extra,
      })
    try {
      // Supabase image transformation: 512px, WebP when the client accepts it.
      const renderUrl =
        `${supabaseUrl}/storage/v1/render/image/public/avatars/${r.object_name}` +
        `?width=512&height=512&resize=cover&quality=80`
      const res = await fetch(renderUrl, { headers: { Accept: "image/webp,image/*" }, signal: AbortSignal.timeout(20000) })
      if (!res.ok) {
        await log(`render_${res.status}`)
        results.failed++
        continue
      }
      const contentType = res.headers.get("content-type") ?? "image/webp"
      const bytes = new Uint8Array(await res.arrayBuffer())
      if (bytes.length === 0 || bytes.length >= r.size_bytes) {
        await log("not_smaller", { new_bytes: bytes.length })
        results.skipped++
        continue
      }
      const ext = contentType.includes("webp") ? "webp" : contentType.includes("png") ? "png" : "jpg"
      const newName = `${r.user_id}/${crypto.randomUUID()}.${ext}`
      const up = await supabase.storage.from("avatars").upload(newName, bytes, {
        contentType, cacheControl: "31536000", upsert: false,
      })
      if (up.error) {
        await log("upload_failed")
        results.failed++
        continue
      }
      const newUrl = `${supabaseUrl}${PUBLIC_PREFIX}${newName}`
      // Only swap if the user hasn't changed their photo in the meantime.
      const { data: updated, error: updErr } = await supabase
        .from("profiles")
        .update({ avatar_url: newUrl })
        .eq("id", r.user_id)
        .eq("avatar_url", r.avatar_url)
        .select("id")
      if (updErr || !updated?.length) {
        await supabase.storage.from("avatars").remove([newName])
        await log(updErr ? "update_failed" : "changed_meanwhile")
        results.skipped++
        continue
      }
      await log("shrunk", { new_url: newUrl, new_bytes: bytes.length })
      results.shrunk++
    } catch (err) {
      console.error("shrink failed", { user: r.user_id, err })
      await log("error")
      results.failed++
    }
  }
  console.log("shrink-avatars run", results)
  return json({ ...results, processed: rows?.length ?? 0 })
})
