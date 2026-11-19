import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { LoginExperience } from "@/components/gnf/login-experience"
import { createClient } from "@/lib/supabase/server"

export const metadata: Metadata = { title: "Member Login | GLOBAL NET FUND", description: "Securely sign in to your Global Net Fund member account." }

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ confirmed?: string }> }) {
  const [{ confirmed }, supabase] = await Promise.all([searchParams, createClient()])
  const { data: { user } } = await supabase.auth.getUser()
  if (user) redirect("/dashboard")
  return <LoginExperience redirectTo="/dashboard" emailConfirmed={confirmed === "1"} />
}
