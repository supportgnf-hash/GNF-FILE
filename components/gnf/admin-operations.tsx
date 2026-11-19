"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"
import { createClient } from "@/lib/supabase/client"

type Group = { id: string; group_code: string; tier_id: string; active: boolean }
type Tier = { id: string; name: string; country_code: string }
type Profile = { user_id: string; full_name: string; member_code: string }
type Membership = { group_id: string; user_id: string; position: number }
type Payout = { id: string; group_id: string | null; recipient_id: string; amount: number; scheduled_at: string | null; status: string; transaction_reference: string | null }
type Ticket = { id: string; user_id: string; category: string; subject: string; message: string; status: string; admin_response: string | null; created_at: string }
type Referral = { id: string; referrer_id: string; referral_code: string; status: string; created_at: string }
type SafetyDeposit = { id: string; user_id: string; group_id: string | null; amount: number; status: string; updated_at: string }
type ReferralDiscount = { id: string; member_id: string; referral_id: string | null; amount: number; status: string; expires_at: string | null; created_at: string }

const payoutStatuses = ["Scheduled", "Pending", "Processing", "Paid", "Confirmed", "On Hold"]
const referralStatuses = ["Pending", "Qualified", "Expired"]
const ticketStatuses = ["Open", "In progress", "Resolved", "Closed"]

export function AdminOperations({ groups, tiers, profiles, memberships, payouts, tickets, referrals, safetyDeposits, discounts }: { groups: Group[]; tiers: Tier[]; profiles: Profile[]; memberships: Membership[]; payouts: Payout[]; tickets: Ticket[]; referrals: Referral[]; safetyDeposits: SafetyDeposit[]; discounts: ReferralDiscount[] }) {
  return <div className="gnf-admin-operations">
    <PoolManager groups={groups} tiers={tiers} profiles={profiles} memberships={memberships} />
    <PayoutManager rows={payouts} profiles={profiles} groups={groups} memberships={memberships} />
    <SafetyDepositManager rows={safetyDeposits} profiles={profiles} groups={groups} tiers={tiers} memberships={memberships} />
    <ReferralManager rows={referrals} profiles={profiles} />
    <ReferralDiscountManager referrals={referrals} rows={discounts} profiles={profiles} />
    <SupportManager rows={tickets} profiles={profiles} />
  </div>
}

function PoolManager({ groups, tiers, profiles, memberships }: { groups: Group[]; tiers: Tier[]; profiles: Profile[]; memberships: Membership[] }) {
  const router = useRouter()
  const [message, setMessage] = useState("")
  const [busy, setBusy] = useState(false)

  async function createGroup(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setMessage("")
    const form = new FormData(event.currentTarget)
    const tier = tiers.find((item) => item.id === String(form.get("tier_id")))
    if (!tier) {
      setBusy(false)
      setMessage("Choose a valid tier before creating a pool.")
      return
    }
    const { error } = await createClient().from("gnf_groups").insert({
      tier_id: tier.id,
      country_code: tier.country_code,
      group_code: `GNF-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
    })
    setBusy(false)
    setMessage(error ? "The pool could not be created. Please try again." : "Pool created.")
    if (!error) router.refresh()
  }

  async function addMember(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setMessage("")
    const form = new FormData(event.currentTarget)
    const { error } = await createClient().from("gnf_group_members").insert({
      group_id: String(form.get("group_id")),
      user_id: String(form.get("user_id")),
      position: Number(form.get("position")),
    })
    setBusy(false)
    setMessage(error ? "The member could not be added. Check that the position is available." : "Member added to the pool.")
    if (!error) router.refresh()
  }

  async function createContribution(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setMessage("")
    const form = new FormData(event.currentTarget)
    const [groupId, userId] = String(form.get("membership") || "").split(":")
    const dueDate = String(form.get("due_at") || "")
    const { error } = await createClient().from("gnf_contributions").insert({
      group_id: groupId,
      user_id: userId,
      cycle_label: String(form.get("cycle_label") || "").trim(),
      amount_due: Number(form.get("amount_due")),
      due_at: dueDate ? new Date(`${dueDate}T12:00:00`).toISOString() : null,
    })
    setBusy(false)
    setMessage(error?.code === "23505"
      ? "A contribution for this member and cycle already exists. Update the existing entry or choose a different cycle."
      : error ? "The contribution could not be scheduled. Confirm the member belongs to the selected pool." : "Contribution scheduled.")
    if (!error) router.refresh()
  }

  const groupNames = new Map(groups.map((group) => [group.id, group.group_code]))
  const memberNames = new Map(profiles.map((profile) => [profile.user_id, `${profile.full_name || "Member"} (${profile.member_code})`]))
  const eligibleProfiles = profiles.filter((profile) => !memberships.some((membership) => membership.user_id === profile.user_id && groups.some((group) => group.id === membership.group_id && group.active)))

  return <section className="gnf-portal-section"><div className="gnf-section-heading"><div><span className="eyebrow">SAVINGS POOLS</span><h2>Manage groups</h2></div></div>
    <div className="gnf-form-row">
      <form className="gnf-data-form" onSubmit={createGroup}><label>Tier<select name="tier_id" required defaultValue=""><option value="" disabled>Select a tier</option>{tiers.map((tier) => <option value={tier.id} key={tier.id}>{tier.name}</option>)}</select></label><button className="button button-outline" disabled={busy || tiers.length === 0}>{busy ? "Saving…" : "Create pool"}</button></form>
      <form className="gnf-data-form" onSubmit={addMember}><label>Pool<select name="group_id" required defaultValue=""><option value="" disabled>Select a pool</option>{groups.filter((group) => group.active).map((group) => <option value={group.id} key={group.id}>{group.group_code}</option>)}</select></label><label>Member<select name="user_id" required defaultValue=""><option value="" disabled>Select a member</option>{eligibleProfiles.map((profile) => <option value={profile.user_id} key={profile.user_id}>{profile.full_name || "Member"} · {profile.member_code}</option>)}</select></label><label>Position<input name="position" type="number" min="1" max="100" required /></label><button className="button button-outline" disabled={busy || eligibleProfiles.length === 0}>{busy ? "Saving…" : "Add member"}</button></form>
      <form className="gnf-data-form" onSubmit={createContribution}><label>Pool member<select name="membership" required defaultValue=""><option value="" disabled>Select a group member</option>{memberships.map((membership) => <option key={`${membership.group_id}:${membership.user_id}`} value={`${membership.group_id}:${membership.user_id}`}>{groupNames.get(membership.group_id) || "Pool"} · {memberNames.get(membership.user_id) || "Member"}</option>)}</select></label><label>Cycle label<input name="cycle_label" maxLength={120} placeholder="e.g. March 2026" required /></label><div className="gnf-form-row"><label>Amount due<input name="amount_due" type="number" min="0.01" step="0.01" inputMode="decimal" required /></label><label>Due date<input name="due_at" type="date" /></label></div><button className="button button-outline" disabled={busy || memberships.length === 0}>{busy ? "Saving…" : "Schedule contribution"}</button></form>
    </div>
    {groups.length ? <div className="gnf-table-wrap"><table className="gnf-table"><thead><tr><th>Pool</th><th>Tier</th><th>Members</th><th>Status</th></tr></thead><tbody>{groups.map((group) => <tr key={group.id}><td>{group.group_code}</td><td>{tiers.find((tier) => tier.id === group.tier_id)?.name || "—"}</td><td>{memberships.filter((membership) => membership.group_id === group.id).sort((a, b) => a.position - b.position).map((membership) => `${membership.position}. ${memberNames.get(membership.user_id) || "Member"}`).join(" · ") || "No members"}</td><td>{group.active ? "Active" : "Inactive"}</td></tr>)}</tbody></table></div> : <p className="gnf-empty-state">No pools have been created yet.</p>}
    {message && <p className="gnf-form-notice" role="status">{message}</p>}
  </section>
}

function PayoutManager({ rows: initialRows, profiles, groups, memberships }: { rows: Payout[]; profiles: Profile[]; groups: Group[]; memberships: Membership[] }) {
  const router = useRouter()
  const [rows, setRows] = useState(initialRows)
  const [saving, setSaving] = useState<string | null>(null)
  const [message, setMessage] = useState("")

  async function createPayout(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const [groupId, recipientId] = String(form.get("membership") || "").split(":")
    const scheduledDate = String(form.get("scheduled_at") || "")
    setSaving("new")
    setMessage("")
    const { error } = await createClient().from("gnf_payouts").insert({
      group_id: groupId,
      recipient_id: recipientId,
      amount: Number(form.get("amount")),
      scheduled_at: scheduledDate ? new Date(`${scheduledDate}T12:00:00`).toISOString() : null,
      status: "Scheduled",
    })
    setSaving(null)
    setMessage(error ? "The payout could not be scheduled. Check the amount and member assignment." : "Payout scheduled.")
    if (!error) router.refresh()
  }

  async function savePayout(event: React.FormEvent<HTMLFormElement>, row: Payout) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setSaving(row.id)
    setMessage("")
    const status = String(form.get("status"))
    const transactionReference = String(form.get("transaction_reference") || "").trim()
    if (["Paid", "Confirmed"].includes(status) && !transactionReference) {
      setSaving(null)
      setMessage("A transaction reference is required before marking a payout paid or confirmed.")
      return
    }
    const { error } = await createClient().from("gnf_payouts").update({ status, transaction_reference: transactionReference || null }).eq("id", row.id)
    setSaving(null)
    if (error) setMessage(error.message.includes("insufficient") ? "The payout cannot be completed until verified group contributions cover its amount." : "Payout update could not be saved. A completed payout also needs a transaction reference.")
    else {
      setRows((current) => current.map((item) => item.id === row.id ? { ...item, status, transaction_reference: transactionReference || null } : item))
      setMessage("Payout updated and recorded.")
      router.refresh()
    }
  }

  return <section className="gnf-portal-section"><div className="gnf-section-heading"><div><span className="eyebrow">DISTRIBUTIONS</span><h2>Payout schedule</h2></div></div>
    <form className="gnf-data-form" onSubmit={createPayout}><div className="gnf-form-row"><label>Pool member<select name="membership" required defaultValue=""><option value="" disabled>Select a group member</option>{memberships.map((membership) => <option key={`${membership.group_id}:${membership.user_id}`} value={`${membership.group_id}:${membership.user_id}`}>{groups.find((group) => group.id === membership.group_id)?.group_code || "Pool"} · {profiles.find((profile) => profile.user_id === membership.user_id)?.full_name || "Member"}</option>)}</select></label><label>Amount<input name="amount" type="number" min="0.01" step="0.01" inputMode="decimal" required /></label></div><label>Scheduled date<input name="scheduled_at" type="date" /></label><button className="button button-outline" disabled={saving !== null || memberships.length === 0}>{saving === "new" ? "Scheduling…" : "Schedule payout"}</button></form>
    {message && <p className="gnf-form-notice" role="status">{message}</p>}
    {rows.length ? <div className="gnf-table-wrap"><table className="gnf-table"><thead><tr><th>Recipient</th><th>Pool</th><th>Amount</th><th>Scheduled</th><th>Status and reference</th></tr></thead><tbody>{rows.map((row) => <tr key={row.id}><td>{profiles.find((profile) => profile.user_id === row.recipient_id)?.full_name || row.recipient_id}</td><td>{groups.find((group) => group.id === row.group_id)?.group_code || "—"}</td><td>${Number(row.amount).toFixed(2)}</td><td>{row.scheduled_at ? new Date(row.scheduled_at).toLocaleDateString() : "—"}</td><td><form className="gnf-inline-review" onSubmit={(event) => savePayout(event, row)}><label className="sr-only" htmlFor={`payout-status-${row.id}`}>Payout status</label><select id={`payout-status-${row.id}`} name="status" defaultValue={row.status}>{payoutStatuses.map((status) => <option key={status}>{status}</option>)}</select><label className="sr-only" htmlFor={`payout-reference-${row.id}`}>Transaction reference</label><input id={`payout-reference-${row.id}`} name="transaction_reference" defaultValue={row.transaction_reference || ""} placeholder="Transaction reference" maxLength={200} /><button className="gnf-approve" disabled={saving === row.id}>{saving === row.id ? "Saving…" : "Save"}</button></form></td></tr>)}</tbody></table></div> : <p className="gnf-empty-state">No payouts have been scheduled yet.</p>}
  </section>
}

function SafetyDepositManager({ rows, profiles, groups, tiers, memberships }: { rows: SafetyDeposit[]; profiles: Profile[]; groups: Group[]; tiers: Tier[]; memberships: Membership[] }) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState("")
  const existingKeys = new Set(rows.map((row) => `${row.group_id}:${row.user_id}`))
  const eligibleMemberships = memberships.filter((membership) => !existingKeys.has(`${membership.group_id}:${membership.user_id}`))

  async function createDeposit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setMessage("")
    const form = new FormData(event.currentTarget)
    const [groupId, userId] = String(form.get("membership") || "").split(":")
    const { error } = await createClient().from("gnf_safety_deposits").insert({ group_id: groupId, user_id: userId, amount: Number(form.get("amount")), status: "Due" })
    setBusy(false)
    setMessage(error ? "Safety deposit could not be created. Check the member assignment and amount." : "Safety deposit created.")
    if (!error) router.refresh()
  }

  async function updateDeposit(event: React.FormEvent<HTMLFormElement>, row: SafetyDeposit) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setBusy(true)
    const { error } = await createClient().from("gnf_safety_deposits").update({ amount: Number(form.get("amount")), status: String(form.get("status")), updated_at: new Date().toISOString() }).eq("id", row.id)
    setBusy(false)
    setMessage(error ? "Safety deposit could not be updated." : "Safety deposit updated.")
    if (!error) router.refresh()
  }

  return <section className="gnf-portal-section"><div className="gnf-section-heading"><div><span className="eyebrow">MEMBER SECURITY</span><h2>Safety deposits</h2></div></div>
    <form className="gnf-data-form" onSubmit={createDeposit}><div className="gnf-form-row"><label>Pool member<select name="membership" required defaultValue=""><option value="" disabled>Select a member</option>{eligibleMemberships.map((membership) => <option key={`${membership.group_id}:${membership.user_id}`} value={`${membership.group_id}:${membership.user_id}`}>{groups.find((group) => group.id === membership.group_id)?.group_code || "Pool"} · {profiles.find((profile) => profile.user_id === membership.user_id)?.full_name || "Member"}</option>)}</select></label><label>Deposit amount<input name="amount" type="number" min="0.01" step="0.01" required /></label></div><button className="button button-outline" disabled={busy || !eligibleMemberships.length}>{busy ? "Saving…" : "Create deposit record"}</button></form>
    {message && <p className="gnf-form-notice" role="status">{message}</p>}
    {rows.length ? <div className="gnf-support-list">{rows.map((row) => <article className="gnf-support-card" key={row.id}><div className="gnf-section-heading"><div><span className="eyebrow">{groups.find((group) => group.id === row.group_id)?.group_code || "Membership"} · {profiles.find((profile) => profile.user_id === row.user_id)?.full_name || "Member"}</span><h3>${Number(row.amount).toFixed(2)} deposit</h3></div><span className="gnf-status-pill">{row.status}</span></div><form className="gnf-inline-review" onSubmit={(event) => updateDeposit(event, row)}><label className="sr-only" htmlFor={`deposit-amount-${row.id}`}>Safety deposit amount</label><input id={`deposit-amount-${row.id}`} name="amount" type="number" min="0.01" step="0.01" defaultValue={Number(row.amount)} required /><label className="sr-only" htmlFor={`deposit-status-${row.id}`}>Safety deposit status</label><select id={`deposit-status-${row.id}`} name="status" defaultValue={row.status}>{["Due", "Pending Verification", "Held", "Refunded", "Forfeited"].map((status) => <option key={status}>{status}</option>)}</select><button className="gnf-approve" disabled={busy}>{busy ? "Saving…" : "Save"}</button></form></article>)}</div> : <p className="gnf-empty-state">No safety deposits have been recorded.</p>}
  </section>
}

function ReferralManager({ rows, profiles }: { rows: Referral[]; profiles: Profile[] }) {
  const router = useRouter()
  const [saving, setSaving] = useState<string | null>(null)
  const [message, setMessage] = useState("")

  async function updateStatus(id: string, status: string) {
    setSaving(id)
    setMessage("")
    const { error } = await createClient().from("gnf_referrals").update({ status }).eq("id", id)
    setSaving(null)
    setMessage(error ? "Referral status could not be updated." : "Referral status updated.")
    if (!error) router.refresh()
  }

  return <section className="gnf-portal-section"><div className="gnf-section-heading"><div><span className="eyebrow">MEMBER GROWTH</span><h2>Referral activity</h2></div></div>
    {message && <p className="gnf-form-notice" role="status">{message}</p>}
    {rows.length ? <div className="gnf-table-wrap"><table className="gnf-table"><thead><tr><th>Referrer</th><th>Code</th><th>Status</th><th>Created</th></tr></thead><tbody>{rows.map((row) => <tr key={row.id}><td>{profiles.find((profile) => profile.user_id === row.referrer_id)?.full_name || row.referrer_id}</td><td>{row.referral_code}</td><td><label className="sr-only" htmlFor={`referral-status-${row.id}`}>Referral status</label><select id={`referral-status-${row.id}`} value={row.status} disabled={saving === row.id} onChange={(event) => updateStatus(row.id, event.target.value)}>{referralStatuses.map((status) => <option key={status}>{status}</option>)}</select></td><td>{new Date(row.created_at).toLocaleDateString()}</td></tr>)}</tbody></table></div> : <p className="gnf-empty-state">No referrals have been recorded yet.</p>}
  </section>
}

function SupportManager({ rows: initialRows, profiles }: { rows: Ticket[]; profiles: Profile[] }) {
  const router = useRouter()
  const [rows, setRows] = useState(initialRows)
  const [saving, setSaving] = useState<string | null>(null)
  const [message, setMessage] = useState("")

  async function saveTicket(event: React.FormEvent<HTMLFormElement>, row: Ticket) {
    event.preventDefault()
    const formElement = event.currentTarget
    const form = new FormData(formElement)
    const status = String(form.get("status"))
    const response = String(form.get("admin_response") || "").trim()
    setSaving(row.id)
    setMessage("")
    const { error } = await createClient().from("gnf_support_tickets").update({ status, admin_response: response || null, updated_at: new Date().toISOString() }).eq("id", row.id)
    setSaving(null)
    if (error) setMessage("Support request could not be updated.")
    else {
      setRows((current) => current.map((item) => item.id === row.id ? { ...item, status, admin_response: response || null } : item))
      setMessage("Support request updated.")
      router.refresh()
    }
  }

  return <section className="gnf-portal-section"><div className="gnf-section-heading"><div><span className="eyebrow">MEMBER CARE</span><h2>Support queue</h2></div></div>
    {message && <p className="gnf-form-notice" role="status">{message}</p>}
    {rows.length ? <div className="gnf-support-list">{rows.map((row) => <article className="gnf-support-card" key={row.id}><div className="gnf-section-heading"><div><span className="eyebrow">{row.category} · {profiles.find((profile) => profile.user_id === row.user_id)?.full_name || "Member"}</span><h3>{row.subject}</h3></div><span className="gnf-status-pill">{row.status}</span></div><p>{row.message}</p><form className="gnf-data-form" onSubmit={(event) => saveTicket(event, row)}><label>Status<select name="status" defaultValue={row.status}>{ticketStatuses.map((status) => <option key={status}>{status}</option>)}</select></label><label>Administrator response<textarea name="admin_response" defaultValue={row.admin_response || ""} maxLength={5000} rows={3} /></label><button className="button button-outline" disabled={saving === row.id}>{saving === row.id ? "Saving…" : "Update request"}</button></form></article>)}</div> : <p className="gnf-empty-state">The support queue is clear.</p>}
  </section>
}

function ReferralDiscountManager({ referrals, rows, profiles }: { referrals: Referral[]; rows: ReferralDiscount[]; profiles: Profile[] }) {
  const router = useRouter()
  const [saving, setSaving] = useState<string | null>(null)
  const [message, setMessage] = useState("")
  const eligibleReferrals = referrals.filter((referral) => referral.status === "Qualified" && !rows.some((discount) => discount.referral_id === referral.id))

  async function createDiscount(event: React.FormEvent<HTMLFormElement>, referral: Referral) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const expiration = String(form.get("expires_at") || "")
    setSaving(referral.id)
    const { error } = await createClient().from("gnf_referral_discounts").insert({ member_id: referral.referrer_id, referral_id: referral.id, amount: Number(form.get("amount")), expires_at: expiration ? new Date(`${expiration}T23:59:59`).toISOString() : null, status: "Available" })
    setSaving(null)
    setMessage(error ? "The discount could not be created. Check that the amount is valid." : "Referral discount created.")
    if (!error) router.refresh()
  }

  async function updateDiscount(event: React.FormEvent<HTMLFormElement>, discount: ReferralDiscount) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setSaving(discount.id)
    const { error } = await createClient().from("gnf_referral_discounts").update({ status: String(form.get("status")) }).eq("id", discount.id)
    setSaving(null)
    setMessage(error ? "Discount status could not be updated." : "Discount status updated.")
    if (!error) router.refresh()
  }

  return <section className="gnf-portal-section"><div className="gnf-section-heading"><div><span className="eyebrow">REFERRAL REWARDS</span><h2>Discount management</h2></div></div>
    {message && <p className="gnf-form-notice" role="status">{message}</p>}
    {eligibleReferrals.length > 0 && <div className="gnf-support-list">{eligibleReferrals.map((referral) => <article className="gnf-support-card" key={referral.id}><div className="gnf-section-heading"><div><span className="eyebrow">Qualified referral · {profiles.find((profile) => profile.user_id === referral.referrer_id)?.full_name || "Member"}</span><h3>{referral.referral_code}</h3></div><span className="gnf-status-pill">Qualified</span></div><form className="gnf-inline-review" onSubmit={(event) => createDiscount(event, referral)}><label>Discount amount<input name="amount" type="number" min="0.01" step="0.01" required /></label><label>Expires on<input name="expires_at" type="date" /></label><button className="gnf-approve" disabled={saving === referral.id}>{saving === referral.id ? "Creating…" : "Award discount"}</button></form></article>)}</div>}
    {rows.length ? <div className="gnf-table-wrap"><table className="gnf-table"><thead><tr><th>Member</th><th>Referral</th><th>Amount</th><th>Expires</th><th>Status</th></tr></thead><tbody>{rows.map((discount) => <tr key={discount.id}><td>{profiles.find((profile) => profile.user_id === discount.member_id)?.full_name || discount.member_id}</td><td>{referrals.find((referral) => referral.id === discount.referral_id)?.referral_code || "—"}</td><td>${Number(discount.amount).toFixed(2)}</td><td>{discount.expires_at ? new Date(discount.expires_at).toLocaleDateString() : "No expiry"}</td><td><form className="gnf-inline-review" onSubmit={(event) => updateDiscount(event, discount)}><label className="sr-only" htmlFor={`discount-status-${discount.id}`}>Discount status</label><select name="status" id={`discount-status-${discount.id}`} defaultValue={discount.status}>{["Available", "Applied", "Expired"].map((status) => <option key={status}>{status}</option>)}</select><button className="gnf-approve" disabled={saving === discount.id}>{saving === discount.id ? "Saving…" : "Save"}</button></form></td></tr>)}</tbody></table></div> : <p className="gnf-empty-state">No referral discounts have been awarded yet. Qualify a referral to create one.</p>}
  </section>
}
