"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"

export function PasswordResetForm({ mode }: { mode: "request" | "update" }) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setMessage("")
    setError("")
    const form = new FormData(event.currentTarget)
    const supabase = createClient()

    try {
      if (mode === "request") {
        const email = String(form.get("email") || "").trim().toLowerCase()
        const redirectTo = process.env.NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL ??
          `${window.location.origin}/auth/callback?next=/reset-password`
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, { redirectTo })
        if (resetError) throw resetError
        setMessage("If an account uses that email, a password reset link is on its way. Check your inbox.")
      } else {
        const password = String(form.get("password") || "")
        const confirmation = String(form.get("password_confirmation") || "")
        if (password.length < 8) {
          setError("Choose a password with at least 8 characters.")
          return
        }
        if (password !== confirmation) {
          setError("Those passwords do not match.")
          return
        }
        const { error: updateError } = await supabase.auth.updateUser({ password })
        if (updateError) throw updateError
        setMessage("Your password has been updated. Taking you to your member account…")
        router.replace("/dashboard")
        router.refresh()
      }
    } catch {
      setError(mode === "request"
        ? "We couldn’t start password recovery. Please wait a moment and try again."
        : "This reset link may have expired. Request a new link and try again.")
    } finally {
      setBusy(false)
    }
  }

  return <form className="gnf-auth-form" onSubmit={submit}>
    {mode === "request" ? <label>Email address<input name="email" type="email" autoComplete="email" maxLength={254} required /></label> : <>
      <label htmlFor="new-password">New password<input id="new-password" name="password" type="password" autoComplete="new-password" minLength={8} maxLength={128} required /></label>
      <label htmlFor="password-confirmation">Confirm new password<input id="password-confirmation" name="password_confirmation" type="password" autoComplete="new-password" minLength={8} maxLength={128} required /></label>
    </>}
    {error && <p className="gnf-form-error" role="alert">{error}</p>}
    {message && <p className="gnf-form-notice" role="status">{message}</p>}
    <button className="button button-dark" disabled={busy}>{busy ? "Please wait…" : mode === "request" ? "Send reset link" : "Update password"}</button>
  </form>
}
