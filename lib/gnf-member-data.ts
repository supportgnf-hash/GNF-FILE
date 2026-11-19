import { createClient } from "@supabase/supabase-js"
import { fetchWithTimeout } from "@/lib/supabase/fetch-with-timeout"

const serviceUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

export async function getMemberGroupData(authenticatedUserId: string) {
  if (!serviceUrl || !serviceKey) {
    return { groups: [], memberships: [], groupMembers: [], poolContributions: [], poolPayments: [], groupPayouts: [] }
  }

  const supabase = createClient(serviceUrl, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
    global: { fetch: fetchWithTimeout },
  })
  const { data: memberships } = await supabase
    .from("gnf_group_members")
    .select("group_id,user_id,position,joined_at")
    .eq("user_id", authenticatedUserId)
    .order("position")
    .limit(100)

  const groupIds = [...new Set((memberships || []).map((membership) => membership.group_id))]
  if (!groupIds.length) {
    return { groups: [], memberships: [], groupMembers: [], poolContributions: [], poolPayments: [], groupPayouts: [] }
  }

  const [groupsResult, membersResult, contributionsResult, payoutsResult] = await Promise.all([
    supabase.from("gnf_groups").select("id,group_code,tier_id,active").in("id", groupIds),
    supabase.from("gnf_group_members").select("group_id,user_id,position,joined_at").in("group_id", groupIds).order("group_id").order("position").limit(1000),
    supabase.from("gnf_contributions").select("id,group_id,cycle_label,amount_due,due_at").in("group_id", groupIds).order("due_at", { ascending: false }).limit(2000),
    supabase.from("gnf_payouts").select("id,group_id,recipient_id,amount,status,scheduled_at").in("group_id", groupIds).order("scheduled_at", { ascending: true }).limit(500),
  ])

  const userIds = [...new Set([
    ...(membersResult.data || []).map((member) => member.user_id),
    ...(payoutsResult.data || []).map((payout) => payout.recipient_id),
  ])]
  const profilesResult = userIds.length
    ? await supabase.from("gnf_profiles").select("user_id,full_name,member_code").in("user_id", userIds).limit(1000)
    : { data: [] }
  const profileByUserId = new Map((profilesResult.data || []).map((profile) => [profile.user_id, profile]))
  const contributionIds = (contributionsResult.data || []).map((contribution) => contribution.id)
  const paymentsResult = contributionIds.length
    ? await supabase.from("gnf_payment_submissions").select("contribution_id,amount,status").in("contribution_id", contributionIds).eq("status", "VERIFIED").limit(5000)
    : { data: [] }

  const groupMembers = (membersResult.data || []).map((member) => ({
    ...member,
    full_name: profileByUserId.get(member.user_id)?.full_name || "Member",
    member_code: profileByUserId.get(member.user_id)?.member_code || "",
  }))
  const groupPayouts = (payoutsResult.data || []).map((payout) => ({
    ...payout,
    recipient_name: profileByUserId.get(payout.recipient_id)?.full_name || "Member",
  }))

  return {
    groups: groupsResult.data || [],
    memberships: memberships || [],
    groupMembers,
    poolContributions: contributionsResult.data || [],
    poolPayments: paymentsResult.data || [],
    groupPayouts,
  }
}
