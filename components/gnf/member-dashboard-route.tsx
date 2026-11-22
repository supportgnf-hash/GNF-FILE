import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { SiteFooter } from "@/components/site-footer"
import { SiteHeader } from "@/components/site-header"
import { MemberWorkspace } from "@/components/gnf/member-workspace"
import { createClient } from "@/lib/supabase/server"
import { getMemberGroupData } from "@/lib/gnf-member-data"

export const dashboardMetadata: Metadata = {
  title: "Member Dashboard | GLOBAL NET FUND",
  description: "Your private GNF member account and contribution activity.",
}

export async function MemberDashboardRoute({ activeSection }: { activeSection: string }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect(`/login?next=${encodeURIComponent(activeSection === "overview" ? "/dashboard" : `/dashboard/${activeSection}`)}`)

  const [profileResult, paymentsResult, contributionsResult, payoutsResult, tiersResult, referralsResult, ticketsResult, notificationsResult, safetyDepositsResult, discountsResult, groupData, agreementResult, paymentMethodsResult, walletDepositsResult, loanProgramSettingsResult] = await Promise.all([
    supabase.from("gnf_profiles").select("user_id,member_code,full_name,phone,country,country_code,currency_code,referral_code,preferred_tier_id,avatar_url,created_at").eq("user_id", user.id).maybeSingle(),
    supabase.from("gnf_payment_submissions").select("id,contribution_id,amount,currency_code,payment_method,payment_reference,payment_date,status,created_at").eq("user_id", user.id).order("created_at", { ascending: false }),
    supabase.from("gnf_contributions").select("id,cycle_label,amount_due,currency_code,due_at").eq("user_id", user.id).order("due_at", { ascending: false }).limit(20),
    supabase.from("gnf_payouts").select("id,amount,status,scheduled_at").eq("recipient_id", user.id).order("scheduled_at", { ascending: true }).limit(20),
    supabase.from("gnf_tiers").select("id,country_code,name,group_size,weekly_amount,safety_deposit").eq("active", true).order("group_size"),
    supabase.from("gnf_referrals").select("id,referral_code,status,created_at").eq("referrer_id", user.id).order("created_at", { ascending: false }).limit(50),
    supabase.from("gnf_support_tickets").select("id,category,subject,message,status,admin_response,created_at,updated_at").eq("user_id", user.id).order("created_at", { ascending: false }).limit(20),
    supabase.from("gnf_notifications").select("id,notification_type,title,body,href,created_at,read_at").eq("user_id", user.id).order("created_at", { ascending: false }).limit(30),
    supabase.from("gnf_safety_deposits").select("id,group_id,amount,status,updated_at").eq("user_id", user.id).order("created_at", { ascending: false }).limit(20),
    supabase.from("gnf_referral_discounts").select("id,amount,status,expires_at,created_at").eq("member_id", user.id).order("created_at", { ascending: false }).limit(20),
    getMemberGroupData(user.id),
    supabase.from("gnf_agreement_acceptances").select("id,agreement_version,agreement_hash,accepted_at,country_code,status").eq("member_id", user.id).order("accepted_at", { ascending: false }).limit(50),
    supabase.from("gnf_payment_methods").select("id,country_code,currency_code,method_name,instructions").eq("active", true).order("method_name"),
    supabase.from("gnf_wallet_deposits").select("id,amount,currency_code,payment_method,payment_reference,payment_date,status,created_at").eq("user_id", user.id).order("created_at", { ascending: false }).limit(50),
    supabase.from("gnf_loan_program_settings").select("program_active,maximum_loan_amount,annual_interest_rate,minimum_repayment_periods,maximum_repayment_periods,terms_version").eq("singleton", true).maybeSingle(),
  ])

  const signedAvatar = profileResult.data?.avatar_url
    ? await supabase.storage.from("gnf-headshots").createSignedUrl(profileResult.data.avatar_url, 3600)
    : null
  const profile = profileResult.data
    ? { ...profileResult.data, avatar_url: signedAvatar?.data?.signedUrl || null }
    : null
  const membershipDays = profileResult.data?.created_at
    ? Math.max(0, Math.floor((Date.now() - new Date(profileResult.data.created_at).getTime()) / 86_400_000))
    : null

  return <><SiteHeader /><main className="inner-page"><section className="inner-hero"><div className="wrap"><div className="inner-hero-copy"><span className="eyebrow">PRIVATE MEMBER PORTAL</span><h1>Your account, at a glance.</h1><p>Review your member details, group progress, support requests, and administrator-reviewed payment status.</p></div></div></section><div className="wrap inner-content"><MemberWorkspace activeSection={activeSection} authenticatedUserId={user.id} emailVerified={Boolean(user.email_confirmed_at)} membershipDays={membershipDays} profile={profile} payments={paymentsResult.data || []} contributions={contributionsResult.data || []} payouts={payoutsResult.data || []} tiers={tiersResult.data || []} memberships={groupData.memberships} groups={groupData.groups} groupMembers={groupData.groupMembers} groupPayouts={groupData.groupPayouts} referrals={referralsResult.data || []} tickets={ticketsResult.data || []} notifications={notificationsResult.data || []} safetyDeposits={safetyDepositsResult.data || []} discounts={discountsResult.data || []} poolContributions={groupData.poolContributions} poolPayments={groupData.poolPayments} agreements={agreementResult.data || []} paymentMethods={paymentMethodsResult.data || []} walletDeposits={walletDepositsResult.data || []} loanProgramSettings={loanProgramSettingsResult.data || null} /></div></main><SiteFooter /></>
}
