"use client"

import { useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"

type Country = { country_code: string; country_name: string; currency_code: string; active: boolean }
type Tier = { id: string; country_code: string; name: string; group_size: number; weekly_amount: number | null; safety_deposit: number | null; active: boolean }
type PaymentMethod = { id: string; country_code: string; currency_code: string; method_name: string; instructions: string; active: boolean }

export function AdminConfiguration({ countries, tiers, paymentMethods }: { countries: Country[]; tiers: Tier[]; paymentMethods: PaymentMethod[] }) {
  const router = useRouter()
  const [countryCode, setCountryCode] = useState(countries.find((country) => country.country_code === "US")?.country_code || countries[0]?.country_code || "")
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState("")
  const country = countries.find((item) => item.country_code === countryCode)
  const selectedTiers = useMemo(() => tiers.filter((tier) => tier.country_code === countryCode), [tiers, countryCode])
  const selectedMethods = useMemo(() => paymentMethods.filter((method) => method.country_code === countryCode), [paymentMethods, countryCode])

  async function saveTier(event: React.FormEvent<HTMLFormElement>, tier: Tier) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const weeklyAmount = String(form.get("weekly_amount") || "").trim()
    const safetyDeposit = String(form.get("safety_deposit") || "").trim()
    const weeklyValue = weeklyAmount ? Number(weeklyAmount) : null
    const depositValue = safetyDeposit ? Number(safetyDeposit) : null
    if ((weeklyValue !== null && (!Number.isFinite(weeklyValue) || weeklyValue <= 0)) || (depositValue !== null && (!Number.isFinite(depositValue) || depositValue < 0))) {
      setMessage("Enter valid amounts, or leave an amount blank if it is not configured.")
      return
    }
    setBusy(true)
    setMessage("")
    const { error } = await createClient().from("gnf_tiers").update({ weekly_amount: weeklyValue, safety_deposit: depositValue, active: form.get("active") === "on" }).eq("id", tier.id)
    setBusy(false)
    setMessage(error ? "Tier settings could not be saved." : "Tier settings saved.")
    if (!error) router.refresh()
  }

  async function createTier(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!country) return
    const formElement = event.currentTarget
    const form = new FormData(formElement)
    const weeklyAmount = String(form.get("weekly_amount") || "").trim()
    const safetyDeposit = String(form.get("safety_deposit") || "").trim()
    const weeklyValue = weeklyAmount ? Number(weeklyAmount) : null
    const depositValue = safetyDeposit ? Number(safetyDeposit) : null
    if ((weeklyValue !== null && (!Number.isFinite(weeklyValue) || weeklyValue <= 0)) || (depositValue !== null && (!Number.isFinite(depositValue) || depositValue < 0))) {
      setMessage("Enter valid amounts, or leave an amount blank if it is not configured.")
      return
    }
    setBusy(true)
    setMessage("")
    const { error } = await createClient().from("gnf_tiers").insert({
      country_code: country.country_code,
      currency_code: country.currency_code,
      name: String(form.get("name") || "").trim(),
      group_size: Number(form.get("group_size")),
      weekly_amount: weeklyValue,
      safety_deposit: depositValue,
      active: true,
    })
    setBusy(false)
    setMessage(error ? "The tier could not be created. Check its name and group size." : "Tier created.")
    if (!error) {
      formElement.reset()
      router.refresh()
    }
  }

  async function savePaymentMethod(event: React.FormEvent<HTMLFormElement>, method: PaymentMethod) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setBusy(true)
    setMessage("")
    const { error } = await createClient().from("gnf_payment_methods").update({
      method_name: String(form.get("method_name") || "").trim(),
      instructions: String(form.get("instructions") || "").trim(),
      active: form.get("active") === "on",
    }).eq("id", method.id)
    setBusy(false)
    setMessage(error ? "Payment instructions could not be saved." : "Payment instructions saved.")
    if (!error) router.refresh()
  }

  async function createPaymentMethod(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!country) return
    const formElement = event.currentTarget
    const form = new FormData(formElement)
    setBusy(true)
    setMessage("")
    const { error } = await createClient().from("gnf_payment_methods").insert({
      country_code: country.country_code,
      currency_code: country.currency_code,
      method_name: String(form.get("method_name") || "").trim(),
      instructions: String(form.get("instructions") || "").trim(),
      active: true,
    })
    setBusy(false)
    setMessage(error ? "The payment method could not be added. Check the name and country." : "Payment method added.")
    if (!error) {
      formElement.reset()
      router.refresh()
    }
  }

  return <section id="configuration" className="gnf-portal-section">
    <div className="gnf-section-heading"><div><span className="eyebrow">PROGRAM SETUP</span><h2>Country, tiers &amp; payment instructions</h2><p>Choose a country to configure its contribution tiers and verified payment information.</p></div></div>
    <label className="gnf-country-select">Country<select value={countryCode} onChange={(event) => setCountryCode(event.target.value)}>{countries.map((item) => <option key={item.country_code} value={item.country_code}>{item.country_name} · {item.currency_code}{item.active ? "" : " · paused"}</option>)}</select></label>
    {message && <p className="gnf-form-notice" role="status">{message}</p>}
    {country && <>
      <div className="gnf-section-heading"><div><span className="eyebrow">{country.currency_code} · {country.country_name.toUpperCase()}</span><h3>Contribution tiers</h3></div></div>
      {selectedTiers.length ? <div className="gnf-support-list">{selectedTiers.map((tier) => <article className="gnf-support-card" key={tier.id}><div className="gnf-section-heading"><div><span className="eyebrow">{tier.group_size} members</span><h3>{tier.name}</h3></div><span className="gnf-status-pill">{tier.active ? "Active" : "Inactive"}</span></div><form className="gnf-data-form" onSubmit={(event) => saveTier(event, tier)}><div className="gnf-form-row"><label>Weekly amount ({country.currency_code})<input name="weekly_amount" type="number" min="0.01" step="0.01" defaultValue={tier.weekly_amount ?? ""} /></label><label>Safety deposit ({country.currency_code})<input name="safety_deposit" type="number" min="0" step="0.01" defaultValue={tier.safety_deposit ?? ""} /></label></div><label className="gnf-check-label"><input name="active" type="checkbox" defaultChecked={tier.active} /> Available for new groups</label><button className="button button-outline" disabled={busy}>{busy ? "Saving…" : "Save tier"}</button></form></article>)}</div> : <p className="gnf-empty-state">No tiers are configured for this country yet.</p>}
      <form className="gnf-data-form" onSubmit={createTier}><h3>Add a tier</h3><div className="gnf-form-row"><label>Tier name<input name="name" minLength={2} maxLength={100} required /></label><label>Group size<input name="group_size" type="number" min="2" max="100" required /></label></div><div className="gnf-form-row"><label>Weekly amount ({country.currency_code})<input name="weekly_amount" type="number" min="0.01" step="0.01" /></label><label>Safety deposit ({country.currency_code})<input name="safety_deposit" type="number" min="0" step="0.01" /></label></div><button className="button button-outline" disabled={busy}>{busy ? "Saving…" : "Add tier"}</button></form>
      <div className="gnf-section-heading"><div><span className="eyebrow">PAYMENT DESTINATIONS</span><h3>Payment instructions</h3><p>Only enter destination details verified by GNF. Members see active instructions before submitting a payment reference.</p></div></div>
      {selectedMethods.length ? <div className="gnf-support-list">{selectedMethods.map((method) => <article className="gnf-support-card" key={method.id}><form className="gnf-data-form" onSubmit={(event) => savePaymentMethod(event, method)}><div className="gnf-form-row"><label>Method name<input name="method_name" minLength={2} maxLength={80} defaultValue={method.method_name} required /></label><label className="gnf-check-label"><input name="active" type="checkbox" defaultChecked={method.active} /> Show to members</label></div><label>Instructions<textarea name="instructions" minLength={10} maxLength={4000} rows={4} defaultValue={method.instructions} required /></label><button className="button button-outline" disabled={busy}>{busy ? "Saving…" : "Save instructions"}</button></form></article>)}</div> : <p className="gnf-empty-state">No payment instructions are configured for {country.country_name}.</p>}
      <form className="gnf-data-form" onSubmit={createPaymentMethod}><h3>Add a payment method</h3><label>Method name<input name="method_name" minLength={2} maxLength={80} placeholder="Bank transfer, mobile money…" required /></label><label>Instructions<textarea name="instructions" minLength={10} maxLength={4000} rows={4} placeholder="Add only verified payment destination details and the reference members should use." required /></label><button className="button button-outline" disabled={busy}>{busy ? "Saving…" : "Add payment method"}</button></form>
    </>}
  </section>
}
