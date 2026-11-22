import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { AdminReview } from "@/components/gnf/admin-review"
import { AdminOperations } from "@/components/gnf/admin-operations"
import { AgreementManager } from "@/components/gnf/agreement-manager"
import { AdminConfiguration } from "@/components/gnf/admin-configuration"
import { PublicInquiryManager } from "@/components/gnf/public-inquiry-manager"
import { WalletDepositReview } from "@/components/gnf/wallet-deposit-review"
import { AdminFinanceReadiness } from "@/components/gnf/member-finance-previews"
import { AdminRealtimeRefresh } from "@/components/gnf/admin-realtime-refresh"
import { AdminLoanProgramManager } from "@/components/gnf/admin-loan-program-manager"
import { SiteFooter } from "@/components/site-footer"
import { SiteHeader } from "@/components/site-header"
import { createClient } from "@/lib/supabase/server"

export const metadata: Metadata = { title: "Payment Review | GNF Admin", description: "Restricted GNF payment-verification workspace." }

export default async function AdminPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/login?next=/admin")
  if (!["ADMIN", "SUPER_ADMIN"].includes(String(user.app_metadata?.role || ""))) redirect("/dashboard")
  const queryResults = await Promise.all([
    supabase.from("gnf_payment_submissions").select("id,user_id,amount,currency_code,payment_method,payment_reference,payment_date,status,created_at,admin_note").order("created_at", { ascending: false }).limit(100),
    supabase.from("gnf_profiles").select("user_id", { count: "exact", head: true }),
    supabase.from("gnf_payment_submissions").select("id", { count: "exact", head: true }).eq("status", "PENDING VERIFICATION"),
    supabase.from("gnf_groups").select("id,group_code,tier_id,active").order("created_at", { ascending: false }).limit(100),
    supabase.from("gnf_tiers").select("id,country_code,currency_code,name,group_size,weekly_amount,safety_deposit,active").order("group_size"),
    supabase.from("gnf_group_members").select("group_id,user_id,position").order("group_id").order("position"),
    supabase.from("gnf_payouts").select("id,group_id,recipient_id,amount,scheduled_at,status,transaction_reference").order("scheduled_at", { ascending: true }).limit(100),
    supabase.from("gnf_support_tickets").select("id,user_id,category,subject,message,status,admin_response,created_at").order("created_at", { ascending: false }).limit(100),
    supabase.from("gnf_referrals").select("id,referrer_id,referral_code,status,created_at").order("created_at", { ascending: false }).limit(100),
    supabase.from("gnf_audit_log").select("id,actor_id,record_type,record_id,action,details,created_at").order("created_at", { ascending: false }).limit(50),
    supabase.from("gnf_profiles").select("user_id,full_name,member_code").order("full_name").limit(500),
    supabase.from("gnf_safety_deposits").select("id,user_id,group_id,amount,status,updated_at").order("created_at", { ascending: false }).limit(200),
    supabase.from("gnf_referral_discounts").select("id,member_id,referral_id,amount,status,expires_at,created_at").order("created_at", { ascending: false }).limit(200),
    supabase.from("gnf_country_config").select("country_code,country_name,currency_code,active").order("country_name"),
    supabase.from("gnf_payment_methods").select("id,country_code,currency_code,method_name,instructions,active").order("country_code").order("method_name"),
    supabase.from("gnf_agreement_versions").select("id,country_code,version,status,content,content_hash,change_summary,requires_reacceptance,created_at,effective_at,published_at").order("created_at", { ascending: false }),
    supabase.from("gnf_agreement_acceptances").select("id,account_identifier,country_code,agreement_version,agreement_hash,accepted_at,status").order("accepted_at", { ascending: false }).limit(500),
    supabase.from("gnf_wallet_deposits").select("id,user_id,amount,currency_code,payment_method,payment_reference,payment_date,status,created_at").order("created_at", { ascending: false }).limit(200),
    supabase.from("gnf_wallet_deposits").select("id", { count: "exact", head: true }).eq("status", "PENDING VERIFICATION"),
    supabase.from("gnf_public_inquiries").select("id,full_name,email,category,message,status,admin_response,created_at").order("created_at", { ascending: false }).limit(100),
    supabase.from("gnf_loan_program_settings").select("id,program_active,minimum_active_days,minimum_verified_referrals,minimum_profile_completion,minimum_trust_score,minimum_savings_balance,maximum_savings_multiple,maximum_loan_amount,annual_interest_rate,minimum_repayment_periods,maximum_repayment_periods,allowed_frequencies,terms_version,terms_content,updated_at").eq("singleton", true).maybeSingle(),
    supabase.from("gnf_loan_applications").select("id,user_id,requested_amount,currency_code,status,created_at").order("created_at", { ascending: false }).limit(200),
    supabase.from("gnf_loans").select("id,status,principal_amount,amount_repaid,remaining_balance,currency_code,disbursed_at").order("created_at", { ascending: false }).limit(200),
  ])
  if (queryResults.some(({ error }) => error)) {
    return <><SiteHeader /><main className="inner-page"><section className="inner-hero"><div className="wrap"><div className="inner-hero-copy"><span className="eyebrow">RESTRICTED ADMIN WORKSPACE</span><h1>Admin workspace unavailable.</h1><p role="alert">Some administrator data could not be loaded. No empty or zero-count dashboard is being shown. Check the connection and permissions, then try again.</p><a className="button button-dark" href="/admin">Retry loading admin data</a></div></div></section></main><SiteFooter /></>
  }
  const [{ data: rows }, { count: profileCount }, { count: pending }, { data: groups }, { data: tiers }, { data: memberships }, { data: payoutRows }, { data: tickets }, { data: referrals }, { data: auditRows }, { data: profiles }, { data: safetyDeposits }, { data: discounts }, { data: countries }, { data: paymentMethods }, { data: agreementVersions }, { data: agreementAcceptances }, { data: walletDeposits }, { count: pendingWalletDeposits }, { data: publicInquiries }, { data: loanProgramSettings }, { data: loanApplications }, { data: loanRows }] = queryResults
  return <><SiteHeader /><main className="inner-page"><section className="inner-hero"><div className="wrap"><div className="inner-hero-copy"><span className="eyebrow">RESTRICTED ADMIN WORKSPACE</span><h1>Payment review.</h1><p>Review member-submitted payment references and update statuses only after independently verifying the payment using its configured method.</p><form method="post" action="/auth/signout"><button className="button button-dark button-small" type="submit">Sign out</button></form></div></div></section><div className="wrap inner-content"><div className="gnf-admin-stats"><article><span>Member profiles</span><strong>{profileCount ?? 0}</strong></article><article><span>Pending payment reviews</span><strong>{pending ?? 0}</strong></article><article><span>Pending wallet deposits</span><strong>{pendingWalletDeposits ?? 0}</strong></article></div><AdminRealtimeRefresh /><AdminLoanProgramManager initialSettings={loanProgramSettings} applications={loanApplications || []} loans={loanRows || []} /><AdminFinanceReadiness /><section className="gnf-portal-section"><div className="gnf-section-heading"><div><span className="eyebrow">PAYMENT OPERATIONS</span><h2>Submissions</h2></div></div><AdminReview initialRows={rows || []} /></section><WalletDepositReview deposits={walletDeposits || []} members={profiles || []} /><AdminOperations groups={groups || []} tiers={tiers || []} profiles={profiles || []} memberships={memberships || []} payouts={payoutRows || []} tickets={tickets || []} referrals={referrals || []} safetyDeposits={safetyDeposits || []} discounts={discounts || []} /><AdminConfiguration countries={countries || []} tiers={tiers || []} paymentMethods={paymentMethods || []} /><PublicInquiryManager initialRows={publicInquiries || []} />{user.app_metadata?.role === "SUPER_ADMIN" && <AgreementManager countries={countries || []} initialAgreements={agreementVersions || []} initialAcceptances={agreementAcceptances || []} userId={user.id} />}<section className="gnf-portal-section"><div className="gnf-section-heading"><div><span className="eyebrow">ACCOUNTABILITY</span><h2>Recent audit activity</h2></div></div>{auditRows?.length ? <div className="gnf-table-wrap"><table className="gnf-table"><thead><tr><th>Date</th><th>Actor</th><th>Record</th><th>Action</th><th>Details</th></tr></thead><tbody>{auditRows.map((event) => <tr key={event.id}><td>{new Date(event.created_at).toLocaleString()}</td><td className="gnf-hash">{event.actor_id || "System"}</td><td>{event.record_type} · <span className="gnf-hash">{event.record_id}</span></td><td>{event.action}</td><td className="gnf-hash">{JSON.stringify(event.details)}</td></tr>)}</tbody></table></div> : <p className="gnf-empty-state">No audit events have been recorded yet.</p>}</section><p className="gnf-disclaimer">GNF never marks a payment verified based on a member button click. Confirm the asset, amount, receiving wallet, network, transaction status and confirmations first.</p></div></main><SiteFooter /></>
}
