"use client"

import { useEffect, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"

type ProgramSettings = {
  id: string
  program_active: boolean
  minimum_active_days: number
  minimum_verified_referrals: number
  minimum_profile_completion: number
  minimum_trust_score: number
  minimum_savings_balance: number | null
  maximum_savings_multiple: number | null
  maximum_loan_amount: number | null
  annual_interest_rate: number | null
  minimum_repayment_periods: number | null
  maximum_repayment_periods: number | null
  allowed_frequencies: string[]
  terms_version: string | null
  terms_content: string | null
  updated_at: string
}

type Application = { id: string; user_id: string; requested_amount: number; currency_code: string; status: string; created_at: string }
type Loan = { id: string; status: string; principal_amount: number; amount_repaid: number; remaining_balance: number; currency_code: string; disbursed_at: string | null }

export function AdminLoanProgramManager({ initialSettings, applications, loans }: { initialSettings: ProgramSettings | null; applications: Application[]; loans: Loan[] }) {
  const router = useRouter()
  const formRef = useRef<HTMLFormElement>(null)
  const [settings, setSettings] = useState(initialSettings)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState("")

  useEffect(() => setSettings(initialSettings), [initialSettings])

  async function saveSettings(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!settings || saving) return

    const form = new FormData(event.currentTarget)
    const submitter = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null
    const publish = submitter?.value === "publish"
    const minimumActiveDays = Number(form.get("minimum_active_days"))
    const minimumReferrals = Number(form.get("minimum_verified_referrals"))
    const minimumProfileCompletion = Number(form.get("minimum_profile_completion"))
    const minimumTrustScore = Number(form.get("minimum_trust_score"))
    const maximumLoanAmount = Number(form.get("maximum_loan_amount"))
    const annualInterestRate = Number(form.get("annual_interest_rate"))
    const minimumPeriods = Number(form.get("minimum_repayment_periods"))
    const maximumPeriods = Number(form.get("maximum_repayment_periods"))
    const termsVersion = String(form.get("terms_version") || "").trim()
    const termsContent = String(form.get("terms_content") || "").trim()
    const allowedFrequencies = form.getAll("allowed_frequencies").map(String)

    if (publish && (
      !Number.isFinite(maximumLoanAmount) || maximumLoanAmount <= 0 ||
      !Number.isFinite(annualInterestRate) || annualInterestRate < 0 || annualInterestRate > 100 ||
      !Number.isInteger(minimumPeriods) || minimumPeriods < 1 ||
      !Number.isInteger(maximumPeriods) || maximumPeriods < minimumPeriods ||
      !termsVersion || termsContent.length < 200 || allowedFrequencies.length === 0
    )) {
      setMessage("Before publishing, set a maximum amount, annual rate, repayment range, at least one frequency, a terms version, and complete loan terms (200+ characters).")
      return
    }

    setSaving(true)
    setMessage("")
    const { data: { user } } = await createClient().auth.getUser()
    const updates = {
      program_active: publish,
      minimum_active_days: minimumActiveDays,
      minimum_verified_referrals: minimumReferrals,
      minimum_profile_completion: minimumProfileCompletion,
      minimum_trust_score: minimumTrustScore,
      minimum_savings_balance: form.get("minimum_savings_balance") ? Number(form.get("minimum_savings_balance")) : null,
      maximum_savings_multiple: form.get("maximum_savings_multiple") ? Number(form.get("maximum_savings_multiple")) : null,
      maximum_loan_amount: form.get("maximum_loan_amount") ? maximumLoanAmount : null,
      annual_interest_rate: form.get("annual_interest_rate") ? annualInterestRate : null,
      minimum_repayment_periods: form.get("minimum_repayment_periods") ? minimumPeriods : null,
      maximum_repayment_periods: form.get("maximum_repayment_periods") ? maximumPeriods : null,
      allowed_frequencies: allowedFrequencies,
      terms_version: termsVersion || null,
      terms_content: termsContent || null,
      updated_by: user?.id || null,
    }

    try {
      const { error } = await createClient().from("gnf_loan_program_settings").update(updates).eq("id", settings.id)
      if (error) {
        setMessage("Loan program settings could not be saved. Check the values and your administrator access.")
        return
      }
      setSettings({ ...settings, ...updates, updated_at: new Date().toISOString() })
      setMessage(publish ? "Program published. Metrics will update as applications and loans are recorded." : "Draft saved. Program remains unpublished.")
      router.refresh()
    } catch {
      setMessage("Loan program settings could not be saved. Please try again.")
    } finally {
      setSaving(false)
    }
  }

  const pendingApplications = applications.filter((application) => application.status === "PENDING REVIEW").length
  const approvedApplications = applications.filter((application) => application.status === "APPROVED").length
  const activeLoans = loans.filter((loan) => ["ACTIVE", "PARTIALLY REPAID"].includes(loan.status)).length
  const overdueLoans = loans.filter((loan) => loan.status === "OVERDUE").length
  const defaultedLoans = loans.filter((loan) => loan.status === "DEFAULTED").length
  const totalDisbursed = loans.filter((loan) => loan.disbursed_at).reduce((total, loan) => total + Number(loan.principal_amount), 0)

  if (!settings) {
    return <section className="gnf-portal-section"><h2>Loan program settings unavailable</h2><p className="gnf-form-error" role="alert">The program settings record could not be loaded.</p></section>
  }

  return <section className="gnf-portal-section" aria-labelledby="loan-program-settings-title">
    <div className="gnf-section-heading"><div><span className="eyebrow">LOAN PROGRAM</span><h2 id="loan-program-settings-title">Program publication</h2><p>Set eligibility, financial terms, and required consent before making loan applications available.</p></div><span className="gnf-status-pill">{settings.program_active ? "Published" : "Not published"}</span></div>
    <div className="gnf-loan-program-admin-brand"><img src="/gnf-growth-emblem.png" alt="Global Net Fund growth emblem" /><div><strong>Global Net Fund Member Loan Program</strong><p>Publishing exposes the configured terms to members. Loan actions remain gated until their eligibility and disbursement workflows are enabled.</p></div></div>
    {!settings.program_active && <p className="gnf-feature-callout" role="status">Program not published. This program has no metrics available because it has not been published.</p>}
    {settings.program_active && <div className="gnf-admin-stats"><article><span>Total applications</span><strong>{applications.length}</strong></article><article><span>Pending review</span><strong>{pendingApplications}</strong></article><article><span>Approved applications</span><strong>{approvedApplications}</strong></article><article><span>Active loans</span><strong>{activeLoans}</strong></article><article><span>Overdue loans</span><strong>{overdueLoans}</strong></article><article><span>Defaulted loans</span><strong>{defaultedLoans}</strong></article><article><span>Total disbursed</span><strong>{totalDisbursed.toFixed(2)}</strong></article></div>}
    <form key={settings.updated_at} ref={formRef} className="gnf-data-form gnf-loan-settings-form" onSubmit={saveSettings}>
      <h3>Eligibility requirements</h3>
      <div className="gnf-form-row"><label>Minimum active days<input name="minimum_active_days" type="number" min="0" max="3650" defaultValue={settings.minimum_active_days} required /></label><label>Verified referrals required<input name="minimum_verified_referrals" type="number" min="0" max="1000" defaultValue={settings.minimum_verified_referrals} required /></label></div>
      <div className="gnf-form-row"><label>Minimum profile completion (%)<input name="minimum_profile_completion" type="number" min="0" max="100" defaultValue={settings.minimum_profile_completion} required /></label><label>Minimum trust score<input name="minimum_trust_score" type="number" min="0" max="100" defaultValue={settings.minimum_trust_score} required /></label></div>
      <h3>Loan terms</h3>
      <div className="gnf-form-row"><label>Maximum loan amount<input name="maximum_loan_amount" type="number" min="0.01" max="100000000" step="0.01" defaultValue={settings.maximum_loan_amount ?? ""} /></label><label>Annual interest rate (%)<input name="annual_interest_rate" type="number" min="0" max="100" step="0.01" defaultValue={settings.annual_interest_rate ?? ""} /></label></div>
      <div className="gnf-form-row"><label>Minimum repayment periods<input name="minimum_repayment_periods" type="number" min="1" max="240" defaultValue={settings.minimum_repayment_periods ?? ""} /></label><label>Maximum repayment periods<input name="maximum_repayment_periods" type="number" min="1" max="240" defaultValue={settings.maximum_repayment_periods ?? ""} /></label></div>
      <div className="gnf-form-row"><label>Minimum verified savings<input name="minimum_savings_balance" type="number" min="0" max="100000000" step="0.01" defaultValue={settings.minimum_savings_balance ?? ""} /></label><label>Loan-to-savings multiple<input name="maximum_savings_multiple" type="number" min="0.01" max="100" step="0.01" defaultValue={settings.maximum_savings_multiple ?? ""} /></label></div>
      <fieldset className="gnf-frequency-fieldset"><legend>Repayment frequencies</legend><div>{[{ value: "WEEKLY", label: "Weekly" }, { value: "BIWEEKLY", label: "Bi-weekly" }, { value: "MONTHLY", label: "Monthly" }].map(({ value, label }) => <label key={value}><input type="checkbox" name="allowed_frequencies" value={value} defaultChecked={settings.allowed_frequencies.includes(value)} />{label}</label>)}</div></fieldset>
      <label>Terms version<input name="terms_version" maxLength={40} defaultValue={settings.terms_version || ""} /></label>
      <label>Loan terms and conditions<textarea name="terms_content" maxLength={20000} rows={8} defaultValue={settings.terms_content || ""} placeholder="Include interest, repayment schedule, late fees, default, privacy, and collection terms before publishing." /></label>
      <div className="gnf-review-actions"><button className="button button-outline" type="submit" value="draft" disabled={saving}>{saving ? "Saving…" : "Save draft"}</button><button className="button button-dark" type="submit" value="publish" disabled={saving || settings.program_active}>{saving ? "Saving…" : "Publish program"}</button>{settings.program_active && <button className="button button-outline" type="button" disabled={saving} onClick={() => formRef.current?.requestSubmit()}>Unpublish</button>}</div>
      {message && <p className="gnf-form-notice" role="status">{message}</p>}
      <p className="gnf-disclaimer">The database requires a maximum amount, interest rate, repayment range, terms version, and substantive terms before publication. Automatic approval, disbursement, and repayment actions remain disabled in this preview.</p>
    </form>
  </section>
}
