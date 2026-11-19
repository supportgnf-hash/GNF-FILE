import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { AuthForm } from "@/components/gnf/auth-form"
import { SiteFooter } from "@/components/site-footer"
import { SiteHeader } from "@/components/site-header"
import { createClient } from "@/lib/supabase/server"

export const metadata: Metadata = { title: "Administrator Access | GLOBAL NET FUND", robots: { index: false, follow: false } }

export default async function SecureAdminPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (user?.app_metadata?.role === "ADMIN" || user?.app_metadata?.role === "SUPER_ADMIN") redirect("/admin")
  return <><SiteHeader /><main className="inner-page"><section className="inner-hero"><div className="wrap"><div className="inner-hero-copy"><span className="eyebrow">RESTRICTED ACCESS</span><h1>Administrator sign in.</h1><p>This entry point is not listed in the public site navigation. Access requires a pre-authorized administrator account.</p></div></div></section><div className="wrap inner-content"><section className="gnf-auth-card"><div><span className="eyebrow">ADMINISTRATOR</span><h2>Secure account access</h2><p>Sign in with your pre-authorized GNF administrator account.</p></div><AuthForm mode="login" /></section></div></main><SiteFooter /></>
}
