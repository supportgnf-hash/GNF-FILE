import type { Metadata } from "next"
import Link from "next/link"
import { redirect } from "next/navigation"
import { AuthForm } from "@/components/gnf/auth-form"
import { siteConfig } from "@/lib/site-config"
import { createClient } from "@/lib/supabase/server"

export const metadata: Metadata = { title: "Join GNF | GLOBAL NET FUND", description: "Create a secure Global Net Fund member account." }

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ ref?: string }> }) {
  const [{ ref }, supabase] = await Promise.all([searchParams, createClient()])
  const [{ data: { user } }, { data: tiers }, { data: countries }, { data: agreements }] = await Promise.all([
    supabase.auth.getUser(),
    supabase.from("gnf_tiers").select("id,name,group_size,weekly_amount,currency_code,country_code").eq("active", true).order("group_size"),
    supabase.from("gnf_country_config").select("country_code,country_name,currency_code,currency_symbol,primary_language,secondary_languages").eq("active", true).order("country_name"),
    supabase.from("gnf_agreement_versions").select("id,country_code,version,content,content_hash,effective_at").eq("status", "published"),
  ])
  if (user) redirect("/dashboard")
  const availableAgreements = agreements || []
  const featuredCountry = countries?.[0]
  return <main className="gnf-register-page">
    <header className="gnf-register-header">
      <Link href="/" className="gnf-register-brand" aria-label="GLOBAL NET FUND home"><img src={siteConfig.logoUrl} alt="" /><span><strong>GLOBAL NET FUND</strong><small>SAVING GROUP</small></span></Link>
      <p>Already a member? <Link href="/login">Sign in</Link></p>
    </header>
    <div className="gnf-register-shell">
      <section className="gnf-register-story" aria-labelledby="register-story-title">
        <div className="gnf-register-orbit" aria-hidden="true"><span>GNF</span><i /><i /><i /></div>
        <div className="gnf-register-story-copy"><span className="gnf-register-kicker">MEMBER NETWORK{featuredCountry ? ` · ${featuredCountry.country_name.toUpperCase()}` : ""}</span><h1 id="register-story-title">Save steadily.<br /><em>Grow together.</em></h1><p>Join a community built on shared commitment, transparent group guidelines, and clear member agreements.</p></div>
        <div className="gnf-register-principles"><span><i aria-hidden="true" /> Country-aware membership</span><span><i aria-hidden="true" /> Clear terms before joining</span></div>
      </section>
      <section className="gnf-register-panel" aria-labelledby="register-title">
        <div className="gnf-register-panel-heading"><span className="gnf-register-kicker">YOUR MEMBER JOURNEY</span><h2 id="register-title">Create your account</h2><p>Start with your details and review the current published member agreement for your country, if available.</p></div>
        {!countries?.length && <p className="gnf-form-error" role="alert">Registration is temporarily unavailable while membership setup is being restored. Please contact GNF support.</p>}
        <AuthForm mode="register" tiers={tiers || []} countries={countries || []} agreements={availableAgreements} initialReferralCode={ref || ""} />
        <p className="gnf-register-privacy">Your account details are handled securely. You can review the <Link href="/privacy">privacy notice</Link> at any time.</p>
      </section>
    </div>
    <footer className="gnf-register-footer"><span>© {new Date().getFullYear()} GLOBAL NET FUND</span><span>Save Together. Build Together. Grow Together.</span></footer>
  </main>
}
