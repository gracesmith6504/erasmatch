import { deepStrictEqual as eq, ok } from "node:assert"
import { airaloLink, buildEmail, isYearEndOffer, othersLine, type Recipient, subjectFor } from "./content.ts"

const base: Recipient = {
  user_id: "00000000-0000-0000-0000-000000000001",
  email: "a@example.com",
  first_name: "Ana",
  city: "Madrid",
  country: "Spain",
  arrival_date: "2027-01-24",
  days_until: 7,
  others_count: 5,
  other_names: ["Dan", "Ben", "Cat"],
}

Deno.test("subject counts down", () => {
  eq(subjectFor(base), "You're off to Madrid in 7 days ✈️")
  eq(subjectFor({ ...base, days_until: 1 }), "You're off to Madrid tomorrow ✈️")
})

Deno.test("subject can't carry header injection", () => {
  ok(!subjectFor({ ...base, city: "Madrid\r\nBcc: x@y.z" }).includes("\n"))
})

Deno.test("others line", () => {
  eq(othersLine(base), "Dan, Ben, Cat and 2 others")
  eq(othersLine({ ...base, others_count: 3 }), "Dan, Ben and Cat")
  eq(othersLine({ ...base, others_count: 1, other_names: ["Dan"] }), "Dan")
  eq(othersLine({ ...base, others_count: 2, other_names: [] }), "2 other students")
  eq(othersLine({ ...base, others_count: 0, other_names: [] }), "")
})

Deno.test("eSIM link goes to the country page with the right offer", () => {
  const std = airaloLink("Spain", "2027-01-10")
  eq(std.url, "https://airalo.pxf.io/c/7373558/2071037/15608?u=https%3A%2F%2Fwww.airalo.com%2Fspain-esim")
  ok(std.discount.startsWith("15%"))
  const ye = airaloLink("Spain", "2026-12-24")
  ok(ye.url.startsWith("https://airalo.pxf.io/c/7373558/4179136/15608?u="))
  ok(ye.discount.startsWith("50%"))
  eq(airaloLink("Atlantis", "2027-01-10").url, "https://airalo.pxf.io/c/7373558/2071037/15608")
  eq(airaloLink(null, "2027-01-10").url, "https://airalo.pxf.io/c/7373558/2071037/15608")
})

Deno.test("year-end window is Dec 21-28 inclusive", () => {
  eq(isYearEndOffer("2026-12-20"), false)
  eq(isYearEndOffer("2026-12-21"), true)
  eq(isYearEndOffer("2026-12-28"), true)
  eq(isYearEndOffer("2026-12-29"), false)
})

Deno.test("names and city are escaped in the HTML", () => {
  const { html } = buildEmail({ ...base, first_name: "<script>", city: "Ma<b>drid", other_names: ["<img>"] }, "2027-01-10")
  ok(!html.includes("<script>"))
  ok(!html.includes("Ma<b>drid"))
  ok(!html.includes("<img>"))
})

Deno.test("no partner offer unless asked for (no marketing opt-in yet)", () => {
  const { html, text } = buildEmail(base, "2027-01-10")
  ok(!html.includes("esim"))
  ok(!text.includes("eSIM"))
})

Deno.test("email mentions arrival, people, eSIM and disclosure", () => {
  const { html, text } = buildEmail(base, "2027-01-10", true)
  ok(html.includes("Sunday 24 January"))
  ok(html.includes("Dan, Ben, Cat and 2 others"))
  ok(html.includes("spain-esim"))
  ok(html.includes("ErasMatch partner"))
  ok(text.includes("students?city=Madrid"))
})

Deno.test("photo nudge only when there's no photo", () => {
  ok(buildEmail({ ...base, has_photo: false }, "2027-01-17").html.includes("Add a photo"))
  ok(buildEmail({ ...base, has_photo: false }, "2027-01-17").text.includes("Add one:"))
  ok(!buildEmail({ ...base, has_photo: true }, "2027-01-17").html.includes("Add a photo"))
  ok(!buildEmail(base, "2027-01-17").html.includes("Add a photo"))
})
