"use client"

import Link from "next/link"
import { useState } from "react"
import { useRouter } from "next/navigation"
import { LockKeyhole, Mail } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { siteConfig } from "@/lib/site-config"

type Tier = { id: string; name: string; group_size: number; weekly_amount: number | null; currency_code: string; country_code: string }
type Country = { country_code: string; country_name: string; currency_code: string; currency_symbol: string; primary_language: string; secondary_languages: string[] }
type Agreement = { id: string; country_code: string; version: string; content: { sections?: { title?: string; content?: string }[] }; content_hash: string; effective_at: string | null }

export function AuthForm({ mode, tiers = [], countries = [], agreements = [], initialReferralCode = "", redirectTo = "/dashboard" }: { mode: "login" | "register"; tiers?: Tier[]; countries?: Country[]; agreements?: Agreement[]; initialReferralCode?: string; redirectTo?: string }) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState("")
  const [error, setError] = useState("")
  const isRegister = mode === "register"
  const firstOpenCountry = countries.find((country) => agreements.some((agreement) => agreement.country_code === country.country_code))
  const [countryCode, setCountryCode] = useState(firstOpenCountry?.country_code || countries[0]?.country_code || "")
  const [preferredTierId, setPreferredTierId] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const selectedCountry = countries.find((country) => country.country_code === countryCode)
  const selectedTiers = tiers
    .filter((tier) => tier.country_code === countryCode && tier.currency_code === selectedCountry?.currency_code)
    .sort((first, second) => first.group_size - second.group_size || first.name.localeCompare(second.name))
  const currentAgreement = agreements.find((agreement) => agreement.country_code === countryCode)

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setNotice("")
    setError("")
    setBusy(true)
    const form = new FormData(event.currentTarget)
    const email = String(form.get("email") || "").trim().toLowerCase()
    const password = String(form.get("password") || "")
    const supabase = createClient()

    try {
      if (isRegister) {
        const confirmationCallback = new URL("/auth/callback", window.location.origin)
        confirmationCallback.searchParams.set("next", "/login?confirmed=1")
        const emailRedirectTo = process.env.NODE_ENV !== "production" && process.env.NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL
          ? process.env.NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL
          : confirmationCallback.toString()
        const { data, error: authError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo,
            data: {
              full_name: String(form.get("full_name") || "").trim(),
              phone: String(form.get("phone") || "").trim(),
              country: selectedCountry?.country_name || "",
              country_code: countryCode,
              currency_code: selectedCountry?.currency_code || "",
              preferred_language: selectedCountry?.primary_language || "",
              preferred_tier_id: selectedTiers.some((tier) => tier.id === preferredTierId) ? preferredTierId : "",
              referral_code: String(form.get("referral_code") || "").trim().toUpperCase(),
              agreement_accepted: form.get("agreement_accepted") === "on" ? "true" : "false",
              agreement_version_id: currentAgreement?.id || "",
            },
          },
        })
        if (authError) {
          const message = authError.message.toLowerCase()
          const code = authError.code?.toLowerCase() || ""
          if (authError.status === 429 || message.includes("rate limit") || message.includes("too many")) throw new Error("Too many attempts. Please wait a few minutes and try again.")
          if (message.includes("password") && (message.includes("weak") || message.includes("least"))) throw new Error("Choose a stronger password with at least 8 characters.")
          if (message.includes("invalid email") || message.includes("email_address_invalid")) throw new Error("Enter a valid email address and try again.")
          if (code === "user_already_exists" || code === "email_exists" || message.includes("already registered")) throw new Error("If you already have an account, sign in or reset your password. Otherwise, try again with a different email address.")
          if (code === "email_address_not_authorized" || message.includes("email address is not authorized")) throw new Error("This project can’t send confirmation emails to that address yet. Please contact GNF support or use an address enabled for GNF.")
          if (message.includes("membership registration is not open")) throw new Error("Registration is not open for this country yet. Please contact GNF support.")
          if ((authError.status ?? 0) >= 500 || message.includes("database error")) throw new Error("Account setup is temporarily unavailable. Please try again later.")
          throw new Error("We couldn’t create your account with those details. Please check them or contact GNF support.")
        }
        if (data.session) {
          router.replace("/dashboard")
          router.refresh()
        } else setNotice("Check your email for a confirmation link to finish setting up your account.")
      } else {
        const { error: authError } = await supabase.auth.signInWithPassword({ email, password })
        if (authError) {
          const message = authError.message.toLowerCase()
          if (message.includes("confirm")) throw new Error("Please confirm your email before signing in. Check your inbox for the confirmation link.")
          if (message.includes("rate limit") || message.includes("too many")) throw new Error("Too many attempts. Please wait a few minutes and try again.")
          throw new Error("Invalid email or password.")
        }
        await fetch("/api/auth/bootstrap-admin", { method: "POST" })
        await supabase.auth.refreshSession()
        router.replace(redirectTo)
        router.refresh()
      }
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : ""
      const safeMessages = [
        "Too many attempts. Please wait a few minutes and try again.",
        "Choose a stronger password with at least 8 characters.",
        "Enter a valid email address and try again.",
        "We couldn’t create your account with those details. Please check them or contact GNF support.",
        "This project can’t send confirmation emails to that address yet. Please contact GNF support or use an address enabled for GNF.",
        "Please confirm your email before signing in. Check your inbox for the confirmation link.",
        "Invalid email or password.",
      ]
      setError(safeMessages.includes(message) ? message : "We couldn’t complete your request. Please try again in a moment or contact GNF support.")
    } finally {
      setBusy(false)
    }
  }

  return <form className="gnf-auth-form" onSubmit={submit}>
    <>
      {isRegister && <>
        <label>Full name<input name="full_name" autoComplete="name" minLength={2} maxLength={100} required /></label>
        <div className="gnf-form-row">
          <label>Phone<input name="phone" type="tel" autoComplete="tel" maxLength={30} required /></label>
          <label>Country<select name="country_code" value={countryCode} onChange={(event) => { setCountryCode(event.target.value); setPreferredTierId("") }} required>{countries.map((country) => <option key={country.country_code} value={country.country_code}>{country.country_name} · {country.currency_code} ({country.currency_symbol})</option>)}</select></label>
        </div>
        {selectedCountry && <p className="gnf-country-hint">Currency: {selectedCountry.currency_code} · Language: {selectedCountry.primary_language}{selectedCountry.secondary_languages.length ? ` + ${selectedCountry.secondary_languages.join(", ")}` : ""}</p>}
        <label>Preferred tier<select name="preferred_tier_id" value={preferredTierId} onChange={(event) => setPreferredTierId(event.target.value)}><option value="">{selectedTiers.length ? "Choose a tier" : "No active tiers available"}</option>{selectedTiers.map((tier) => <option key={tier.id} value={tier.id}>{tier.name} · {tier.group_size} persons{tier.weekly_amount == null ? "" : ` · ${selectedCountry?.currency_symbol || ""}${Number(tier.weekly_amount).toFixed(2)}/week`}</option>)}</select></label>
        <label>Referral code <span>(optional)</span><input name="referral_code" defaultValue={initialReferralCode.toUpperCase()} maxLength={32} autoCapitalize="characters" autoComplete="off" /></label>
        {currentAgreement && <div className="gnf-agreement-consent"><div className="gnf-agreement-heading"><span className="eyebrow">CURRENT MEMBER AGREEMENT · {currentAgreement.version}</span><Link href={`/legal/${countryCode.toLowerCase()}`} target="_blank" rel="noreferrer">Read full agreement</Link></div><div className="gnf-agreement-excerpt">{(currentAgreement.content.sections || []).map((section, index) => <section key={`${section.title}-${index}`}><strong>{section.title}</strong><p>{section.content}</p></section>)}</div><label className="gnf-consent-check"><input type="checkbox" name="agreement_accepted" required /><span>I have read and agree to the current member agreement for {selectedCountry?.country_name}.</span></label></div>}
      </>}
      <label>Email address{isRegister ? <input name="email" type="email" autoComplete="email" maxLength={254} required /> : <span className="gnf-login-input-wrap"><Mail aria-hidden="true" /><input name="email" type="email" autoComplete="email" maxLength={254} placeholder="Email address" required /></span>}</label>
      <div className="gnf-auth-password"><label htmlFor="gnf-auth-password">Password</label><div className="gnf-password-field">{!isRegister && <LockKeyhole aria-hidden="true" />}<input id="gnf-auth-password" name="password" type={showPassword ? "text" : "password"} autoComplete={isRegister ? "new-password" : "current-password"} placeholder={isRegister ? undefined : "Password"} minLength={isRegister ? 8 : 1} maxLength={128} required /><button type="button" className="gnf-password-toggle" aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword} onClick={() => setShowPassword((visible) => !visible)}>{showPassword ? "Hide" : "Show"}</button></div>{isRegister && <small>Use at least 8 characters.</small>}</div>
      {error && <p className="gnf-form-error" role="alert">{error}</p>}
      {notice && <p className="gnf-form-notice" role="status">{notice} {isRegister && <Link href="/login">Continue to sign in</Link>}</p>}
      <button className="button button-dark" disabled={busy || (isRegister && !selectedCountry)}>{busy ? "Please wait…" : isRegister ? "Create member account" : "Sign in securely"}</button>
    </>
    <p className="gnf-auth-switch">{isRegister ? "Already a member?" : "New to GNF?"} <Link href={isRegister ? "/login" : "/register"}>{isRegister ? "Log in" : "Create an account"}</Link></p>
    <div className="gnf-auth-support"><span>Official GNF contact</span><a href={`mailto:${siteConfig.contactEmail}`}>Email support</a><a href="https://t.me/gnfsavings" target="_blank" rel="noopener noreferrer">GNF Savings group</a></div>
  </form>
}
