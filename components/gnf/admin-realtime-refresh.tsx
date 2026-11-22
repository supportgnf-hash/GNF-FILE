"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"

const liveTables = [
  "gnf_profiles",
  "gnf_country_config",
  "gnf_tiers",
  "gnf_agreement_versions",
  "gnf_agreement_acceptances",
  "gnf_groups",
  "gnf_group_members",
  "gnf_contributions",
  "gnf_payment_methods",
  "gnf_payment_submissions",
  "gnf_payouts",
  "gnf_notifications",
  "gnf_support_tickets",
  "gnf_referrals",
  "gnf_safety_deposits",
  "gnf_referral_discounts",
  "gnf_wallet_deposits",
  "gnf_member_verifications",
  "gnf_fraud_flags",
  "gnf_wallet_ledger",
  "gnf_wallet_withdrawals",
  "gnf_crypto_deposits",
  "gnf_loan_program_settings",
  "gnf_loan_applications",
  "gnf_loans",
  "gnf_loan_repayments",
  "gnf_savings_plans",
  "gnf_savings_accounts",
  "gnf_savings_transactions",
  "gnf_investment_plans",
  "gnf_investments",
  "gnf_loan_reminder_log",
  "gnf_public_inquiries",
] as const

export function AdminRealtimeRefresh() {
  const router = useRouter()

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

    const channel = liveTables.reduce(
      (currentChannel, table) => currentChannel.on(
        "postgres_changes",
        { event: "*", schema: "public", table },
        scheduleRefresh,
      ),
      supabase.channel("gnf-admin-live-updates"),
    )

    channel.subscribe()
    return () => {
      if (refreshTimeout) clearTimeout(refreshTimeout)
      void supabase.removeChannel(channel)
    }
  }, [router])

  return null
}
