"use client"

import { useMemo, useState } from "react"
import { createClient } from "@/lib/supabase/client"

type Country = { country_code: string; country_name: string; currency_code: string; active: boolean }
type Section = { title: string; content: string }
type Agreement = { id: string; country_code: string; version: string; status: "draft" | "published" | "archived"; content: { sections?: Section[]; legal_review_complete?: boolean }; content_hash: string; change_summary: string; requires_reacceptance: boolean; created_at: string; effective_at: string | null; published_at: string | null }
type Acceptance = { id: string; account_identifier: string; country_code: string; agreement_version: string; agreement_hash: string; accepted_at: string; status: string }

const requiredSections = ["Purpose and scope", "Membership eligibility", "Contribution schedule", "Missed contributions", "Payout order and timing", "Safety deposits and fees", "Withdrawal and cancellation", "Disputes and complaints", "Privacy and member contact"]
const emptySections = (): Section[] => requiredSections.map((title) => ({ title, content: "" }))

async function hashContent(content: Agreement["content"]) {
  const bytes = new TextEncoder().encode(JSON.stringify(content))
  const digest = await crypto.subtle.digest("SHA-256", bytes)
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("")
}

export function AgreementManager({ countries, initialAgreements, initialAcceptances, userId }: { countries: Country[]; initialAgreements: Agreement[]; initialAcceptances: Acceptance[]; userId: string }) {
  const [agreements, setAgreements] = useState(initialAgreements)
  const [editing, setEditing] = useState<Agreement | null>(null)
  const [countryCode, setCountryCode] = useState(countries.find((country) => country.active)?.country_code || countries[0]?.country_code || "")
  const [version, setVersion] = useState("")
  const [summary, setSummary] = useState("")
  const [sections, setSections] = useState<Section[]>(emptySections)
  const [requiresReacceptance, setRequiresReacceptance] = useState(true)
  const [legalReviewComplete, setLegalReviewComplete] = useState(false)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState("")
  const [error, setError] = useState("")
  const editable = Boolean(editing && editing.status === "draft")
  const completeness = useMemo(() => sections.filter((section) => section.title.trim() && section.content.trim()).length, [sections])

  function startNewDraft() {
    setEditing(null)
    setCountryCode(countries.find((country) => country.active)?.country_code || countries[0]?.country_code || "")
    setVersion("")
    setSummary("")
    setSections(emptySections())
    setRequiresReacceptance(true)
    setLegalReviewComplete(false)
    setNotice("")
    setError("")
  }

  function openDraft(agreement: Agreement) {
    setEditing(agreement)
    setCountryCode(agreement.country_code)
    setVersion(agreement.version)
    setSummary(agreement.change_summary)
    setSections(requiredSections.map((title, index) => agreement.content.sections?.[index] || { title, content: "" }))
    setRequiresReacceptance(agreement.requires_reacceptance)
    setLegalReviewComplete(Boolean(agreement.content.legal_review_complete))
    setNotice("")
    setError("")
  }

  async function persist(publish: boolean) {
    if (busy) return
    setBusy(true)
    setNotice("")
    setError("")
    try {
      if (!countryCode || !version.trim() || !summary.trim()) throw new Error("Choose a country and enter a version and change summary.")
      if (sections.length !== requiredSections.length || sections.some((section) => !section.title.trim() || !section.content.trim())) throw new Error("Complete all nine required agreement sections before saving or publishing.")
      if (publish && !legalReviewComplete) throw new Error("Confirm that this version has completed legal review before publishing.")
      const content = { sections: sections.map(({ title, content: body }) => ({ title: title.trim(), content: body.trim() })), legal_review_complete: publish || legalReviewComplete }
      const contentHash = await hashContent(content)
      const supabase = createClient()
      let agreementId = editing?.id
      if (editing && !editable) throw new Error("Published and archived agreements cannot be edited. Create a new version instead.")
      const values = { country_code: countryCode, version: version.trim(), status: "draft", content, content_hash: contentHash, change_summary: summary.trim(), requires_reacceptance: requiresReacceptance }
      if (agreementId) {
        const { error: updateError } = await supabase.from("gnf_agreement_versions").update(values).eq("id", agreementId).eq("status", "draft")
        if (updateError) throw updateError
      } else {
        const { data, error: insertError } = await supabase.from("gnf_agreement_versions").insert({ ...values, created_by: userId }).select("id").single()
        if (insertError) throw insertError
        agreementId = data.id
      }
      if (!agreementId) throw new Error("The draft could not be saved.")
      if (publish) {
        const { error: publishError } = await supabase.rpc("publish_gnf_agreement", { p_agreement_id: agreementId, p_legal_review_complete: true })
        if (publishError) throw publishError
      }
      setNotice(publish ? "Agreement published. The previous version is archived automatically." : "Draft saved securely.")
      const { data, error: reloadError } = await supabase.from("gnf_agreement_versions").select("id,country_code,version,status,content,content_hash,change_summary,requires_reacceptance,created_at,effective_at,published_at").order("created_at", { ascending: false })
      if (reloadError) throw reloadError
      setAgreements((data || []) as Agreement[])
      const saved = (data || []).find((item) => item.id === agreementId) as Agreement | undefined
      if (saved) openDraft(saved)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The agreement could not be saved. Check permissions and try again.")
    } finally {
      setBusy(false)
    }
  }

  return <section className="gnf-portal-section gnf-agreement-manager" aria-labelledby="agreement-manager-title">
    <div className="gnf-section-heading"><div><span className="eyebrow">JURISDICTIONAL DOCUMENTS</span><h2 id="agreement-manager-title">Member agreements</h2></div><button type="button" className="button button-dark" onClick={startNewDraft}>Create new draft</button></div>
    <p className="gnf-disclaimer">Agreements are versioned by country and become immutable when published. GNF staff must supply jurisdiction-specific text reviewed by qualified counsel; this interface does not generate legal terms.</p>
    <div className="gnf-agreement-list">{agreements.length ? agreements.map((agreement) => <article className="gnf-agreement-row" key={agreement.id}><div><span className={`gnf-agreement-status ${agreement.status}`}>{agreement.status}</span><strong>{countries.find((country) => country.country_code === agreement.country_code)?.country_name || agreement.country_code} · v{agreement.version}</strong><small>{agreement.change_summary || "No change summary"}</small></div><span>{agreement.published_at ? new Date(agreement.published_at).toLocaleDateString() : "Draft"}</span><button type="button" className="gnf-agreement-action" onClick={() => openDraft(agreement)}>{agreement.status === "draft" ? "Edit draft" : "View version"}</button></article>) : <p className="gnf-empty-state">No agreement versions have been created yet.</p>}</div>
    <section className="gnf-portal-section" aria-labelledby="agreement-acceptance-title"><div className="gnf-section-heading"><div><span className="eyebrow">MEMBER CONSENT RECORDS</span><h3 id="agreement-acceptance-title">Acceptance history</h3></div><span className="gnf-agreement-status">{initialAcceptances.length} records</span></div>{initialAcceptances.length ? <div className="gnf-table-wrap"><table className="gnf-table"><thead><tr><th>Account</th><th>Country</th><th>Version</th><th>Accepted</th><th>Fingerprint</th><th>Status</th></tr></thead><tbody>{initialAcceptances.map((acceptance) => <tr key={acceptance.id}><td>{acceptance.account_identifier}</td><td>{acceptance.country_code}</td><td>{acceptance.agreement_version}</td><td>{new Date(acceptance.accepted_at).toLocaleString()}</td><td className="gnf-hash">{acceptance.agreement_hash}</td><td><span className="gnf-status-pill">{acceptance.status}</span></td></tr>)}</tbody></table></div> : <p className="gnf-empty-state">No member agreement acceptances have been recorded yet.</p>}</section>
    <div className="gnf-agreement-editor">
      <div className="gnf-section-heading"><div><span className="eyebrow">{editing ? `${editing.status.toUpperCase()} VERSION` : "NEW VERSION"}</span><h3>{editing ? `Agreement v${editing.version}` : "Draft an agreement"}</h3></div>{editing && <span className="gnf-agreement-status">{completeness}/{requiredSections.length} sections complete</span>}</div>
      <div className="gnf-data-form">
        <div className="gnf-form-row"><label>Country<select value={countryCode} onChange={(event) => setCountryCode(event.target.value)} disabled={Boolean(editing)} required>{countries.map((country) => <option key={country.country_code} value={country.country_code}>{country.country_name}{country.active ? " · Active" : " · Not active"}</option>)}</select></label><label>Version<input value={version} onChange={(event) => setVersion(event.target.value)} placeholder="e.g. 1.0" disabled={!editable && Boolean(editing)} required /></label></div>
        <label>Change summary<input value={summary} onChange={(event) => setSummary(event.target.value)} maxLength={500} placeholder="Summarize what changed in this version" disabled={!editable && Boolean(editing)} required /></label>
        <label className="gnf-consent-check"><input type="checkbox" checked={requiresReacceptance} onChange={(event) => setRequiresReacceptance(event.target.checked)} disabled={!editable && Boolean(editing)} /><span>Require existing members to accept this version again</span></label>
        <div className="gnf-agreement-sections">{sections.map((section, index) => <label key={requiredSections[index]}>{index + 1}. {requiredSections[index]}<textarea rows={4} value={section.content} onChange={(event) => setSections((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, title: requiredSections[index], content: event.target.value } : item))} placeholder="Enter the counsel-reviewed text for this section." disabled={!editable && Boolean(editing)} required /></label>)}</div>
        <label className="gnf-consent-check"><input type="checkbox" checked={legalReviewComplete} onChange={(event) => setLegalReviewComplete(event.target.checked)} disabled={!editable && Boolean(editing)} /><span>I confirm the complete text above has been reviewed and approved by qualified counsel for this jurisdiction. This attestation is required to publish.</span></label>
        {notice && <p className="gnf-form-notice" role="status">{notice}</p>}{error && <p className="gnf-form-error" role="alert">{error}</p>}
        <div className="gnf-agreement-actions"><button type="button" className="button button-dark" onClick={() => void persist(false)} disabled={busy || !editable && Boolean(editing)}>{busy ? "Saving…" : "Save draft"}</button><button type="button" className="button button-gold" onClick={() => void persist(true)} disabled={busy || !editable && Boolean(editing)}>{busy ? "Saving…" : "Publish reviewed version"}</button></div>
      </div>
    </div>
  </section>
}
