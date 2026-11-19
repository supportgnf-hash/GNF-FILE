import { MemberDashboardRoute, dashboardMetadata } from "@/components/gnf/member-dashboard-route"

export const metadata = dashboardMetadata

export default function DashboardPage() {
  return <MemberDashboardRoute activeSection="overview" />
}
