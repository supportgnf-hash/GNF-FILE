"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { createClient } from "@/lib/supabase/client"
import { siteConfig } from "@/lib/site-config"
import { WalletDeposit } from "@/components/gnf/wallet-deposit"
import { HeadshotUploader } from "@/components/gnf/headshot-uploader"
import { MemberFinancePreviews } from "@/components/gnf/member-finance-previews"

type Profile = { user_id: string; member_code: string; full_name: string; phone: string; country: string; country_code: string; currency_code: string; referral_code: string; preferred_tier_id: string | null; avatar_url: string | null; created_at: string }
type PaymentMethod = { id: string; country_code: string; currency_code: string; method_name: string; instructions: string }
type WalletDepositRow = { id: string; amount: number; currency_code: string; payment_method: string; payment_reference: string; payment_date: string; status: string; created_at: string }
type LoanProgramSettings = { program_active: boolean; maximum_loan_amount: number | null; annual_interest_rate: number | null; minimum_repayment_periods: number | null; maximum_repayment_periods: number | null; terms_version: string | null }
type Payment = { id: string; contribution_id: string | null; amount: number; currency_code: string; payment_method: string; payment_reference: string; payment_date: string; status: string; created_at: string }
type Contribution = { id: string; cycle_label: string; amount_due: number; currency_code: string; due_at: string | null }
type Payout = { id: string; amount: number; status: string; scheduled_at: string | null }
type Tier = { id: string; country_code: string; name: string; group_size: number; weekly_amount: number | null; safety_deposit: number | null }
type GroupMembership = { group_id: string; position: number; joined_at: string }
type Group = { id: string; group_code: string; tier_id: string; active: boolean }
type Referral = { id: string; referral_code: string; status: string; created_at: string }
type MemberNotification = { id: string; notification_type: string; title: string; body: string; href: string; created_at: string; read_at: string | null }
type SupportTicket = { id: string; category: string; subject: string; message: string; status: string; admin_response: string | null; created_at: string; updated_at: string }
type SafetyDeposit = { id: string; group_id: string | null; amount: number; status: string; updated_at: string }
type ReferralDiscount = { id: string; amount: number; status: string; expires_at: string | null; created_at: string }
type PoolContribution = { id: string; group_id: string | null; cycle_label: string; amount_due: number; due_at: string | null }
type PoolPayment = { contribution_id: string | null; amount: number; status: string }
type GroupMember = { group_id: string; user_id: string; position: number; full_name: string; member_code: string }
type GroupPayout = { id: string; group_id: string | null; recipient_id: string; recipient_name: string; amount: number; status: string; scheduled_at: string | null }
type AgreementAcceptance = { id: string; agreement_version: string; agreement_hash: string; accepted_at: string; country_code: string; status: string }

export function MemberWorkspace({ activeSection, authenticatedUserId, emailVerified, membershipDays, profile, payments, contributions, payouts, tiers, memberships, groups, groupMembers, groupPayouts, referrals, tickets, notifications, safetyDeposits, discounts, poolContributions, poolPayments, agreements, paymentMethods, walletDeposits, loanProgramSettings }: { activeSection: string; authenticatedUserId: string; emailVerified: boolean; membershipDays: number | null; profile: Profile | null; payments: Payment[]; contributions: Contribution[]; payouts: Payout[]; tiers: Tier[]; memberships: GroupMembership[]; groups: Group[]; groupMembers: GroupMember[]; groupPayouts: GroupPayout[]; referrals: Referral[]; tickets: SupportTicket[]; notifications: MemberNotification[]; safetyDeposits: SafetyDeposit[]; discounts: ReferralDiscount[]; poolContributions: PoolContribution[]; poolPayments: PoolPayment[]; agreements: AgreementAcceptance[]; paymentMethods: PaymentMethod[]; walletDeposits: WalletDepositRow[]; loanProgramSettings: LoanProgramSettings | null }) {
  const router = useRouter()
  const [message, setMessage] = useState("")
  const [referralUrl, setReferralUrl] = useState("")
  const [shareMessage, setShareMessage] = useState("")
  const [notificationRows, setNotificationRows] = useState(notifications)
  const [busy, setBusy] = useState(false)
  const [profileBusy, setProfileBusy] = useState(false)
  const [selectedContributionId, setSelectedContributionId] = useState("")
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState("")
  const selectedTier = tiers.find((tier) => tier.id === profile?.preferred_tier_id)
  const contributionBalances = contributions.map((contribution) => {
    const submitted = payments
      .filter((payment) => payment.contribution_id === contribution.id && payment.status !== "REJECTED")
      .reduce((total, payment) => total + Number(payment.amount), 0)
    return { ...contribution, remaining: Math.max(0, Math.round((Number(contribution.amount_due) - submitted) * 100) / 100) }
  })
  const payableContributions = contributionBalances.filter((contribution) => contribution.remaining > 0)
  const selectedContribution = payableContributions.find((contribution) => contribution.id === selectedContributionId) || payableContributions[0]
  const availablePaymentMethods = paymentMethods.filter((method) => method.country_code === profile?.country_code && method.currency_code === selectedContribution?.currency_code)
  const currentPaymentMethod = availablePaymentMethods.find((method) => method.method_name === selectedPaymentMethod) || availablePaymentMethods[0]
  const poolCycles = memberships.map((membership) => {
    const groupRows = poolContributions.filter((row) => row.group_id === membership.group_id)
    const latestCycle = [...groupRows].sort((first, second) => new Date(second.due_at || 0).getTime() - new Date(first.due_at || 0).getTime())[0]?.cycle_label
    const cycleRows = groupRows.filter((row) => row.cycle_label === latestCycle)
    const cycleIds = new Set(cycleRows.map((row) => row.id))
    const expected = cycleRows.reduce((total, row) => total + Number(row.amount_due), 0)
    const verified = poolPayments.filter((row) => row.contribution_id && cycleIds.has(row.contribution_id)).reduce((total, row) => total + Number(row.amount), 0)
    return { groupId: membership.group_id, cycleLabel: latestCycle, expected, verified: Math.min(expected, verified), progress: expected > 0 ? Math.min(100, (verified / expected) * 100) : 0 }
  })
  const qualifiedReferrals = referrals.filter((referral) => referral.status === "Qualified").length
  const pendingReferrals = referrals.filter((referral) => referral.status === "Pending").length
  const telegramShareUrl = `https://t.me/share/url?url=${encodeURIComponent(referralUrl)}&text=${encodeURIComponent("Join me in saving together with Global Net Fund.")}`
  const whatsappShareUrl = `https://wa.me/?text=${encodeURIComponent(`Join me in saving together with Global Net Fund: ${referralUrl}`)}`
  const facebookShareUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(referralUrl)}`

  useEffect(() => {
    if (profile?.referral_code) setReferralUrl(`${window.location.origin}/register?ref=${encodeURIComponent(profile.referral_code)}`)
  }, [profile?.referral_code])

  useEffect(() => {
    const supabase = createClient()
    let refreshTimeout: ReturnType<typeof setTimeout> | undefined
    const scheduleRefresh = () => {
      if (refreshTimeout) clearTimeout(refreshTimeout)
      refreshTimeout = setTimeout(() => {
        refreshTimeout = undefined
        router.refresh()
      }, 250)
    }
    const channel = supabase.channel(`member-live-updates-${authenticatedUserId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "gnf_notifications", filter: `user_id=eq.${authenticatedUserId}` }, (payload) => {
        if (payload.eventType === "INSERT") {
          const incoming = payload.new as MemberNotification
          setNotificationRows((current) => [incoming, ...current.filter((row) => row.id !== incoming.id)].slice(0, 30))
        } else if (payload.eventType === "UPDATE") {
          const incoming = payload.new as MemberNotification
          setNotificationRows((current) => current.map((row) => row.id === incoming.id ? { ...row, ...incoming } : row))
        }
        scheduleRefresh()
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "gnf_profiles", filter: `user_id=eq.${authenticatedUserId}` }, scheduleRefresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "gnf_contributions", filter: `user_id=eq.${authenticatedUserId}` }, scheduleRefresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "gnf_payment_submissions", filter: `user_id=eq.${authenticatedUserId}` }, scheduleRefresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "gnf_payouts", filter: `recipient_id=eq.${authenticatedUserId}` }, scheduleRefresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "gnf_safety_deposits", filter: `user_id=eq.${authenticatedUserId}` }, scheduleRefresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "gnf_referral_discounts", filter: `member_id=eq.${authenticatedUserId}` }, scheduleRefresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "gnf_support_tickets", filter: `user_id=eq.${authenticatedUserId}` }, scheduleRefresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "gnf_wallet_deposits", filter: `user_id=eq.${authenticatedUserId}` }, scheduleRefresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "gnf_wallet_ledger", filter: `user_id=eq.${authenticatedUserId}` }, scheduleRefresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "gnf_wallet_withdrawals", filter: `user_id=eq.${authenticatedUserId}` }, scheduleRefresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "gnf_crypto_deposits", filter: `user_id=eq.${authenticatedUserId}` }, scheduleRefresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "gnf_loan_applications", filter: `user_id=eq.${authenticatedUserId}` }, scheduleRefresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "gnf_loans", filter: `user_id=eq.${authenticatedUserId}` }, scheduleRefresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "gnf_loan_repayments", filter: `user_id=eq.${authenticatedUserId}` }, scheduleRefresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "gnf_savings_accounts", filter: `user_id=eq.${authenticatedUserId}` }, scheduleRefresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "gnf_savings_transactions", filter: `user_id=eq.${authenticatedUserId}` }, scheduleRefresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "gnf_investments", filter: `user_id=eq.${authenticatedUserId}` }, scheduleRefresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "gnf_member_verifications", filter: `user_id=eq.${authenticatedUserId}` }, scheduleRefresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "gnf_loan_reminder_log", filter: `user_id=eq.${authenticatedUserId}` }, scheduleRefresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "gnf_loan_program_settings" }, scheduleRefresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "gnf_savings_plans" }, scheduleRefresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "gnf_investment_plans" }, scheduleRefresh)
      .subscribe()
    return () => {
      if (refreshTimeout) clearTimeout(refreshTimeout)
      void supabase.removeChannel(channel)
    }
  }, [authenticatedUserId, router])

  async function markNotificationRead(notification: MemberNotification) {
    if (notification.read_at) return
    const readAt = new Date().toISOString()
    try {
      const { error } = await createClient().from("gnf_notifications").update({ read_at: readAt }).eq("id", notification.id).eq("user_id", authenticatedUserId)
      if (error) {
        setMessage("That notification could not be updated. Please try again.")
        return
      }
      setNotificationRows((current) => current.map((row) => row.id === notification.id ? { ...row, read_at: readAt } : row))
    } catch {
      setMessage("That notification could not be updated. Please try again.")
    }
  }

  async function submitPayment(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    if (!selectedContribution) {
      setMessage("There is no outstanding contribution available for payment submission.")
      return
    }
    const formElement = event.currentTarget
    const form = new FormData(formElement)
    setBusy(true)
    setMessage("")
    try {
      const { error } = await createClient().rpc("submit_gnf_payment", {
        _contribution_id: selectedContribution.id,
        _amount: Number(form.get("amount")),
        _payment_method: String(form.get("payment_method") || ""),
        _payment_reference: String(form.get("payment_reference") || "").trim(),
        _payment_date: String(form.get("payment_date")),
      })
      if (error) {
        setMessage(error.code === "23505"
          ? "This payment reference has already been submitted. Check your payment history before trying again."
          : error.code === "REQUEST_TIMEOUT"
            ? "We couldn’t confirm this payment. Check your payment history before retrying to avoid a duplicate."
            : "Could not submit the payment. Check the selected contribution, amount, payment method, and reference, then try again.")
        return
      }
      setMessage("Submitted for administrator verification. It is not marked paid until verified.")
      formElement.reset()
      setSelectedContributionId("")
      router.refresh()
    } catch {
      setMessage("We couldn’t confirm this payment. Check your payment history before retrying to avoid a duplicate.")
    } finally {
      setBusy(false)
    }
  }

  async function saveProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (profileBusy) return
    if (!profile?.user_id) {
      setMessage("Your profile is not available right now. Refresh the page and try again.")
      return
    }
    const form = new FormData(event.currentTarget)
    setProfileBusy(true)
    try {
      const { error } = await createClient().from("gnf_profiles").update({
        full_name: String(form.get("full_name") || "").trim(),
        phone: String(form.get("phone") || "").trim(),
        preferred_tier_id: String(form.get("preferred_tier_id") || "") || null,
      }).eq("user_id", profile.user_id)
      setMessage(error ? "Profile could not be updated. Please try again." : "Profile updated.")
      if (!error) router.refresh()
    } catch {
      setMessage("Profile could not be updated. Please try again.")
    } finally {
      setProfileBusy(false)
    }
  }

  return <div className="gnf-portal-grid">
    <aside className="gnf-portal-sidebar"><span className="eyebrow">MEMBER SPACE</span><strong>{profile?.full_name || "Member"}</strong><small>{profile?.member_code || "Profile loading"}</small><nav aria-label="Member sections"><Link href="/dashboard/overview" aria-current={activeSection === "overview" ? "page" : undefined}>Overview</Link><Link href="/dashboard/notifications" aria-current={activeSection === "notifications" ? "page" : undefined}>Notifications{notificationRows.some((row) => !row.read_at) ? ` (${notificationRows.filter((row) => !row.read_at).length})` : ""}</Link><Link href="/dashboard/groups" aria-current={activeSection === "groups" ? "page" : undefined}>My groups</Link><Link href="/dashboard/weekly-pool" aria-current={activeSection === "weekly-pool" ? "page" : undefined}>Weekly pool</Link><Link href="/dashboard/make-contribution" aria-current={activeSection === "make-contribution" ? "page" : undefined}>Make contribution</Link><Link href="/dashboard/wallet" aria-current={activeSection === "wallet" ? "page" : undefined}>Wallet Center</Link><Link href="/dashboard/loans" aria-current={activeSection === "loans" ? "page" : undefined}>Loans</Link><Link href="/dashboard/savings" aria-current={activeSection === "savings" ? "page" : undefined}>Savings &amp; investments</Link><Link href="/dashboard/trust-score" aria-current={activeSection === "trust-score" ? "page" : undefined}>Trust score</Link><Link href="/dashboard/verification" aria-current={activeSection === "verification" ? "page" : undefined}>Verification center</Link><Link href="/dashboard/history" aria-current={activeSection === "history" ? "page" : undefined}>Payment history</Link><Link href="/dashboard/safety-deposit" aria-current={activeSection === "safety-deposit" ? "page" : undefined}>Safety deposit</Link><Link href="/dashboard/referrals" aria-current={activeSection === "referrals" ? "page" : undefined}>Referrals</Link><Link href="/dashboard/agreements" aria-current={activeSection === "agreements" ? "page" : undefined}>Agreement history</Link><Link href="/dashboard/support" aria-current={activeSection === "support" ? "page" : undefined}>Support</Link><Link href="/dashboard/profile" aria-current={activeSection === "profile" ? "page" : undefined}>My profile</Link><Link href="/payments">Wallet instructions</Link><form method="post" action="/auth/signout"><button type="submit">Sign out</button></form></nav></aside>
    <nav className="gnf-mobile-bottom-nav" aria-label="Member quick navigation"><Link href="/dashboard" aria-current={activeSection === "overview" ? "page" : undefined}>Home</Link><Link href="/dashboard/groups" aria-current={activeSection === "groups" || activeSection === "weekly-pool" ? "page" : undefined}>Group</Link><Link href="/dashboard/make-contribution" aria-current={activeSection === "make-contribution" ? "page" : undefined}>Contribute</Link><Link href="/dashboard/wallet" aria-current={activeSection === "wallet" ? "page" : undefined}>Wallet</Link></nav>
    <div className="gnf-portal-main">
      <MemberFinancePreviews activeSection={activeSection} profile={profile ? { created_at: profile.created_at, phone: profile.phone, avatar_url: profile.avatar_url, currency_code: profile.currency_code } : null} emailVerified={emailVerified} membershipDays={membershipDays} referrals={referrals} walletDeposits={walletDeposits} loanProgramSettings={loanProgramSettings} />
      <section id="overview" className="gnf-portal-section" hidden={activeSection !== "overview"}><div className="gnf-section-heading"><div><span className="eyebrow">YOUR GNF ACCOUNT</span><h2>Member dashboard</h2></div><span className="gnf-status-pill">Account active</span></div>
        <div className="gnf-stat-grid"><article><span>Member ID</span><strong>{profile?.member_code || "—"}</strong></article><article><span>Preferred tier</span><strong>{selectedTier?.name || "Not selected"}</strong></article><article><span>Payment submissions</span><strong>{payments.length}</strong></article><article><span>Scheduled payouts</span><strong>{payouts.length}</strong></article></div>
        <p className="gnf-disclaimer">Payments remain pending until reviewed by an authorized GNF administrator. Never send funds to an address you have not independently verified.</p>
      </section>
      <div hidden={activeSection !== "wallet"}><WalletDeposit countryCode={profile?.country_code || ""} currencyCode={profile?.currency_code || ""} paymentMethods={paymentMethods} deposits={walletDeposits} /></div>
      <section id="notifications" className="gnf-portal-section" hidden={activeSection !== "notifications"}><div className="gnf-section-heading"><div><span className="eyebrow">ACCOUNT UPDATES</span><h2>Notifications</h2></div><span className="gnf-status-pill">{notificationRows.filter((row) => !row.read_at).length} unread</span></div>{notificationRows.length ? <div className="gnf-support-list">{notificationRows.map((notification) => <article className="gnf-support-card" key={notification.id}><div className="gnf-section-heading"><div><span className="eyebrow">{new Date(notification.created_at).toLocaleString()}</span><h3>{notification.title}</h3></div><span className="gnf-status-pill">{notification.read_at ? "Read" : "New"}</span></div><p>{notification.body}</p><div className="gnf-review-actions"><Link className="text-link" href={notification.href}>View details</Link>{!notification.read_at && <button type="button" className="gnf-approve" onClick={() => markNotificationRead(notification)}>Mark as read</button>}</div></article>)}</div> : <p className="gnf-empty-state">You&apos;re all caught up. Account updates will appear here.</p>}</section>
      <section id="groups" className="gnf-portal-section" hidden={activeSection !== "groups"}><div className="gnf-section-heading"><div><span className="eyebrow">YOUR SAVINGS POOLS</span><h2>My groups</h2></div></div>{memberships.length ? <div className="gnf-table-wrap"><table className="gnf-table"><thead><tr><th>Pool</th><th>Tier</th><th>Your position</th><th>Group members</th><th>Status</th></tr></thead><tbody>{memberships.map((membership) => { const group = groups.find((item) => item.id === membership.group_id); const tier = tiers.find((item) => item.id === group?.tier_id); const peers = groupMembers.filter((member) => member.group_id === membership.group_id).sort((first, second) => first.position - second.position); return <tr key={membership.group_id}><td>{group?.group_code || "Group"}</td><td>{tier?.name || "—"}</td><td>{membership.position}</td><td>{peers.length ? peers.map((member) => `${member.position}. ${member.full_name}${member.member_code ? ` · ${member.member_code}` : ""}`).join(" · ") : "Member list unavailable"}</td><td>{group?.active ? "Active" : "Inactive"}</td></tr> })}</tbody></table></div> : <p className="gnf-empty-state">You have not been assigned to a savings pool yet.</p>}</section>
      <section id="weekly-pool" className="gnf-portal-section" hidden={activeSection !== "weekly-pool"}><div className="gnf-section-heading"><div><span className="eyebrow">POOL OVERVIEW</span><h2>Weekly pool progress</h2></div></div>{memberships.length ? <div className="gnf-stat-grid">{memberships.map((membership) => { const group = groups.find((item) => item.id === membership.group_id); const tier = tiers.find((item) => item.id === group?.tier_id); const cycle = poolCycles.find((item) => item.groupId === membership.group_id); const target = cycle?.expected || (tier ? Number(tier.weekly_amount) * tier.group_size : 0); const nextPayout = groupPayouts.find((payout) => payout.group_id === membership.group_id && !["Paid", "Confirmed"].includes(payout.status)); return <article key={membership.group_id}><span>{group?.group_code || "Assigned pool"} · {cycle?.cycleLabel || "Weekly cycle"}</span><strong>{target > 0 ? `$${cycle?.verified.toFixed(2) || "0.00"}` : "—"}</strong><small>{target > 0 ? `Verified toward $${target.toFixed(2)} target` : "No cycle contribution data available yet"}</small>{target > 0 && <progress value={cycle?.progress || 0} max={100} aria-label={`${group?.group_code || "Pool"} weekly contribution progress`} />}<small>{tier ? `${tier.group_size} members · ${tier.name} · your position ${membership.position}` : "Tier details unavailable"}</small><small>{nextPayout ? `Next payout: ${nextPayout.recipient_name} · $${Number(nextPayout.amount).toFixed(2)} · ${nextPayout.scheduled_at ? new Date(nextPayout.scheduled_at).toLocaleDateString() : nextPayout.status}` : "No upcoming payout is scheduled"}</small></article> })}</div> : <p className="gnf-empty-state">Your weekly pool progress will appear after you are assigned to a group.</p>}<p className="gnf-disclaimer">Only verified payments count toward pool progress. Balances and payout eligibility remain subject to administrator review.</p></section>
      <section id="make-contribution" className="gnf-portal-section" hidden={activeSection !== "make-contribution"}><div className="gnf-section-heading"><div><span className="eyebrow">PAYMENT SUBMISSION</span><h2>Record a contribution</h2></div><Link className="text-link" href="/payments">View wallet details</Link></div>
        {contributionBalances.length > 0 && <div className="gnf-table-wrap"><table className="gnf-table"><thead><tr><th>Cycle</th><th>Amount due</th><th>Remaining</th><th>Due date</th></tr></thead><tbody>{contributionBalances.map((row) => <tr key={row.id}><td>{row.cycle_label}</td><td>{row.currency_code} {Number(row.amount_due).toFixed(2)}</td><td>{row.currency_code} {row.remaining.toFixed(2)}</td><td>{row.due_at ? new Date(row.due_at).toLocaleDateString() : "—"}</td></tr>)}</tbody></table></div>}
        {payableContributions.length ? availablePaymentMethods.length ? <form className="gnf-data-form" onSubmit={submitPayment}><label>Contribution<select name="contribution_id" value={selectedContribution?.id || ""} onChange={(event) => setSelectedContributionId(event.target.value)} required><option value="" disabled>Select a contribution</option>{payableContributions.map((row) => <option key={row.id} value={row.id}>{row.cycle_label} · {row.currency_code} {row.remaining.toFixed(2)} remaining</option>)}</select></label><p className="gnf-disclaimer">Pending and verified submissions count toward your contribution total. Payments remain unconfirmed until administrator review.</p><div className="gnf-form-row"><label>Amount ({selectedContribution?.currency_code})<input name="amount" type="number" min="0.01" max={selectedContribution?.remaining} step="0.01" inputMode="decimal" required /></label><label>Payment method<select name="payment_method" value={currentPaymentMethod?.method_name || ""} onChange={(event) => setSelectedPaymentMethod(event.target.value)} required>{availablePaymentMethods.map((method) => <option key={method.id} value={method.method_name}>{method.method_name}</option>)}</select></label></div>{currentPaymentMethod?.instructions && <p className="gnf-disclaimer">{currentPaymentMethod.instructions}</p>}<div className="gnf-form-row"><label>Payment reference<input name="payment_reference" minLength={3} maxLength={200} autoComplete="off" required /></label><label>Payment date<input name="payment_date" type="date" max={new Date().toISOString().slice(0, 10)} required /></label></div><button className="button button-dark" disabled={busy}>{busy ? "Submitting…" : "Submit for verification"}</button></form> : <p className="gnf-empty-state">No active payment method is configured for your country and contribution currency. Contact GNF support before sending funds.</p> : <p className="gnf-empty-state">{contributions.length ? "All listed contributions are fully submitted or verified." : "No contribution has been assigned to your account yet. Contact GNF support for assistance."}</p>}
      </section>
      <section id="history" className="gnf-portal-section" hidden={activeSection !== "history"}><div className="gnf-section-heading"><div><span className="eyebrow">ACCOUNT ACTIVITY</span><h2>Recent payment submissions</h2></div></div>{payments.length ? <div className="gnf-table-wrap"><table className="gnf-table"><thead><tr><th>Date</th><th>Method</th><th>Amount</th><th>Status</th><th>Payment reference</th></tr></thead><tbody>{payments.slice(0, 20).map((row) => <tr key={row.id}><td>{new Date(row.created_at).toLocaleDateString()}</td><td>{row.payment_method}</td><td>{row.currency_code} {Number(row.amount).toFixed(2)}</td><td><span className="gnf-status-pill">{row.status}</span></td><td className="gnf-hash">{row.payment_reference}</td></tr>)}</tbody></table></div> : <p className="gnf-empty-state">No payment submissions yet.</p>}</section>
      <section id="payouts" className="gnf-portal-section" hidden={activeSection !== "weekly-pool"}><div className="gnf-section-heading"><div><span className="eyebrow">PAYOUTS</span><h2>My payout schedule</h2></div></div>{payouts.length ? <div className="gnf-table-wrap"><table className="gnf-table"><thead><tr><th>Scheduled</th><th>Amount</th><th>Status</th></tr></thead><tbody>{payouts.map((row) => <tr key={row.id}><td>{row.scheduled_at ? new Date(row.scheduled_at).toLocaleDateString() : "—"}</td><td>${Number(row.amount).toFixed(2)}</td><td>{row.status}</td></tr>)}</tbody></table></div> : <p className="gnf-empty-state">No payouts are scheduled for your account yet.</p>}</section>
      <section id="safety-deposit" className="gnf-portal-section" hidden={activeSection !== "safety-deposit"}><div className="gnf-section-heading"><div><span className="eyebrow">MEMBERSHIP SECURITY</span><h2>Safety deposit</h2></div></div>{safetyDeposits.length ? <div className="gnf-table-wrap"><table className="gnf-table"><thead><tr><th>Pool</th><th>Amount</th><th>Status</th><th>Last updated</th></tr></thead><tbody>{safetyDeposits.map((deposit) => <tr key={deposit.id}><td>{groups.find((group) => group.id === deposit.group_id)?.group_code || "Membership"}</td><td>${Number(deposit.amount).toFixed(2)}</td><td><span className="gnf-status-pill">{deposit.status}</span></td><td>{new Date(deposit.updated_at).toLocaleDateString()}</td></tr>)}</tbody></table></div> : <p className="gnf-empty-state">No safety deposit has been recorded for your account.</p>}<p className="gnf-disclaimer">Deposit status is maintained by GNF administrators. Contact support if you have a question about a deposit.</p></section>
      <section id="referrals" className="gnf-portal-section" hidden={activeSection !== "referrals"}><div className="gnf-section-heading"><div><span className="eyebrow">GROW THE COMMUNITY</span><h2>Referral progress</h2></div></div><div className="gnf-feature-progress"><div><span>Qualified referrals recorded</span><strong>{Math.min(qualifiedReferrals, 5)} / 5</strong></div><progress value={Math.min(qualifiedReferrals, 5)} max={5} aria-label={`${Math.min(qualifiedReferrals, 5)} of 5 qualified referral records`} /><p className="gnf-disclaimer">Existing “Qualified” statuses are not a substitute for the new identity, activity, and fraud checks required for loan eligibility.</p></div><p className="gnf-referral-code">Your referral code: <strong>{profile?.referral_code || "—"}</strong></p>{referralUrl && <><label className="gnf-referral-code">Personal invite link<input readOnly value={referralUrl} aria-label="Personal referral link" /></label><div className="gnf-review-actions"><button type="button" className="gnf-approve" onClick={async () => { try { await navigator.clipboard.writeText(referralUrl); setShareMessage("Invite link copied.") } catch { setShareMessage("Could not access your clipboard. Select and copy the invite link.") } }}>Copy invite link</button><a className="text-link" href={telegramShareUrl} target="_blank" rel="noopener noreferrer">Share on Telegram</a><a className="text-link" href={whatsappShareUrl} target="_blank" rel="noopener noreferrer">Share on WhatsApp</a><a className="text-link" href={facebookShareUrl} target="_blank" rel="noopener noreferrer">Share on Facebook</a></div></>}{shareMessage && <p className="gnf-form-notice" role="status">{shareMessage}</p>}<div className="gnf-stat-grid"><article><span>Qualified referrals</span><strong>{qualifiedReferrals}</strong></article><article><span>Pending referrals</span><strong>{pendingReferrals}</strong></article><article><span>Available discounts</span><strong>{discounts.filter((discount) => discount.status === "Available" && (!discount.expires_at || new Date(discount.expires_at) >= new Date())).length}</strong></article></div>{referrals.length ? <div className="gnf-table-wrap"><table className="gnf-table"><thead><tr><th>Referral code</th><th>Status</th><th>Date</th></tr></thead><tbody>{referrals.map((referral) => <tr key={referral.id}><td>{referral.referral_code}</td><td><span className="gnf-status-pill">{referral.status}</span></td><td>{new Date(referral.created_at).toLocaleDateString()}</td></tr>)}</tbody></table></div> : <p className="gnf-empty-state">No referrals have been recorded for your account yet. Share your invite link to get started.</p>}{discounts.length > 0 && <div className="gnf-support-list">{discounts.map((discount) => <article className="gnf-support-card" key={discount.id}><div className="gnf-section-heading"><h3>${Number(discount.amount).toFixed(2)} referral discount</h3><span className="gnf-status-pill">{discount.status}</span></div><p>{discount.expires_at ? `Expires ${new Date(discount.expires_at).toLocaleDateString()}` : "No expiration date"}</p></article>)}</div>}</section>
      <section id="agreements" className="gnf-portal-section" hidden={activeSection !== "agreements"}><div className="gnf-section-heading"><div><span className="eyebrow">LEGAL &amp; CONSENT</span><h2>Agreement history</h2></div></div>{agreements.length ? <div className="gnf-table-wrap"><table className="gnf-table"><thead><tr><th>Country</th><th>Version accepted</th><th>Date accepted</th><th>Record fingerprint</th><th>Status</th></tr></thead><tbody>{agreements.map((agreement) => <tr key={agreement.id}><td>{agreement.country_code}</td><td>{agreement.agreement_version}</td><td>{new Date(agreement.accepted_at).toLocaleString()}</td><td className="gnf-hash">{agreement.agreement_hash}</td><td><span className="gnf-status-pill">{agreement.status}</span></td></tr>)}</tbody></table></div> : <p className="gnf-empty-state">No agreement acceptances are recorded on your account.</p>}</section>
      <section id="profile" className="gnf-portal-section" hidden={activeSection !== "profile"}><div className="gnf-section-heading"><div><span className="eyebrow">MEMBER DETAILS</span><h2>My profile</h2></div></div><HeadshotUploader userId={authenticatedUserId} avatarUrl={profile?.avatar_url || null} memberName={profile?.full_name || "Member"} /><form className="gnf-data-form" onSubmit={saveProfile}><div className="gnf-form-row"><label>Full name<input name="full_name" defaultValue={profile?.full_name || ""} required maxLength={100} /></label><label>Phone<input name="phone" type="tel" defaultValue={profile?.phone || ""} maxLength={30} /></label></div><div className="gnf-form-row"><label>Country (managed)<input name="country" defaultValue={profile?.country || ""} maxLength={80} readOnly /></label><label>Currency (from country)<input name="currency_code" defaultValue={profile?.currency_code || ""} readOnly aria-describedby="profile-currency-note" /></label></div><label>Preferred tier<select name="preferred_tier_id" defaultValue={profile?.preferred_tier_id || ""}><option value="">Choose a tier</option>{tiers.filter((tier) => tier.country_code === profile?.country_code).map((tier) => <option key={tier.id} value={tier.id}>{tier.name}</option>)}</select></label><p id="profile-currency-note" className="gnf-country-hint">Your currency is set automatically from your selected country and cannot be changed separately.</p><p className="gnf-referral-code">Referral code: <strong>{profile?.referral_code || "—"}</strong></p><button className="button button-outline" disabled={profileBusy}>{profileBusy ? "Saving…" : "Save profile"}</button></form></section>
      <section id="support" className="gnf-portal-section" hidden={activeSection !== "support"}><div className="gnf-section-heading"><div><span className="eyebrow">MEMBER CARE</span><h2>Contact support</h2><p>Join the community or message our support team directly on Telegram.</p></div></div><div className="gnf-support-card gnf-office-card" aria-label="GNF head office"><span className="eyebrow">HEAD OFFICE</span><address><strong>{siteConfig.officeAddress.organization}</strong><span>{siteConfig.officeAddress.street}</span><span>{siteConfig.officeAddress.locality}</span><span>{siteConfig.officeAddress.country}</span></address></div><div className="gnf-telegram-actions"><a href="https://t.me/gnfsavings" target="_blank" rel="noopener noreferrer"><span>Community group</span><strong>Join GNF Savings</strong><small>Open t.me/gnfsavings</small></a><a href={`mailto:${siteConfig.contactEmail}`}><span>Direct assistance</span><strong>Email support</strong><small>{siteConfig.contactEmail}</small></a></div>{tickets.length > 0 && <div className="gnf-support-list">{tickets.map((ticket) => <article className="gnf-support-card" key={ticket.id}><div className="gnf-section-heading"><div><span className="eyebrow">{ticket.category} · {new Date(ticket.created_at).toLocaleDateString()}</span><h3>{ticket.subject}</h3></div><span className="gnf-status-pill">{ticket.status}</span></div><p>{ticket.message}</p>{ticket.admin_response && <div className="gnf-support-response"><strong>GNF support</strong><p>{ticket.admin_response}</p></div>}</article>)}</div>}<SupportForm userId={authenticatedUserId} /></section>
      {message && <p className="gnf-form-notice" role="status">{message}</p>}
    </div>
  </div>
}

function SupportForm({ userId }: { userId: string }) {
  const router = useRouter()
  const [result, setResult] = useState("")
  const [sending, setSending] = useState(false)
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (sending) return
    setSending(true)
    const formElement = event.currentTarget
    const form = new FormData(formElement)
    try {
      const { error } = await createClient().from("gnf_support_tickets").insert({ user_id: userId, category: String(form.get("category")), subject: String(form.get("subject") || "").trim(), message: String(form.get("message") || "").trim() })
      if (error) {
        setResult("Your request could not be sent. Please try again.")
        return
      }
      setResult("Support request sent.")
      formElement.reset()
      router.refresh()
    } catch {
      setResult("Your request could not be sent. Please try again.")
    } finally {
      setSending(false)
    }
  }
  return <form className="gnf-data-form" onSubmit={submit}><label>Category<select name="category"><option>Contribution</option><option>Payment verification</option><option>Membership</option><option>Other</option></select></label><label>Subject<input name="subject" minLength={3} maxLength={160} required /></label><label>Message<textarea name="message" minLength={10} maxLength={5000} rows={4} required /></label><button className="button button-outline" disabled={sending}>{sending ? "Sending…" : "Send support request"}</button>{result && <p role="status">{result}</p>}</form>
}
