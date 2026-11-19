import { createHash } from "node:crypto"
import { isIP } from "node:net"
import { NextResponse } from "next/server"
import { createServiceRoleClient } from "@/lib/supabase/service-role"

const MAX_BODY_BYTES = 12_000
const REQUEST_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const categories = new Set([
  "Membership",
  "Contributions",
  "Payouts & cycle timing",
  "Account access",
  "Something else",
])

export async function POST(request: Request) {
  const origin = request.headers.get("origin")
  if (origin && origin !== new URL(request.url).origin) {
    return NextResponse.json({ error: "This request could not be accepted." }, { status: 403 })
  }

  let body: unknown
  try {
    const rawBody = await request.text()
    if (new TextEncoder().encode(rawBody).byteLength > MAX_BODY_BYTES) {
      return NextResponse.json({ error: "Your message is too large. Please shorten it and try again." }, { status: 413 })
    }
    body = JSON.parse(rawBody)
  } catch {
    return NextResponse.json({ error: "Enter your details and a message, then try again." }, { status: 400 })
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "Enter your details and a message, then try again." }, { status: 400 })
  }

  const values = body as Record<string, unknown>
  const requestId = typeof values.requestId === "string" && REQUEST_ID_PATTERN.test(values.requestId) ? values.requestId.toLowerCase() : ""
  const fullName = typeof values.name === "string" ? values.name.trim() : ""
  const email = typeof values.email === "string" ? values.email.trim().toLowerCase() : ""
  const category = typeof values.category === "string" ? values.category.trim() : ""
  const message = typeof values.message === "string" ? values.message.trim() : ""
  if (
    !requestId ||
    fullName.length < 2 || fullName.length > 100 ||
    email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    !categories.has(category) || message.length < 10 || message.length > 5000
  ) {
    return NextResponse.json({ error: "Check your name, email, topic, and message, then try again." }, { status: 400 })
  }

  const forwardedFor = request.headers.get("x-forwarded-for")
  const forwardedAddresses = forwardedFor?.split(",").map((address) => address.trim()) || []
  const clientAddress = [...forwardedAddresses].reverse().find((address) => isIP(address))
  const trustedAddress = clientAddress || (process.env.NODE_ENV === "development" ? "local-development" : null)
  if (!trustedAddress) {
    return NextResponse.json({ error: "Support requests are temporarily unavailable. Please try again later." }, { status: 503 })
  }

  try {
    const supabase = createServiceRoleClient()
    const clientKey = createHash("sha256").update(trustedAddress).digest("hex")
    const { data: accepted, error } = await supabase.rpc("submit_gnf_public_inquiry", {
      _request_id: requestId,
      _client_key: clientKey,
      _full_name: fullName,
      _email: email,
      _category: category,
      _message: message,
    })
    if (error) {
      return NextResponse.json({ error: "Support requests are temporarily unavailable. Please try again later." }, { status: 503 })
    }
    if (!accepted) {
      return NextResponse.json({ error: "Too many requests from this connection. Please try again later." }, { status: 429 })
    }
    return NextResponse.json({ submitted: true }, { status: 202 })
  } catch {
    return NextResponse.json({ error: "Support requests are temporarily unavailable. Please try again later." }, { status: 503 })
  }
}
