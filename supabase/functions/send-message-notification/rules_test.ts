import { deepStrictEqual as assertEquals } from "node:assert"
import { buildReplyUrl, DAILY_EMAIL_CAP, decideSend, safeTag } from "./rules.ts"

Deno.test("sends when nothing recent", () => {
  assertEquals(decideSend({ pairEmailedRecently: false, receiverEmailsLast24h: 0 }), { send: true })
})

Deno.test("pair cooldown wins over cap", () => {
  assertEquals(decideSend({ pairEmailedRecently: true, receiverEmailsLast24h: 0 }), { send: false, reason: "rate_limited" })
})

Deno.test("allows up to the cap, then stops", () => {
  assertEquals(decideSend({ pairEmailedRecently: false, receiverEmailsLast24h: DAILY_EMAIL_CAP - 1 }), { send: true })
  assertEquals(decideSend({ pairEmailedRecently: false, receiverEmailsLast24h: DAILY_EMAIL_CAP }), { send: false, reason: "daily_cap" })
  assertEquals(decideSend({ pairEmailedRecently: false, receiverEmailsLast24h: 10 }), { send: false, reason: "daily_cap" })
})

Deno.test("cap of 3 is the default", () => {
  assertEquals(DAILY_EMAIL_CAP, 3)
})

Deno.test("reply url opens the conversation", () => {
  const id = "3f2b8c1e-1111-2222-3333-444455556666"
  const url = new URL(buildReplyUrl(id))
  assertEquals(url.origin + url.pathname, "https://www.erasmatch.com/messages")
  assertEquals(url.searchParams.get("user"), id)
  assertEquals(url.searchParams.get("utm_campaign"), "message_notification")
})

Deno.test("reply url ignores anything that isn't a uuid", () => {
  const url = new URL(buildReplyUrl('x"><script>'))
  assertEquals(url.searchParams.get("user"), null)
  assertEquals(url.pathname, "/messages")
})

Deno.test("email tags are always valid for Resend", () => {
  assertEquals(safeTag("Madrid"), "Madrid")
  assertEquals(safeTag("San Sebastian"), "San_Sebastian")
  assertEquals(safeTag("Kraków"), "Krakow")
  assertEquals(safeTag("Orleans Cedex 2"), "Orleans_Cedex_2")
  assertEquals(safeTag("  "), "unknown")
  assertEquals(safeTag(null), "unknown")
  assertEquals(/^[A-Za-z0-9_-]+$/.test(safeTag("東京 / Tōkyō!")), true)
})
