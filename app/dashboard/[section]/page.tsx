import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { MemberDashboardRoute } from "@/components/gnf/member-dashboard-route"

const sections = [
  "overview",
  "notifications",
  "groups",
  "weekly-pool",
  "make-contribution",
  "wallet",
  "loans",
  "savings",
  "trust-score",
  "verification",
  "history",
  "safety-deposit",
  "referrals",
  "agreements",
  "support",
  "profile",
] as const

const sectionTitles: Record<(typeof sections)[number], string> = {
  overview: "Overview",
  notifications: "Notifications",
  groups: "My groups",
  "weekly-pool": "Weekly pool",
  "make-contribution": "Make contribution",
  wallet: "Wallet Center",
  loans: "Loans",
  savings: "Savings & investments",
  "trust-score": "Trust score",
  verification: "Verification center",
  history: "Payment history",
  "safety-deposit": "Safety deposit",
  referrals: "Referrals",
  agreements: "Agreement history",
  support: "Support",
  profile: "My profile",
}

export async function generateMetadata({ params }: { params: Promise<{ section: string }> }): Promise<Metadata> {
  const { section } = await params
  const title = sections.includes(section as (typeof sections)[number]) ? sectionTitles[section as (typeof sections)[number]] : "Member Dashboard"
  return { title: `${title} | GLOBAL NET FUND`, description: `Your GNF member ${title.toLowerCase()} page.` }
}

export default async function MemberSectionPage({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params
  if (!sections.includes(section as (typeof sections)[number])) notFound()
  return <MemberDashboardRoute activeSection={section} />
}
