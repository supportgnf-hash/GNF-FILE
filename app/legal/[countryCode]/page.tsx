import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { SiteFooter } from "@/components/site-footer"
import { SiteHeader } from "@/components/site-header"
import { createClient } from "@/lib/supabase/server"

type Section = { title?: string; content?: string }

export async function generateMetadata({ params }: { params: Promise<{ countryCode: string }> }): Promise<Metadata> {
  const { countryCode } = await params
  return { title: `Member Agreement · ${countryCode.toUpperCase()} | GLOBAL NET FUND`, description: "Current country-specific Global Net Fund member agreement." }
}

export default async function CountryAgreementPage({ params }: { params: Promise<{ countryCode: string }> }) {
  const { countryCode } = await params
  const supabase = await createClient()
  const [{ data: country }, { data: agreement }] = await Promise.all([
    supabase.from("gnf_country_config").select("country_code,country_name,currency_code,primary_language").eq("country_code", countryCode.toUpperCase()).maybeSingle(),
    supabase.from("gnf_agreement_versions").select("version,content,effective_at,published_at,content_hash").eq("country_code", countryCode.toUpperCase()).eq("status", "published").maybeSingle(),
  ])
  if (!country) notFound()
  const sections = (agreement?.content as { sections?: Section[] } | null)?.sections || []
  return <><SiteHeader /><main className="inner-page"><section className="inner-hero"><div className="wrap"><div className="breadcrumbs"><Link href="/">Home</Link><span>/</span><span>Member agreement</span></div><div className="inner-hero-copy"><span className="eyebrow">{country.country_name.toUpperCase()} · MEMBER AGREEMENT</span><h1>Terms for your membership.</h1><p>Country-specific terms published for members in {country.country_name}.</p></div></div></section><div className="wrap inner-content"><article className="gnf-legal-document">{agreement ? <><div className="gnf-legal-meta"><span>Version {agreement.version}</span><span>Effective {agreement.effective_at ? new Date(agreement.effective_at).toLocaleDateString() : agreement.published_at ? new Date(agreement.published_at).toLocaleDateString() : "Date not set"}</span><span>{country.currency_code} · {country.primary_language}</span></div>{sections.map((section, index) => <section key={`${section.title}-${index}`}><h2>{section.title}</h2><p>{section.content}</p></section>)}<p className="gnf-legal-hash">Document fingerprint: <code>{agreement.content_hash}</code></p></> : <div className="gnf-empty-legal"><span className="eyebrow">NO CURRENT VERSION</span><h2>Agreement not yet available</h2><p>GNF is not accepting registrations for {country.country_name} until its jurisdiction-specific agreement has been reviewed and published.</p><Link className="button button-dark" href="/support">Contact support</Link></div>}</article></div></main><SiteFooter /></>
}
