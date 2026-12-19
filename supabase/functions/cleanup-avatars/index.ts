import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.112.3"

// Removes profile photos that no profile uses any more: old photos left behind
// when someone changes their picture, and photos of deleted accounts. Runs
// daily from a cron job (see migration 20261219130000_security_audit_fixes).
//
// Auth: header x-job-token must match a job_tokens row with purpose
// 'cleanup-avatars' that hasn't expired.
// Body: { "limit": 100, "dry_run": false }

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } })

serve(async (req) => {
  const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!)

  const token = req.headers.get("x-job-token") ?? ""
  if (token.length < 32) return json({ error: "forbidden" }, 403)
  const { data: tok } = await supabase
    .from("job_tokens")
    .select("expires_at")
    .eq("token", token)
    .eq("purpose", "cleanup-avatars")
    .maybeSingle()
  if (!tok || (tok.expires_at && Date.parse(tok.expires_at) < Date.now())) return json({ error: "forbidden" }, 403)

  let opts: { limit?: number; dry_run?: boolean } = {}
  try { opts = await req.json() } catch { /* empty body */ }
  const limit = Math.min(Math.max(opts.limit ?? 100, 1), 500)

  const { data: rows, error } = await supabase.rpc("list_orphan_avatars", { p_limit: limit })
  if (error) {
    console.error("list_orphan_avatars failed", error)
    return json({ error: "query_failed" }, 500)
  }
  const names = (rows ?? []).map((r: { name: string }) => r.name)
  if (opts.dry_run) return json({ dry_run: true, count: names.length })

  let removed = 0
  let failed = 0
  for (let i = 0; i < names.length; i += 100) {
    const batch = names.slice(i, i + 100)
    const { data, error: removeError } = await supabase.storage.from("avatars").remove(batch)
    if (removeError) {
      console.error("remove failed", removeError)
      failed += batch.length
    } else {
      removed += data?.length ?? 0
    }
  }
  console.log("cleanup-avatars", { found: names.length, removed, failed })
  return json({ found: names.length, removed, failed })
})
