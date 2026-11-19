import type { Metadata } from "next"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import { PaymentInstructions } from "@/components/payment-instructions"
import { createClient } from "@/lib/supabase/server"
import { SiteFooter } from "@/components/site-footer"
import { SiteHeader } from "@/components/site-header"

export const metadata: Metadata = {
  title: "Payment Instructions | GLOBAL NET FUND",
  description: "Current GNF payment methods and instructions.",
}

export default async function PaymentsPage() {
  const supabase = await createClient()
  const { data: methods } = await supabase.from("gnf_payment_methods").select("id,country_code,currency_code,method_name,instructions").eq("active", true).order("country_code").order("method_name")

  return <>
    <SiteHeader />
    <main className="inner-page">
      <section className="inner-hero">
        <div className="wrap">
          <div className="breadcrumbs"><Link href="/">Home</Link><span>/</span><span>Payment instructions</span></div>
          <div className="inner-hero-copy"><span className="eyebrow">MEMBER PAYMENT GUIDE</span><h1>Payment instructions.</h1><p>Use the official wallet details below and double-check every transfer before confirming it in your wallet.</p></div>
        </div>
      </section>
      <div className="wrap inner-content"><PaymentInstructions methods={methods || []} /><Link href="/contributions" className="payment-back-link"><ArrowLeft aria-hidden="true" /> Contribution information</Link></div>
    </main>
    <SiteFooter />
  </>
}
