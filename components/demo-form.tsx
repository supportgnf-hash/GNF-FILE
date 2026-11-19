"use client"

import { FormEvent, useRef, useState } from "react"
import { CheckCircle2, LoaderCircle } from "lucide-react"

export function DemoForm() {
  const [submitted, setSubmitted] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const requestRef = useRef<{ fingerprint: string; requestId: string } | null>(null)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const values = {
      name: String(form.get("name") || ""),
      email: String(form.get("email") || ""),
      category: String(form.get("category") || ""),
      message: String(form.get("message") || ""),
    }
    const fingerprint = JSON.stringify(values)
    const previousRequest = requestRef.current
    const requestId = previousRequest?.fingerprint === fingerprint ? previousRequest.requestId : crypto.randomUUID()
    requestRef.current = { fingerprint, requestId }
    setBusy(true)
    setError("")
    try {
      const response = await fetch("/api/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(30_000),
        body: JSON.stringify({ ...values, requestId }),
      })
      const result = await response.json().catch(() => null)
      if (!response.ok) throw new Error(typeof result?.error === "string" ? result.error : "Your message could not be sent. Please try again.")
      requestRef.current = null
      setSubmitted(true)
    } catch (caught) {
      setError(caught instanceof DOMException && caught.name === "TimeoutError"
        ? "We couldn’t confirm delivery. Please try again in a moment or contact GNF support."
        : caught instanceof Error ? caught.message : "Your message could not be sent. Please try again.")
    } finally {
      setBusy(false)
    }
  }

  if (submitted) return <div className="form-success" role="status"><CheckCircle2 /><div><strong>Message received</strong><p>Your support request has been saved for the GNF team to review.</p></div></div>

  return <form className="site-form" onSubmit={submit}>
    <div className="form-row"><label>Your name<input required name="name" autoComplete="name" minLength={2} maxLength={100} placeholder="Full name" /></label><label>Email address<input required name="email" type="email" autoComplete="email" maxLength={254} placeholder="you@example.com" /></label></div>
    <label>How can we help?<select name="category" defaultValue="Membership"><option>Membership</option><option>Contributions</option><option>Payouts &amp; cycle timing</option><option>Account access</option><option>Something else</option></select></label>
    <label>Message<textarea required name="message" minLength={10} maxLength={5000} rows={5} placeholder="Tell us a little about what you need…" /></label>
    {error && <p className="gnf-form-error" role="alert">{error}</p>}
    <button className="button button-dark" type="submit" disabled={busy}>{busy ? <><LoaderCircle aria-hidden="true" /> Sending…</> : <>Send support request <span aria-hidden="true">→</span></>}</button>
    <p className="form-note" aria-live="polite">Your message is stored privately and is visible to authorized GNF administrators.</p>
  </form>
}
